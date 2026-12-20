import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/pagination.js';
import { containsText } from '../utils/search.js';
import { recordAudit } from './audit.service.js';

const AUDITED_FIELDS = ['code', 'name', 'description', 'status', 'startDate', 'endDate'];

const snapshot = (project) =>
  Object.fromEntries(AUDITED_FIELDS.map((field) => [field, project[field] ?? null]));

const audit = (actor, action, project, extra) =>
  recordAudit({
    actorId: actor._id,
    action,
    entityType: 'Project',
    entityId: project._id,
    ...extra,
  });

export const isMember = (project, userId) =>
  project.memberIds.some((id) => String(id) === String(userId));

// Employees have no need to know who else is on a project.
function present(actor, project) {
  const json = project.toJSON();
  if (actor.role === 'employee') {
    delete json.memberIds;
    delete json.createdBy;
  }
  return json;
}

async function findProject(id) {
  const project = await Project.findById(id);
  if (!project) throw new ApiError(404, 'NOT_FOUND', 'Project not found');
  return project;
}

export async function findAccessibleProject(actor, id) {
  const project = await findProject(id);
  if (actor.role === 'employee' && !isMember(project, actor._id)) {
    throw new ApiError(403, 'PROJECT_NOT_ASSIGNED', 'You are not a member of this project');
  }
  return project;
}

export async function createProject(actor, { endDate, ...details }) {
  const project = await Project.create({
    ...details,
    endDate: endDate ?? undefined,
    createdBy: actor._id,
  });
  await audit(actor, 'project.created', project, { after: snapshot(project) });
  return present(actor, project);
}

export async function listProjects(actor, { status, search, mine, page, limit }) {
  const filter = {
    ...(status && { status }),
    ...((mine || actor.role === 'employee') && { memberIds: actor._id }),
  };
  if (search) {
    const pattern = containsText(search);
    filter.$or = [{ name: pattern }, { code: pattern }];
  }
  const { items, meta } = await paginate(Project, filter, { page, limit }, { code: 1 });
  return { items: items.map((project) => present(actor, project)), meta };
}

export async function getProject(actor, id) {
  return present(actor, await findAccessibleProject(actor, id));
}

export async function updateProject(actor, id, changes) {
  const project = await findProject(id);
  const before = snapshot(project);
  for (const [field, value] of Object.entries(changes)) {
    project[field] = value ?? undefined;
  }
  await project.save();
  await audit(actor, 'project.updated', project, { before, after: snapshot(project) });
  return present(actor, project);
}

// FR-P4: replaces the whole set. Existing entries are not touched (BR-16).
export async function setMembers(actor, id, employeeIds) {
  const project = await findProject(id);
  const before = project.memberIds.map(String);
  const ids = [...new Set(employeeIds)];

  // Current members may stay even if since deactivated; new ones must be active.
  const added = ids.filter((employeeId) => !before.includes(employeeId));
  const valid = await User.countDocuments({ _id: { $in: added }, isActive: true });
  if (valid !== added.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', [
      { field: 'employeeIds', message: 'Every new member must be an active employee' },
    ]);
  }

  project.memberIds = ids;
  await project.save();
  await audit(actor, 'project.members_changed', project, {
    before: { memberIds: before },
    after: { memberIds: ids },
  });
  return present(actor, project);
}
