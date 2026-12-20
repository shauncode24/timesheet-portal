import bcrypt from 'bcrypt';
import { randomInt } from 'node:crypto';

const COST = 10;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
const DIGITS = '23456789';

export const hashPassword = (password) => bcrypt.hash(password, COST);

export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);

const pick = (characters) => characters[randomInt(characters.length)];

// Always satisfies BR-19. Look-alike characters are left out, as it is read off a screen.
export function generateTemporaryPassword() {
  const rest = Array.from({ length: 10 }, () => pick(LETTERS + DIGITS)).join('');
  return `${pick(LETTERS)}${pick(DIGITS)}${rest}`;
}
