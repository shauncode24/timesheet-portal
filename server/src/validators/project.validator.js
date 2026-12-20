import { z } from 'zod';
import { PROJECT_STATUSES } from '../models/Project.js';
import {
  booleanQuery,
  calendarDate,
  idParams,
  objectId,
  pagination,
  trimmed,
} from './common.js';

const fields = {
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Must be at least 2 characters')
    .max(12, 'Must be at most 12 characters'),
  name: trimmed(2, 120),
  description: trimmed(0, 1000),
  status: z.enum(PROJECT_STATUSES),
  startDate: calendarDate,
  endDate: calendarDate.nullable(),
};

const taskFields = {
  name: trimmed(2, 120),
  description: trimmed(0, 500),
};

const projectIdParams = z.object({ projectId: objectId });

export const createProjectSchema = {
  body: z.object({
    ...fields,
    description: fields.description.optional(),
    status: fields.status.default('active'),
    endDate: fields.endDate.optional(),
  }),
};

export const updateProjectSchema = { params: idParams, body: z.object(fields).partial() };

export const listProjectsSchema = {
  query: z.object({
    status: z.enum(PROJECT_STATUSES).optional(),
    search: trimmed(0, 100).optional(),
    // Only projects the caller is a member of, which is what they can log time against.
    mine: booleanQuery.optional(),
    ...pagination,
  }),
};

export const projectIdSchema = { params: idParams };

export const setMembersSchema = {
  params: idParams,
  body: z.object({ employeeIds: z.array(objectId).max(1000) }),
};

export const createTaskSchema = {
  params: projectIdParams,
  body: z.object({ ...taskFields, description: taskFields.description.optional() }),
};

export const listTasksSchema = {
  params: projectIdParams,
  query: z.object({ isActive: booleanQuery.optional() }),
};

export const updateTaskSchema = {
  params: idParams,
  body: z.object({ ...taskFields, isActive: z.boolean() }).partial(),
};
