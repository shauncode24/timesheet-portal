# TimeSheet Portal

## Project name and description

TimeSheet Portal is a MERN application where employees log daily time against projects and tasks, managers approve days and read monthly reports, and the daily-hours rules are enforced by the system.

> Work in progress. All application features are built; hardening, deployment and the remaining documentation are still to come.

## Features and functionality

- **Accounts:** login, forced first password change, roles (employee, manager, admin), login rate limit
- **Master data (admin):** employees, projects with members and tasks, holidays
- **Dashboard:** role-specific counts for today, this week, missing and rejected days, and pending approvals
- **Timesheets:** day view with week strip, 8 to 10 hour band, copy previous working day, submit and recall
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
cd server
npm install
cp .env.example .env   # set MONGODB_URI, and JWT_SECRET to a random string of 32+ characters

cd ../client
npm install
cp .env.example .env
```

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

## Known limitations

- No leave management, payroll or notifications. Passwords are reset by an admin.
- The daily cap uses conditional updates and compensation, not transactions, so a crash between steps can leave a day total out of step with its entries.

## Live demo
