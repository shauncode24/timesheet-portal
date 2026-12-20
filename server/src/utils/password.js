import bcrypt from 'bcrypt';

const COST = 10;

export const hashPassword = (password) => bcrypt.hash(password, COST);

export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);
