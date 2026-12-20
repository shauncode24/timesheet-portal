import { z } from 'zod';
import { ROLES } from '../models/User.js';
import { booleanQuery, calendarDate, idParams, objectId, pagination, trimmed } from './common.js';
import { newPassword } from './password.js';

const fields = {
  employeeCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,20}$/, 'Use 3 to 20 letters, digits or hyphens'),
  name: trimmed(2, 100),
  email: z.string().trim().toLowerCase().pipe(z.email('Invalid email')),
  role: z.enum(ROLES),
  designation: trimmed(0, 100),
  department: trimmed(0, 100),
  managerId: objectId.nullable(),
  joinDate: calendarDate.nullable(),
};

export const createEmployeeSchema = {
  body: z.object({
    ...fields,
    password: newPassword,
    role: fields.role.default('employee'),
    designation: fields.designation.optional(),
    department: fields.department.optional(),
    managerId: fields.managerId.optional(),
    joinDate: fields.joinDate.optional(),
  }),
};

export const updateEmployeeSchema = {
  params: idParams,
  body: z.object(fields).partial(),
};

export const listEmployeesSchema = {
  query: z.object({
    search: trimmed(0, 100).optional(),
    role: z.enum(ROLES).optional(),
    department: trimmed(0, 100).optional(),
    isActive: booleanQuery.optional(),
    ...pagination,
  }),
};

export const employeeStatusSchema = {
  params: idParams,
  body: z.object({ isActive: z.boolean() }),
};

export const employeeIdSchema = { params: idParams };
