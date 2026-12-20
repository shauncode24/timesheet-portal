import { User } from '../models/User.js';
import { hashPassword } from '../utils/password.js';

// Demo credentials, also listed in the README. The password must be changed at first login.
export const FIRST_ADMIN = Object.freeze({
  employeeCode: 'ADM-001',
  name: 'Admin User',
  email: 'admin@example.com',
  password: 'Admin@12345',
});

export async function seedFirstAdmin() {
  if (await User.exists({ role: 'admin' })) return false;

  const { password, ...details } = FIRST_ADMIN;
  await User.create({ ...details, role: 'admin', passwordHash: await hashPassword(password) });
  return true;
}
