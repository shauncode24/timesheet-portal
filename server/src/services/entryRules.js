import { env } from '../config/env.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { isFutureDate, isTooOld, todayIn } from '../utils/dateUtils.js';
import { isMember } from './project.service.js';

// BR-06, BR-07. Returns null when the date may be logged against.
export function getDateError(workDate, today = todayIn(env.ORG_TIMEZONE)) {
  if (isFutureDate(workDate, today)) {
    return new ApiError(400, 'DATE_IN_FUTURE', 'Entries cannot be dated in the future');
  }
  if (isTooOld(workDate, today, env.BACKDATE_LIMIT_DAYS)) {
    return new ApiError(
      400,
      'DATE_TOO_OLD',
      `Entries cannot be older than ${env.BACKDATE_LIMIT_DAYS} days`,
    );
  }
  return null;
}

const fieldError = (field, message) =>
  new ApiError(400, 'VALIDATION_ERROR', message, [{ field, message }]);

// BR-08. Returns the project so the caller can apply its date window.
export async function assertCanLog(employeeId, projectId, taskId) {
  const project = await Project.findById(projectId);
  if (!project || !isMember(project, employeeId)) {
    throw new ApiError(403, 'PROJECT_NOT_ASSIGNED', 'You are not a member of this project');
  }
  if (project.status !== 'active') {
    throw fieldError('projectId', 'This project is not active');
  }
  if (!(await Task.exists({ _id: taskId, projectId, isActive: true }))) {
    throw fieldError('taskId', 'This task is not an active task of the project');
  }
  return project;
}

// BR-17
export function assertInProjectWindow(project, workDate) {
  if (workDate < project.startDate || (project.endDate && workDate > project.endDate)) {
    throw new ApiError(
      400,
      'DATE_OUTSIDE_PROJECT',
      'The date is outside the start and end dates of the project',
    );
  }
}
