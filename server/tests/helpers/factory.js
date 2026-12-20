import { User } from '../../src/models/User.js';
import { hashPassword } from '../../src/utils/password.js';
import { signToken } from '../../src/utils/token.js';

export const PASSWORD = 'Passw0rd!';

let sequence = 0;
let passwordHash;

// An active user who has already changed their password, unless overridden.
export async function createUser(overrides = {}) {
  sequence += 1;
  passwordHash ??= await hashPassword(PASSWORD);
  return User.create({
    employeeCode: `TST-${sequence}`,
    name: `Test User ${sequence}`,
    email: `user${sequence}@example.com`,
    passwordHash,
    mustChangePassword: false,
    ...overrides,
  });
}

export const bearer = (user) => ({ Authorization: `Bearer ${signToken(user._id)}` });
