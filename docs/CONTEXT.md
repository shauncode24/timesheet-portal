# AI briefing: TimeSheet Portal

Employees log daily time (project + task + hours); managers approve days and read monthly reports. Full spec: [SPEC.md](SPEC.md). Read only the sections your task names.

## Working rules (always apply)

1. **NEVER MAKE A COMMIT OF YOUR OWN. ONLY THE USER COMMITS.**
2. **NEVER CREATE A BRANCH ON YOUR OWN.**
3. **ALWAYS GIVE A SHORT COMMIT MESSAGE AFTER EACH RESPONSE.** When the user asks for one phase with multiple subphases in a single go, always give a separate `git add` command and commit message for each subphase.
4. **Colours live in one file: `client/src/styles/theme.css`.** No colour values (hex, rgb, hsl, named colours, Tailwind palette classes such as `bg-blue-500`) anywhere else. Use its variables or the matching classes (`bg-surface`, `text-accent`). Add a variable there if a new colour is needed.
5. **Business rules live in services, never in controllers.**
6. **No code beyond the task given.** No extra features, files, packages or refactors.
7. **`docs/` stays in `.gitignore`.** Never `git add` it. Anything the public repo needs goes outside `docs/`.

## Stack and structure (§12)

MongoDB + Mongoose, Express, React (Vite), Node. Zod, JWT, bcrypt. TanStack Query, react-hook-form, Axios, Recharts, Tailwind. Tests: Jest, Supertest, mongodb-memory-server.

```
server/
  src/
    config/       env.js, db.js
    models/       User, Project, Task, Holiday, TimesheetEntry, DayTimesheet, AuditLog
    routes/       auth, employees, projects, tasks, holidays, timesheets, approvals, reports, dashboard, audit
    controllers/
    services/     auth, employee, project, timesheet, approval, report, audit
    middleware/   authenticate, authorize, validate, errorHandler, rateLimiter
    validators/   Zod schemas per module
    utils/        ApiError, asyncHandler, dateUtils, minutes, csv, stateMachine
    scripts/      seed.js, reconcile.js
    app.js, server.js
  tests/          unit/ integration/ helpers/
client/src/       api/ components/ context/ hooks/ pages/ routes/ styles/ utils/
docs/
```

## Layering

`routes → controllers → services → models`

- **Routes:** path + middleware (`authenticate`, `authorize`, `validate`) + controller.
- **Controllers:** HTTP only. Read the request, call a service, send the envelope. Wrapped in `asyncHandler`.
- **Services:** business rules (§3), object-level authorisation, audit writes. Throw `ApiError`. Never touch `req`/`res`.
- **Models:** schemas and indexes (§5).

## Fixed decisions (do not revisit)

- **D1** Time is integer minutes. UI shows hours in 0.25 steps.
- **D2** Dates are `YYYY-MM-DD` strings in Asia/Kolkata. Never store JS `Date` for a work date.
- **D3** No public signup. Admins create accounts.
- **D4** Managers and admins see reports for all employees. Approval: direct manager or admin only.
- **D5** (changed) The daily limit is 24 hours, enforced atomically in the database (§7). 8 to 10 hours is a warning only; see DECISIONS.md.
- **D6** (changed) Nothing about 8 or 10 hours is checked on save or submit. A day only needs at least one entry to submit.
- **D7** Approved days are locked.
- **D8** Own report defaults to all statuses; manager reports to submitted + approved. Both accept a status filter.
- **D9** Managers and admins have timesheets too.

## Envelopes (§6.1, §6.10, §10)

```json
{ "success": true, "data": {}, "meta": { "page": 1, "limit": 20, "total": 0 } }
```

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Invalid input", "details": [{ "field": "email", "message": "Invalid email" }] } }
```

`meta` is for lists only; `details` for field errors only. Base path `/api`. Error codes come from §6.10; do not invent new ones. 500s return a generic message.

## Naming and style

- JavaScript, ES modules, `async/await`. 2-space indent, single quotes, semicolons.
- `camelCase` for variables and functions; `PascalCase` for models, classes and React components; `UPPER_SNAKE_CASE` for constants, env vars and error codes.
- Server files: `timesheet.routes.js`, `timesheet.controller.js`, `timesheet.service.js`, `timesheet.validator.js`. Models: `TimesheetEntry.js`.
- Client files: components and pages `PascalCase.jsx`; hooks `useSomething.js`. Function components only.
- URL paths are lowercase and kebab-case. JSON fields are `camelCase`.
- Small, readable functions. Comments explain why, not what.
- Never log passwords or tokens. Never return `passwordHash`. No secrets in the repo; document variables in `.env.example`.
