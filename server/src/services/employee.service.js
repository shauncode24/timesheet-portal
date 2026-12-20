import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/pagination.js';
import { generateTemporaryPassword, hashPassword } from '../utils/password.js';
import { containsText } from '../utils/search.js';
import { recordAudit } from './audit.service.js';

const AUDITED_FIELDS = [
  'employeeCode',
  'name',
  'email',
  'role',
  'designation',
  'department',
  'managerId',
  'joinDate',
];

const snapshot = (user) =>
  Object.fromEntries(AUDITED_FIELDS.map((field) => [field, user[field] ?? null]));

const audit = (actor, action, user, extra = {}) =>
  recordAudit({
    actorId: actor._id,
    action,
    entityType: 'User',
    entityId: user._id,
    subjectEmployeeId: user._id,
    ...extra,
  });

async function findEmployee(id) {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'Employee not found');
  return user;
}

// FR-E6
async function assertValidManager(managerId, employeeId) {
  if (!managerId) return;
  const isSelf = String(managerId) === String(employeeId);
  const valid =
    !isSelf &&
    (await User.exists({ _id: managerId, isActive: true, role: { $in: ['manager', 'admin'] } }));

  if (!valid) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', [
      { field: 'managerId', message: 'Must be another active manager or admin' },
    ]);
  }
}

const lastAdminError = () =>
  new ApiError(403, 'FORBIDDEN', 'The last active admin cannot be deactivated or demoted');

// BR-21. Called when `user` is about to stop being an active admin.
async function assertAnotherAdmin(user) {
  const others = await User.exists({ _id: { $ne: user._id }, role: 'admin', isActive: true });
  if (!others) throw lastAdminError();
}

// Two admins removing each other at once both pass the check above, so look again and undo.
async function restoreIfNoAdminLeft(user, previous) {
  if (await User.exists({ role: 'admin', isActive: true })) return;
  await User.updateOne({ _id: user._id }, previous);
  throw lastAdminError();
}

export async function createEmployee(actor, { password, managerId, joinDate, ...details }) {
  await assertValidManager(managerId, null);
  const user = await User.create({
    ...details,
    managerId: managerId ?? undefined,
    joinDate: joinDate ?? undefined,
    passwordHash: await hashPassword(password),
  });
  await audit(actor, 'employee.created', user, { after: snapshot(user) });
  return user.toJSON();
}

export async function listEmployees({ search, role, department, isActive, page, limit }) {
  const filter = {
    ...(role && { role }),
    ...(department && { department }),
    ...(isActive !== undefined && { isActive }),
  };
  if (search) {
    const pattern = containsText(search);
    filter.$or = [{ name: pattern }, { email: pattern }, { employeeCode: pattern }];
  }
  return paginate(User, filter, { page, limit }, { name: 1, _id: 1 });
}

export async function getEmployee(actor, id) {
  if (actor.role === 'employee' && String(actor._id) !== id) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this');
  }
  return (await findEmployee(id)).toJSON();
}

export async function updateEmployee(actor, id, changes) {
  const user = await findEmployee(id);
  const before = snapshot(user);
  const demotesAdmin =
    user.role === 'admin' && user.isActive && changes.role && changes.role !== 'admin';

  if (demotesAdmin) await assertAnotherAdmin(user);
  if (changes.managerId && String(changes.managerId) !== String(user.managerId)) {
    await assertValidManager(changes.managerId, user._id);
  }

  for (const [field, value] of Object.entries(changes)) {
    // null clears an optional field.
    user[field] = value ?? undefined;
  }
  await user.save();
  if (demotesAdmin) await restoreIfNoAdminLeft(user, { role: 'admin' });

  await audit(actor, 'employee.updated', user, { before, after: snapshot(user) });
  return user.toJSON();
}

export async function setEmployeeStatus(actor, id, isActive) {
  const user = await findEmployee(id);
  if (user.isActive === isActive) return user.toJSON();

  if (!isActive) {
    if (String(actor._id) === id) {
      throw new ApiError(403, 'FORBIDDEN', 'You cannot deactivate yourself');
    }
    if (user.role === 'admin') await assertAnotherAdmin(user);
  }

  user.isActive = isActive;
  await user.save();
  if (!isActive && user.role === 'admin') await restoreIfNoAdminLeft(user, { isActive: true });

  await audit(actor, 'employee.status_changed', user, {
    before: { isActive: !isActive },
    after: { isActive },
  });
  return user.toJSON();
}

export async function resetPassword(actor, id) {
  const user = await findEmployee(id);
  const temporaryPassword = generateTemporaryPassword();

  user.passwordHash = await hashPassword(temporaryPassword);
  user.mustChangePassword = true;
  await user.save();

  await audit(actor, 'employee.password_reset', user);
  return { temporaryPassword };
}
