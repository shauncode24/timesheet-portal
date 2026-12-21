# TimeSheet Portal

A MERN application where employees log daily time against projects and tasks, managers approve days and read monthly reports, and the daily-hours rules are enforced by the system.

- **Repository:** https://github.com/shauncode24/timesheet-portalS

## Table of contents

1. [Problem and workflows](#problem-and-workflows)
2. [Features and functionality](#features-and-functionality)
3. [Technologies used](#technologies-used)
4. [Application architecture](#application-architecture)
5. [Setup and installation](#setup-and-installation)
6. [Running the application](#running-the-application)
7. [Screenshots](#screenshots)
8. [Testing and debugging](#testing-and-debugging)
9. [Known limitations](#known-limitations)
10. [AI development experience (Code0)](#ai-development-experience-code0)

## Problem and workflows

Employees need one place to record daily time against projects and tasks. Managers need an accurate month-end view of who spent how many hours, on which day, on which project. The organisation needs the daily-hours rules enforced by the system, not by hand.

| Role | Core workflow |
|---|---|
| Employee | Log in, add entries (project, task, hours, note) for a day, submit the day. If it is rejected, fix it and resubmit. View personal summaries. |
| Manager | Review submitted days from direct reports, approve (one or in bulk) or reject with a comment. Read the monthly grid, employee and project totals and compliance reports. |
| Admin | Create employees, projects, tasks and holidays. Reopen an approved day. Read the audit log. |

## Features and functionality

- **Accounts:** login, forced first password change, roles (employee, manager, admin), login rate limit. There is no public signup; admins create accounts.
- **Master data (admin):** employees, projects with members and tasks, holidays. Nothing is hard-deleted; records are archived or deactivated.
- **Dashboard:** role-specific counts for today, this week, missing and rejected days, and pending approvals, with a "needs your attention" list.
- **Timesheets:** day view with week strip, entries in 15-minute steps, 8 to 10 hour band shown as a warning only, copy previous working day, submit and recall, unsaved-changes warning.
- **Approvals:** review queue, approve (one or in bulk), reject with a comment, admin reopen.
- **Reports:** personal summary, monthly employee-by-day grid, employee and project totals, compliance, CSV export.
- **Reminders:** an in-app banner when working days in the last 14 days have no entries.
- **Audit log (admin):** filterable record of every change.

### Business rules (enforced on the server)

The full list is in [docs/SPEC.md](docs/SPEC.md); later changes are in [docs/DECISIONS.md](docs/DECISIONS.md). The ones that shape the design:

- Time is stored as integer minutes, so sums and cap checks are exact.
- The daily total is limited by an atomic counter: one conditional `$inc` on one document, so two parallel requests cannot both slip past the limit.
- Totals under 8 h or over 10 h show a warning and are flagged in the compliance report, but the day can still be saved and submitted.
- No entries dated in the future or more than 14 days back. An employee can only log against active projects they are a member of.
- Days follow a state machine (draft, submitted, approved, rejected). Invalid transitions are refused.
- Only the employee's direct manager or an admin may approve or reject, and nobody can approve their own day.

## Technologies used

- **Database:** MongoDB with Mongoose (local or Atlas)
- **Server:** Node.js, Express 4, Zod, JWT authentication, bcrypt, helmet, morgan
- **Client:** React, Vite, React Router, TanStack Query, Axios, react-hook-form, Recharts, Tailwind CSS
- **Testing:** Jest, Supertest, mongodb-memory-server
- **AI tool:** Code0 VS Code extension

## Application architecture

```mermaid
flowchart LR
  B[React client] -->|REST + JWT| R[Express routes]
  R --> M[Middleware: auth, roles, validation]
  M --> C[Controllers: HTTP only]
  C --> S[Services: business rules]
  S --> D[(MongoDB via Mongoose)]
```

The server is layered: `routes → controllers → services → models`. Controllers handle HTTP only; business rules live in services, so they can be tested without HTTP.

```
server/src/   config, models, routes, controllers, services, middleware, validators, utils, scripts
server/tests/ unit, integration, helpers
client/src/   api, components, context, hooks, pages, routes, styles, utils
docs/         specification, design decisions, Code0 log, screenshots
```

Data models: User, Project, Task, Holiday, DayTimesheet (one per employee per date, holding the status and the atomic minute counter), TimesheetEntry and AuditLog. API route groups under `/api`: auth, employees, projects, tasks, holidays, timesheets, approvals, reports, dashboard, audit and health.

## Setup and installation

Requirements: Node.js 20.19 or later, and MongoDB (local or an Atlas cluster).

```bash
git clone https://github.com/shauncode24/timesheet-portal.git
cd timesheet-portal
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env`: set `MONGODB_URI`, and set `JWT_SECRET` to a random string of 32+ characters. Then install:

```bash
cd server && npm install
cd ../client && npm install
```

There is one `.env`, at the repo root. The server reads all of it; the client reads only the `VITE_` variable. See `.env.example` for every option (port, allowed origin, backdate limit, timezone).

## Running the application

Load the demo data once (safe to run again: it never overwrites existing days):

```bash
cd server && npm run seed
```

Run each in its own terminal:

```bash
cd server && npm run dev   # API on http://localhost:5000/api
cd client && npm run dev   # app on http://localhost:5173
```

Open http://localhost:5173. `GET /api/health` reports the API and database status.

### Demo credentials

Created by `npm run seed`.

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@123456 (must be changed at first login) |
| Manager | priya@example.com, arjun@example.com | Demo@12345 |
| Employee | aarav@example.com, diya@example.com and 8 more | Demo@12345 |

## Screenshots

Taken from the running app on the seeded demo data.

**Login**

![Login page](docs/screenshots/app-login.png)

**Employee: dashboard**

![Employee dashboard](docs/screenshots/app-dashboard.png)

**Employee: timesheet day view with entries, hours band and submit**

![Timesheet day view](docs/screenshots/app-timesheet.png)

**Employee: personal summary by project and task**

![My summary report](docs/screenshots/app-my-summary.png)

**Manager: approvals queue**

![Approvals queue](docs/screenshots/app-approvals.png)

**Manager: monthly employee-by-day grid**

![Monthly grid](docs/screenshots/app-monthly-report.png)

**Manager: compliance report**

![Compliance report](docs/screenshots/app-compliance.png)

**Admin: employees**

![Admin employees](docs/screenshots/app-admin-employees.png)

**Admin: projects, members and tasks**

![Admin projects](docs/screenshots/app-admin-projects.png)

**Admin: holidays**

![Admin holidays](docs/screenshots/app-admin-holidays.png)

**Admin: audit log**

![Admin audit log](docs/screenshots/app-admin-audit.png)

## Testing and debugging

```bash
cd server && npm test
```

The tests use an in-memory MongoDB. The first run downloads a MongoDB binary, which can take several minutes. To use an installed one instead, set `MONGOMS_SYSTEM_BINARY` to the path of `mongod`.

- **Unit tests** cover date handling, minute maths, the day state machine and report cell flags.
- **Integration tests** run Supertest against the real Express app and a real MongoDB. They cover auth, employees, projects, holidays, timesheets, copy day, submit, approvals, reports, dashboard, audit and the health endpoint, and check both the API response and the database state.
- **RBAC matrix:** `rbac.test.js` runs every route as an anonymous caller, an employee, a manager and an admin.
- **Traceability:** every business rule BR-01 to BR-21 in the spec is named in a test title or comment, so `grep -rn "BR-12" server/tests` finds the test for a rule.

```bash
cd server && npx jest --runInBand --coverage --coverageProvider=v8 --collectCoverageFrom='src/services/**/*.js' --collectCoverageFrom='src/utils/**/*.js'
```

Services and utils were at 98% and 100% line coverage when last measured.

### Reconcile

The daily total on a day is a counter that enforces the 24-hour limit a day can hold (8 to 10 hours is a warning, not a limit). `npm run reconcile` recomputes it from the entries and lists every day where they disagree (it exits with code 1 if any). `npm run reconcile -- --fix` repairs the totals. It only changes the counter, never an entry or a status.

### Security

helmet headers, a CORS allowlist (`CLIENT_ORIGIN`), a 100 kb body limit, `express-mongo-sanitize` plus Zod validation against NoSQL injection, bcrypt passwords, and a login limit of 10 attempts per 15 minutes per IP.

## Known limitations

- No leave management, payroll or notifications. Passwords are reset by an admin.
- The daily cap uses conditional updates and compensation, not transactions, so a crash between steps can leave a day total out of step with its entries. `npm run reconcile` finds and repairs this.
- The 8 to 10 hour band is advisory: days outside it can be submitted and are flagged in reports.
- All dates use one organisation timezone; multi-timezone organisations are not supported.
- Not deployed; the app runs locally.
- The manual QA items listed above have not been repeated since the last rule change.

## AI development experience (Code0)

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) as a pair programmer: I described the change I wanted, read what it produced, then checked the result myself in the running app before keeping it. Where Code0 asked clarifying questions (for example on the reminder banner), my answers shaped the result. The design decisions that matter are written down in [docs/DECISIONS.md](docs/DECISIONS.md), and the full log is in [docs/code0-log.md](docs/code0-log.md).

### Tasks where I used Code0

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | **Dashboard layout fix:** five summary cards in one row | Adjusted the card layout so the cards no longer wrap | Checked all five cards sit in one row with proper spacing and no overlap | Compact, aligned dashboard ([screenshot](docs/screenshots/code0-01.png)) |
| 2 | **Sidebar redesign:** collapsible, role-aware navigation | Proposed a more flexible navigation structure with expanded and collapsed states | Toggled both states, checked icons stay reachable and the main content resizes | Sidebar that saves screen space ([screenshot](docs/screenshots/code0-02.png)) |
| 3 | **Unsaved-changes warning** on the timesheet page | Implemented detection of unsaved edits and the prompt on leaving, refreshing or closing | Checked the prompt appears with unsaved edits, offers stay or discard, and does not appear after saving | Users no longer lose edits by accident ([screenshot](docs/screenshots/code0-03.png)) |
| 4 | **Missing-timesheet reminders:** in-app banner | Asked whether the banner should be dismissible, where it should appear and how long to wait before showing it again, then implemented my answers | Checked the banner appears when a timesheet is pending, links to the Timesheet page, and disappears after submission | Pending timesheets are harder to forget ([screenshot](docs/screenshots/code0-04.png)) |
| 5 | **API documentation:** OpenAPI / Swagger spec for the backend | Inspected the existing routes, generated an OpenAPI spec covering endpoints, parameters and responses, and served it at `/api/docs` | Opened `/api/docs` and checked the endpoints are listed with the right methods and descriptions | One place to explore and try the API without reading the route code ([screenshot](docs/screenshots/code0-05.png)) |

### API documentation

With the server running, open **http://localhost:5000/api/docs** to browse and try every endpoint in Swagger UI. The raw spec is at `/api/docs/openapi.json`. The page loads Swagger UI from a CDN, so it needs an internet connection.

## Project documents

- [docs/SPEC.md](docs/SPEC.md): specification and business rules
- [docs/DECISIONS.md](docs/DECISIONS.md): key design decisions and why
- [docs/code0-log.md](docs/code0-log.md): Code0 activity log
- `/api/docs` (when the server is running): interactive API documentation
