# TimeSheet Portal

## Project name and description

TimeSheet Portal is a MERN application where employees log daily time against projects and tasks, managers approve days and read monthly reports, and the daily-hours rules are enforced by the system.

> Work in progress. All application features are built; hardening, deployment and the remaining documentation are still to come.

## Features and functionality

- **Accounts:** login, forced first password change, roles (employee, manager, admin), login rate limit
- **Master data (admin):** employees, projects with members and tasks, holidays
- **Dashboard:** role-specific counts for today, this week, missing and rejected days, and pending approvals
- **Timesheets:** day view with week strip, 8 to 10 hour band shown as a warning only, copy previous working day, submit and recall
- **Approvals:** review queue, approve (one or in bulk), reject with a comment, admin reopen
- **Reports:** personal summary, monthly employee-by-day grid, employee and project totals, compliance, CSV export
- **Audit log (admin):** filterable record of every change

## Technologies used

- **Server:** Node.js, Express 4, MongoDB with Mongoose, Zod, morgan
- **Client:** React, Vite, React Router, TanStack Query, Axios, react-hook-form, Recharts, Tailwind CSS
- **Testing:** Jest, Supertest, mongodb-memory-server

## Application architecture

The server is layered: `routes → controllers → services → models`. Controllers handle HTTP only; business rules live in services.

```
server/src/   config, models, routes, controllers, services, middleware, validators, utils, scripts
server/tests/ unit, integration, helpers
client/src/   api, components, context, hooks, pages, routes, styles, utils
```

## Setup and installation instructions

Requirements: Node.js 20.19 or later, and MongoDB (local or an Atlas cluster).

```bash
cp .env.example .env   # at the repo root: set MONGODB_URI, and JWT_SECRET to a random string of 32+ characters
cd server && npm install
cd ../client && npm install
```

There is one `.env`, at the repo root. The server reads all of it; the client reads only the `VITE_` variable.

## Instructions to run the application

Load the demo data once (safe to run again: it never overwrites existing days):

```bash
cd server && npm run seed
```

Run each in its own terminal:

```bash
cd server && npm run dev   # API on http://localhost:5000/api
cd client && npm run dev   # app on http://localhost:5173
```

`GET /api/health` reports the API and database status.

## Demo credentials

Created by `npm run seed`.

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@12345 (must be changed at first login) |
| Manager | priya@example.com, arjun@example.com | Demo@12345 |
| Employee | aarav@example.com, diya@example.com and 8 more | Demo@12345 |

## Screenshots or demonstration

## AI development experience (Code0)

## Tasks where I used Code0

## Testing

```bash
cd server && npm test
```

The tests use an in-memory MongoDB. The first run downloads a MongoDB binary, which can take several minutes. To use an installed one instead, set `MONGOMS_SYSTEM_BINARY` to the path of `mongod`.

```bash
cd server && npx jest --runInBand --coverage --coverageProvider=v8 --collectCoverageFrom='src/services/**/*.js' --collectCoverageFrom='src/utils/**/*.js'
```

Services and utils are at 98% and 100% line coverage. Every business rule BR-01 to BR-21 is named in a test title or comment, so `grep -rn "BR-12" server/tests` finds the test for a rule. `rbac.test.js` runs every route as an anonymous caller, an employee, a manager and an admin.

### Reconcile

The daily total on a day is a counter that enforces the 24-hour limit a day can hold (8 to 10 hours is a warning, not a limit). `npm run reconcile` recomputes it from the entries and lists every day where they disagree (it exits with code 1 if any). `npm run reconcile -- --fix` repairs the totals. It only changes the counter, never an entry or a status.

### Security

helmet headers, a CORS allowlist (`CLIENT_ORIGIN`), a 100 kb body limit, `express-mongo-sanitize` plus Zod validation against NoSQL injection, bcrypt passwords, and a login limit of 10 attempts per 15 minutes per IP.

## Manual QA checklist

Driven in headless Chrome against the real API on a freshly seeded database. Last run: 59 of 63 automated checks passed; the four that did not are listed at the end and are not claimed as passing.

| Area | Check | Result |
|---|---|---|
| Employee | Login, dashboard shows own counts, no manager or admin links | Pass |
| Employee | Hours outside 8 to 10 only warn and never block saving or submitting (this rule changed after the QA run; the old checks for blocking at 8 h and 10 h no longer apply) | Re-run by hand |
| Employee | Submit locks the day and offers Recall; my summary loads | Pass |
| Employee | `/approvals` and `/admin/*` are refused | Pass |
| Manager | Approvals queue lists submitted days; rejecting needs a comment | Pass |
| Manager | Monthly grid, employee, project and compliance reports and dashboard load; admin pages refused | Pass |
| Admin | Forced password change shows no sidebar; employees, projects, holidays, audit and dashboard load; audit shows the actions | Pass |
| 360 px | All 13 pages: no sideways page scroll, every input labelled | Pass |
| Network | A failed request shows an error with Retry, and Retry recovers the page | Pass |
| Session | An invalid token redirects to the login page | Pass |
| Keyboard | A focused control shows an outline | Pass |

Not yet passing or not yet checked:

- Opening a review from the queue, rejecting, resubmitting and approving was not completed in the browser run (the script could not open the review panel). The API behind it is covered by `approvals.test.js`. Repeat this by hand.
- Tabbing from the week strip into the entry form was not verified: the script ran on a day that was already submitted, which has no form. Repeat this by hand.
- Opening an exported CSV in a spreadsheet was not automated. Repeat this by hand.

## Known limitations

- No leave management, payroll or notifications. Passwords are reset by an admin.
- The daily cap uses conditional updates and compensation, not transactions, so a crash between steps can leave a day total out of step with its entries.

## Live demo
