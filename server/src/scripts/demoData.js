/*
 * Demo data (spec section 15). Safe to run again: master records are only inserted when
 * missing, and days that already have a timesheet are left alone, so nothing made in the
 * app is overwritten. The same employee and date always produce the same entries.
 */
import { env } from '../config/env.js';
import { DayTimesheet } from '../models/DayTimesheet.js';
import { Holiday } from '../models/Holiday.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { TimesheetEntry } from '../models/TimesheetEntry.js';
import { User } from '../models/User.js';
import { addDays, getDateRange, getDayType, todayIn } from '../utils/dateUtils.js';
import { MINUTE_STEP } from '../utils/minutes.js';
import { hashPassword } from '../utils/password.js';
import { seedFirstAdmin } from './firstAdmin.js';

// Listed in the README. The admin's credentials are in firstAdmin.js.
export const DEMO_PASSWORD = 'Demo@12345';
const HISTORY_DAYS = 60;

const MANAGERS = [
  ['MGR-001', 'Priya Sharma', 'priya@example.com', 'Engineering'],
  ['MGR-002', 'Arjun Mehta', 'arjun@example.com', 'Design'],
];

const EMPLOYEES = [
  'Aarav Patel',
  'Diya Nair',
  'Rohan Gupta',
  'Ananya Iyer',
  'Kabir Singh',
  'Meera Joshi',
  'Vikram Rao',
  'Sara Khan',
  'Aditya Das',
  'Isha Verma',
];

const PROJECTS = [
  ['WEB', 'Customer website', ['Design', 'Frontend', 'Backend', 'Testing']],
  ['APP', 'Mobile app', ['Screens', 'API integration', 'Release']],
  ['OPS', 'Infrastructure', ['Deployment', 'Monitoring', 'Security', 'Support', 'Cost review']],
  ['INT', 'Internal', ['Meetings', 'Training', 'Recruitment']],
];

// Fixed-date holidays only, so the list is right for any year.
const HOLIDAYS = [
  ['01-01', "New Year's Day"],
  ['01-26', 'Republic Day'],
  ['05-01', 'Labour Day'],
  ['08-15', 'Independence Day'],
  ['10-02', 'Gandhi Jayanti'],
  ['11-01', 'Company Foundation Day'],
  ['12-25', 'Christmas'],
];

// A small seeded generator (mulberry32): repeatable numbers from a text key.
function randomFrom(key) {
  let state = [...key].reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) | 0, 7);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// An upsert would move updatedAt on every run, so look first and only then create.
async function findOrCreate(model, key, details) {
  return (await model.findOne(key)) ?? model.create({ ...key, ...details });
}

async function seedPeople(startDate) {
  await seedFirstAdmin();
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const person = (employeeCode, name, email, details) =>
    findOrCreate(
      User,
      { email },
      {
        employeeCode,
        name,
        passwordHash,
        mustChangePassword: false,
        joinDate: startDate,
        ...details,
      },
    );

  const managers = [];
  for (const [code, name, email, department] of MANAGERS) {
    managers.push(
      await person(code, name, email, { role: 'manager', department, designation: 'Manager' }),
    );
  }

  const employees = [];
  for (const [index, name] of EMPLOYEES.entries()) {
    const manager = managers[index % managers.length];
    employees.push(
      await person(
        `EMP-${String(index + 1).padStart(3, '0')}`,
        name,
        `${name.split(' ')[0].toLowerCase()}@example.com`,
        { managerId: manager._id, department: manager.department, designation: 'Associate' },
      ),
    );
  }
  return { managers, employees };
}

async function seedProjects(people, startDate) {
  const projects = [];
  for (const [index, [code, name, taskNames]] of PROJECTS.entries()) {
    // Everyone is on Internal; otherwise each person is on two of the other three.
    const members = people.filter(
      (_, position) => code === 'INT' || position % 3 !== index,
    );
    const project = await findOrCreate(
      Project,
      { code },
      { name, startDate, memberIds: members.map((member) => member._id) },
    );
    const tasks = [];
    for (const taskName of taskNames) {
      tasks.push(
        await findOrCreate(
          Task,
          { projectId: project._id, nameKey: taskName.toLowerCase() },
          { name: taskName },
        ),
      );
    }
    projects.push({ project, tasks });
  }
  return projects;
}

