/*
 * A small set of days with totals worked out by hand. March 2026: the 2nd is a Monday,
 * the 4th is a holiday and the 7th is a Saturday.
 */
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Holiday } from '../../src/models/Holiday.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { createUser } from './factory.js';
import { createProject, createTasks } from './timesheet.js';

export async function createReportFixture() {
  const manager = await createUser({ role: 'manager', name: 'Mona' });
  const alice = await createUser({ name: 'Alice', managerId: manager._id, department: 'QA' });
  const bob = await createUser({ name: 'Bob', managerId: manager._id, department: 'Dev' });

  const { project: first, task: design } = await createProject([alice, bob], {
    code: 'ONE',
    name: 'First, "quoted"',
  });
  const [build] = await createTasks(first, 1);
  const { project: second, task: support } = await createProject([alice, bob], {
    code: 'TWO',
    name: 'Second',
  });
  await Holiday.create({ date: '2026-03-04', name: 'Fixture holiday' });

  const day = async (user, workDate, status, parts) => {
    const entries = parts.map(([task, minutes]) => ({
      employeeId: user._id,
      workDate,
      projectId: task.projectId,
      taskId: task._id,
      minutes,
    }));
    await TimesheetEntry.insertMany(entries);
    await DayTimesheet.create({
      employeeId: user._id,
      workDate,
      status,
      totalMinutes: parts.reduce((total, [, minutes]) => total + minutes, 0),
    });
  };

  await day(alice, '2026-03-02', 'approved', [[design, 300], [support, 180]]);
  await day(alice, '2026-03-03', 'submitted', [[build, 495]]);
  await day(alice, '2026-03-05', 'draft', [[design, 240]]);
  await day(alice, '2026-03-06', 'rejected', [[support, 480]]);
  await day(alice, '2026-03-07', 'approved', [[design, 120]]);
  await day(bob, '2026-03-02', 'approved', [[design, 600]]);
  await day(bob, '2026-03-03', 'approved', [[support, 300]]);
  await day(bob, '2026-03-04', 'approved', [[support, 60]]);

  return { manager, alice, bob, first, second };
}

// Reads the CSV back, including quoted cells.
export function parseCsv(text) {
  const rows = [[]];
  const pattern = /("(?:[^"]|"")*"|[^,\r\n]*)(,|\r\n|$)/g;
  for (const [, cell, end] of text.replace(/^﻿/, '').matchAll(pattern)) {
    rows.at(-1).push(cell.startsWith('"') ? cell.slice(1, -1).replaceAll('""', '"') : cell);
    if (end === '\r\n') rows.push([]);
    if (end === '') break;
  }
  return rows.slice(0, -1);
}
