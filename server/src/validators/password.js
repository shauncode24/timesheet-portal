import { z } from 'zod';

// BR-19. bcrypt ignores everything after 72 bytes, hence the upper bound.
export const newPassword = z
  .string()
  .min(8, 'Must be at least 8 characters')
  .max(72, 'Must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Must contain a letter')
  .regex(/\d/, 'Must contain a digit');