async function seedHolidays(dates) {
  const years = [...new Set(dates.map((date) => date.slice(0, 4)))];
  for (const year of years) {
    for (const [monthDay, name] of HOLIDAYS) {
      await findOrCreate(Holiday, { date: `${year}-${monthDay}` }, { name });
    }
  }
  return new Set((await Holiday.find().lean()).map((holiday) => holiday.date));
}

// Older days are mostly reviewed; the last week is mostly still waiting.
function pickStatus(random, age, total, dayType) {
  if (dayType === 'working' && total < 480) return 'draft';
  const roll = random();
  if (age <= 7) return roll < 0.6 ? 'submitted' : 'draft';
  if (roll < 0.8) return 'approved';
  return roll < 0.9 ? 'submitted' : 'rejected';
}

function buildDay(user, date, { dayType, age, projects }) {
  const random = randomFrom(`${user.employeeCode}:${date}`);
  // Some working days are missing; a few weekends are worked.
  if (random() < (dayType === 'working' ? 0.07 : 0.96)) return null;

  const own = projects.filter(({ project }) =>
    project.memberIds.some((id) => String(id) === String(user._id)),
  );
  if (own.length === 0) return null;

  const choices = own.flatMap(({ project, tasks }) =>
    tasks.map((task) => ({ projectId: project._id, taskId: task._id })),
  );

  let total = 480 + Math.floor(random() * 9) * MINUTE_STEP;
  if (dayType !== 'working') total = 120 + Math.floor(random() * 9) * MINUTE_STEP;
  else if (random() < 0.1) total = 240 + Math.floor(random() * 15) * MINUTE_STEP;

  const count = 1 + Math.floor(random() * Math.min(3, choices.length));
  const entries = [];
  let remaining = total;
  for (let index = 0; index < count; index += 1) {
    const [choice] = choices.splice(Math.floor(random() * choices.length), 1);
    const share =
      index === count - 1
        ? remaining
        : Math.round(total / count / MINUTE_STEP) * MINUTE_STEP;
    remaining -= share;
    entries.push({ ...choice, employeeId: user._id, workDate: date, minutes: share });
  }

  return { total, entries, status: pickStatus(random, age, total, dayType) };
}

function reviewFields(status, reviewerId, date) {
  if (status === 'draft') return {};
  const submittedAt = new Date(`${date}T13:00:00Z`);
  if (status === 'submitted') return { submittedAt };
  return {
    submittedAt,
    reviewedBy: reviewerId,
    reviewedAt: new Date(`${addDays(date, 1)}T05:00:00Z`),
    reviewComment: status === 'rejected' ? 'Please check the hours against your tasks.' : null,
  };
}

async function seedTimesheets(people, projects, { dates, holidays }) {
  const admin = await User.findOne({ role: 'admin' });
  const existing = await DayTimesheet.find({ workDate: { $in: dates } }).lean();
  const taken = new Set(existing.map((day) => `${day.employeeId}:${day.workDate}`));
  const days = [];
  const entries = [];

  for (const user of people) {
    for (const [index, date] of dates.entries()) {
      if (taken.has(`${user._id}:${date}`)) continue;
      const day = buildDay(user, date, {
        dayType: getDayType(date, holidays),
        age: dates.length - index,
        projects,
      });
      if (!day) continue;

      days.push({
        employeeId: user._id,
        workDate: date,
        totalMinutes: day.total,
        status: day.status,
        ...reviewFields(day.status, user.managerId ?? admin._id, date),
      });
      entries.push(...day.entries);
    }
  }

  await TimesheetEntry.insertMany(entries);
  await DayTimesheet.insertMany(days);
  return days.length;
}

export async function seedDemoData(today = todayIn(env.ORG_TIMEZONE)) {
  // Every unique index must exist before creating, or a re-run could duplicate records.
  await Promise.all(
    [User, Project, Task, Holiday, TimesheetEntry, DayTimesheet].map((model) => model.init()),
  );

  // Today is left empty, so the demo accounts can log it.
  const dates = getDateRange(addDays(today, -HISTORY_DAYS), addDays(today, -1));
  const startDate = dates[0];

  const { managers, employees } = await seedPeople(startDate);
  const people = [...managers, ...employees];
  const projects = await seedProjects(people, startDate);
  const holidays = await seedHolidays([...dates, today]);
  const newDays = await seedTimesheets(people, projects, { dates, holidays });

  return { people: people.length, projects: projects.length, newDays };
}
