# TimeSheet Portal: Project Specification

Prepared for the Frigga Cloud MERN practical task. Version 1.0. Stack: MongoDB, Express.js, React.js, Node.js.

## 1. Overview

### 1.1 Problem

Employees need one place to record daily time against projects and tasks. Managers need an accurate month-end view of who spent how many hours, on which day, on which project. The organisation needs the daily-hours rules enforced by the system, not by hand.

### 1.2 Goals

- G1: Employees log daily time as entries of project + task + hours.
- G2: The system enforces a minimum of 8 hours and a maximum of 10 hours per day.
- G3: Employees view their own summary across projects for any date range.
- G4: Managers view hours per employee per day for a month, total hours per project, and total hours per employee.
- G5: Admins maintain master data: employees, projects, tasks, holidays.
- G6: Every state change is validated, authorised and audited.

### 1.3 Non-goals

Payroll, billing, leave management, email or push notifications, live timers, multi-organisation tenancy, SSO, native mobile app, third-party integrations.

### 1.4 Fixed design decisions

- D1: Time is stored as integer minutes. The UI shows hours in 0.25 steps (15 minutes).
- D2: Dates are stored as ‘YYYY-MM-DD’ strings in one organisation timezone (Asia/Kolkata), never as JS Date objects, to avoid timezone drift.
- D3: No public signup. Admins create accounts.
- D4: Managers and admins see reports for all employees. Approval is limited to the employee’s direct manager, plus admins.
- D5: The 10-hour cap is enforced atomically in the database (section 7), not only in application code.
- D6: The 10-hour maximum is checked on every save. The 8-hour minimum is checked on submit.
- D7: Approved days are locked.
- D8: Report status defaults: an employee’s own report includes all statuses; manager reports include submitted and approved only. Both accept a status filter.
- D9: Managers and admins also have timesheets of their own.

## 2. Roles and permissions

**Employee**

- Log in, change own password, view own profile.
- View projects they are a member of, and the active tasks of those projects.
- Create, edit and delete own entries on days with status draft or rejected.
- Submit and recall own days.
- View own reports and dashboard.

**Manager** (everything an employee can do, plus)

- View the employee list and all reports: monthly grid, per-employee, per-project, compliance.
- View, approve or reject submitted days of direct reports.
- Export reports as CSV.

**Admin** (everything a manager can do, plus)

- Create, edit, deactivate employees and reset passwords.
- Create, edit, archive projects; manage project members; create, edit, deactivate tasks.
- Manage holidays.
- Approve or reject any employee’s day; reopen an approved day with a reason.
- View the audit log.

One role per user. Role is checked server-side on every protected route.

## 3. Business rules

- BR-01: One entry = one employee + one date + one project + one task + minutes + optional note.
- BR-02: Entry minutes are an integer, a multiple of 15, between 15 and 600 inclusive.
- BR-03: The sum of minutes for one employee on one date never exceeds 600, on every create and update.
- BR-04: A day can be submitted only if its total is at least 480 and at most 600. On a weekend or holiday the minimum is relaxed: the total must be greater than 0 and at most 600.
- BR-05: A working day is Monday to Friday that is not a holiday. Weekend and holiday entries are allowed but never required.
- BR-06: Entries cannot be dated in the future.
- BR-07: Entries cannot be dated older than BACKDATE\_LIMIT\_DAYS (default 14) before today.
- BR-08: An employee can log only against a project that is active and has them as a member, and a task that is active and belongs to that project.
- BR-09: Duplicate (employee, date, project, task) is rejected. The user edits the existing entry.
- BR-10: Entries can be created, edited or deleted only while the day status is draft or rejected.
- BR-11: Day status transitions allowed: draft -> submitted; rejected -> submitted; submitted -> draft (recall by employee); submitted -> approved; submitted -> rejected; approved -> draft (admin reopen with reason). Anything else is rejected with INVALID\_TRANSITION.
- BR-12: Rejection requires a comment of 5 to 500 characters.
- BR-13: Only the employee’s direct manager or an admin may approve or reject. Nobody may approve or reject their own day.
- BR-14: A deactivated employee cannot log in. Their historical data is retained and still appears in reports.
- BR-15: Projects, tasks and employees are never hard-deleted. They are archived or deactivated.
- BR-16: Removing an employee from a project does not change their existing entries.
- BR-17: Entry date must be on or after the project’s startDate and, if endDate is set, on or before it.
- BR-18: Email is unique case-insensitively. employeeCode is unique.
- BR-19: Password: at least 8 characters, at least one letter and one digit.
- BR-20: A report date range may not exceed 366 days, and ‘from’ must not be after ‘to’.
- BR-21: The last active admin cannot be deactivated or demoted. Nobody can deactivate themselves.

## 4. Functional requirements

### 4.1 Authentication

- FR-A1: Login with email and password returns a JWT (8 hour expiry) and the user profile.
- FR-A2: Missing, malformed or expired tokens are rejected with 401.
- FR-A3: Insufficient role is rejected with 403.
- FR-A4: A user with mustChangePassword true can only call change-password and me until the password is changed.
- FR-A5: Change password requires the current password.
- FR-A6: Inactive users cannot log in, and their existing tokens stop working (the auth middleware loads the user and checks isActive).
- FR-A7: Login is rate-limited. Error messages never reveal whether the email exists.

### 4.2 Employee management (admin)

- FR-E1: Create employee with employeeCode, name, email, initial password, role, designation, department, managerId, joinDate. mustChangePassword is set true.
- FR-E2: List with search (name, email, code), filters (role, department, isActive) and pagination.
- FR-E3: Edit details. Email and code stay unique.
- FR-E4: Deactivate and reactivate (BR-21 applies).
- FR-E5: Reset password generates a temporary password shown once and sets mustChangePassword.
- FR-E6: managerId must reference an active user with role manager or admin, and not the employee themselves.

### 4.3 Project management (admin)

- FR-P1: Create project with code (unique, uppercase), name, description, startDate, optional endDate, status.
- FR-P2: List, search and filter by status. Employees see only projects they are members of.
- FR-P3: Edit project. Status values: active, on\_hold, completed, archived. Only active projects accept new entries.
- FR-P4: Manage the member list (replace the full set of member ids).
- FR-P5: No delete. Archive instead.

### 4.4 Task management (admin)

- FR-T1: A task belongs to exactly one project. The name is unique within the project, case-insensitive.
- FR-T2: Edit and deactivate tasks. Inactive tasks are hidden from the entry form but stay visible in history and reports.

### 4.5 Holidays (admin)

- FR-H1: Add a holiday (date, name). Date is unique.
- FR-H2: Delete a holiday. Holidays affect day-type calculation only.

### 4.6 Timesheet entry (all roles, own data)

- FR-S1: Day view: choose a date and see its entries, total, progress against the 8 to 10 hour band, and status.
- FR-S2: Add entry: project dropdown (active member projects), task dropdown (filtered by project), hours input (0.25 steps), optional note.
- FR-S3: Edit minutes and note of an entry. To change project or task, delete and re-add.
- FR-S4: Delete an entry.
- FR-S5: The live total updates as rows change. Below 8 hours shows a warning. Above 10 hours is blocked with a clear message.
- FR-S6: Week strip showing each day’s total and status with a colour indicator.
- FR-S7: Submit a day, and recall a submitted day that is not yet reviewed.
- FR-S8 (optional, cut first): Copy the previous working day’s entries.

### 4.7 Approval workflow (manager, admin)

- FR-W1: Approval queue of submitted days for direct reports (admin sees all), filterable by employee and date range.
- FR-W2: Open a day to see its entries, then approve or reject (comment required).
- FR-W3: The employee sees the rejection comment, edits and resubmits.
- FR-W4: Admin can reopen an approved day with a reason. The day returns to draft.
- FR-W5 (optional, cut first): Bulk approve selected days.

### 4.8 Reports

- FR-R1: My summary (any role, own data): total minutes by project, by task within project, and by day for a chosen range, with percentage share per project. Quick ranges: this week, last week, this month, last month, custom.
- FR-R2: Monthly employee-by-day grid (manager, admin): for a month, one row per employee, one column per calendar day, cell = hours, plus row totals and column totals.
- FR-R3: Employee totals (manager, admin): for a range, total hours per employee across all projects, days logged, average hours per logged day, and per-project breakdown.
- FR-R4: Project totals (manager, admin): for a range, total hours per project across all employees, number of contributors, and breakdown by employee and by task.
- FR-R5: Compliance (manager, admin): employees with missing working days or days under 8 hours, listed with dates.
- FR-R6: CSV export for R1, R2, R3, R4.

### 4.9 Dashboard

- Employee: today’s logged hours and status, this week’s hours, count of missing working days in the last 14 days, count of rejected days.
- Manager: all of the above plus the count of days awaiting approval.
- Admin: all of the above plus counts of active employees and active projects.

### 4.10 Audit log (admin)

Append-only. Recorded actions: login\_failed (optional), employee.created, employee.updated, employee.status\_changed, employee.password\_reset, project.created, project.updated, project.members\_changed, task.created, task.updated, holiday.created, holiday.deleted, entry.created, entry.updated, entry.deleted, day.submitted, day.recalled, day.approved, day.rejected, day.reopened. Each record stores actor, action, entity, subject employee, before and after snapshots, reason, and timestamp.

## 5. Data model (Mongoose)

All collections use timestamps (createdAt, updatedAt).

### 5.1 User

- employeeCode: String, required, unique, uppercase, trimmed, pattern A-Z, 0-9 and hyphen, 3 to 20 chars.
- name: String, required, 2 to 100.
- email: String, required, unique, lowercase, valid email.
- passwordHash: String, required, select false.
- role: enum employee | manager | admin, default employee.
- designation, department: String, optional, max 100.
- managerId: ObjectId ref User, optional.
- joinDate: String ‘YYYY-MM-DD’, optional.
- isActive: Boolean, default true.
- mustChangePassword: Boolean, default true.
- lastLoginAt: Date.
- Indexes: unique email, unique employeeCode, managerId, compound (role, isActive).

### 5.2 Project

- code: String, required, unique, uppercase, 2 to 12.
- name: String, required, 2 to 120.
- description: String, max 1000.
- status: enum active | on\_hold | completed | archived, default active.
- startDate: String ‘YYYY-MM-DD’, required. endDate: optional, not before startDate.
- memberIds: array of ObjectId ref User.
- createdBy: ObjectId ref User.
- Indexes: unique code, status, memberIds.

### 5.3 Task

- projectId: ObjectId ref Project, required.
- name: String, required, 2 to 120. nameKey: lowercase trimmed copy used for uniqueness.
- description: String, max 500.
- isActive: Boolean, default true.
- Index: unique (projectId, nameKey).

### 5.4 Holiday

- date: String ‘YYYY-MM-DD’, required, unique.
- name: String, required, 2 to 100.

### 5.5 TimesheetEntry

- employeeId: ObjectId ref User, required.
- workDate: String ‘YYYY-MM-DD’, required.
- projectId, taskId: ObjectId refs, required.
- minutes: Number, integer, 15 to 600, multiple of 15, required.
- note: String, max 500.
- Indexes: unique (employeeId, workDate, projectId, taskId); (workDate, employeeId); (projectId, workDate).

### 5.6 DayTimesheet

- employeeId, workDate: required.
- totalMinutes: Number, integer, 0 to 600, default 0.
- status: enum draft | submitted | approved | rejected, default draft.
- submittedAt, reviewedBy (ref User), reviewedAt, reviewComment.
- Indexes: unique (employeeId, workDate); (status, workDate).
- Invariant: totalMinutes always equals the sum of that employee-day’s entries. A reconcile script recomputes and repairs it.

### 5.7 AuditLog

- actorId, action, entityType, entityId, subjectEmployeeId (optional), before (Mixed), after (Mixed), reason, createdAt.
- Append-only: no update or delete routes, and model hooks block updates and deletes.
- Indexes: createdAt descending; (entityType, entityId).

## 6. API specification

### 6.1 Conventions

- Base path /api. JSON bodies. Auth header: Authorization Bearer \<token>.
- Success envelope: success true, data, optional meta.
- Error envelope: success false, error with code, message, optional details (field errors).
- Lists accept page and limit (default 20, max 100) and return meta with page, limit, total.
- Dates in requests are ‘YYYY-MM-DD’. Months are ‘YYYY-MM’.

### 6.2 Auth

- POST /api/auth/login (public): email, password -> token, user. 401 on failure.
- GET /api/auth/me (any): current user.
- POST /api/auth/change-password (any): currentPassword, newPassword.

### 6.3 Employees

- POST /api/employees (admin): create.
- GET /api/employees (admin, manager): search, role, department, isActive, page, limit.
- GET /api/employees/:id (admin, manager; employee only for self).
- PATCH /api/employees/:id (admin): edit details.
- PATCH /api/employees/:id/status (admin): isActive.
- POST /api/employees/:id/reset-password (admin): returns a temporary password once.

### 6.4 Projects and tasks

- POST /api/projects (admin).
- GET /api/projects (any; employees see only member projects): status, search.
- GET /api/projects/:id (any with access).
- PATCH /api/projects/:id (admin): details and status.
- PUT /api/projects/:id/members (admin): employeeIds (replaces the set).
- POST /api/projects/:projectId/tasks (admin).
- GET /api/projects/:projectId/tasks (any with access): isActive filter.
- PATCH /api/tasks/:id (admin): details and isActive.

### 6.5 Holidays

- POST /api/holidays (admin). GET /api/holidays?year= (any). DELETE /api/holidays/:id (admin).

### 6.6 Timesheets (own data only)

- GET /api/timesheets/day?date= -> day record (or a default draft with total 0) and its entries.
- GET /api/timesheets/week?start= -> seven days with total, status and day type (working, weekend, holiday).
- POST /api/timesheets/entries: workDate, projectId, taskId, minutes, note.
- PATCH /api/timesheets/entries/:id: minutes, note.
- DELETE /api/timesheets/entries/:id.
- POST /api/timesheets/days/:date/submit.
- POST /api/timesheets/days/:date/recall.

### 6.7 Approvals (manager, admin)

- GET /api/approvals: status (default submitted), employeeId, from, to, page, limit.
- GET /api/approvals/day: employeeId, date -> day record and entries.
- POST /api/approvals/approve: employeeId, workDate.
- POST /api/approvals/reject: employeeId, workDate, comment.
- POST /api/approvals/reopen (admin): employeeId, workDate, reason.
- POST /api/approvals/bulk-approve (optional): items list.

### 6.8 Reports

- GET /api/reports/me/summary: from, to, optional status, format=csv. Returns byProject (with byTask), byDay, totals.
- GET /api/reports/monthly (manager, admin): month, optional employeeId, projectId, department, status, format=csv.
- GET /api/reports/employees (manager, admin): from, to, optional status, format=csv.
- GET /api/reports/projects (manager, admin): from, to, optional status, format=csv.
- GET /api/reports/compliance (manager, admin): from, to.

### 6.9 Other

- GET /api/dashboard (any): role-specific counts (section 4.9).
- GET /api/audit-logs (admin): entityType, actorId, action, from, to, page, limit.
- GET /api/health (public): status and database connectivity.

### 6.10 Error codes

- 400 VALIDATION\_ERROR (details lists fields), DATE\_IN\_FUTURE, DATE\_TOO\_OLD, DATE\_OUTSIDE\_PROJECT.
- 401 UNAUTHENTICATED, INVALID\_CREDENTIALS, PASSWORD\_CHANGE\_REQUIRED.
- 403 FORBIDDEN, PROJECT\_NOT\_ASSIGNED.
- 404 NOT\_FOUND.
- 409 DUPLICATE\_ENTRY, DUPLICATE\_KEY, DAILY\_CAP\_EXCEEDED, DAY\_LOCKED, INVALID\_TRANSITION.
- 422 MIN\_HOURS\_NOT\_MET.
- 429 RATE\_LIMITED.
- 500 INTERNAL\_ERROR (generic message, no stack trace in production).

## 7. Concurrency and consistency

The rule ‘no more than 10 hours a day’ must hold even when two requests arrive at the same time. A read-then-write check is not safe. The DayTimesheet document is the atomic counter.

### 7.1 Add entry

1. Validate the input and the date rules (BR-02, 06, 07, 08, 17) in the service layer.
2. Ensure the day document exists: upsert (employeeId, workDate) with $setOnInsert status draft and totalMinutes 0.
3. Reserve the minutes with one conditional update: findOneAndUpdate where employeeId, workDate, status in (draft, rejected) and totalMinutes <= 600 minus the new minutes, applying $inc totalMinutes by the new minutes.
4. If step 3 returns null, load the day to choose the error: DAY\_LOCKED if status is submitted or approved, otherwise DAILY\_CAP\_EXCEEDED.
5. Insert the entry. If the insert fails (duplicate key or validation), compensate with $inc by minus the reserved minutes, then rethrow.
6. Write the audit record.

### 7.2 Update entry

Compute delta = newMinutes minus oldMinutes. If delta is positive, reserve it as in 7.1 step 3. If negative, $inc by delta (still requires draft or rejected). Then update the entry. If the entry update fails, reverse the $inc.

### 7.3 Delete entry

Delete the entry, then $inc totalMinutes by minus its minutes, conditioned on status draft or rejected (checked before the delete).

### 7.4 Submit

One conditional update: where status in (draft, rejected) and totalMinutes within the required band for that day type, set status submitted and submittedAt. A null result is resolved into DAY\_LOCKED, INVALID\_TRANSITION or MIN\_HOURS\_NOT\_MET. Double-clicks are harmless because the second call finds status submitted.

### 7.5 Approve, reject, recall, reopen

Each is a single findOneAndUpdate conditional on the expected current status. This enforces the state machine in BR-11 and prevents two reviewers from both acting on the same day.

### 7.6 Reconcile

npm script ‘reconcile’ recomputes totalMinutes for every day from its entries and reports mismatches. It is a safety net, not part of normal flow.

## 8. Report logic

Common: match entries by workDate range (string comparison works for YYYY-MM-DD) and, where requested, join DayTimesheet to filter by status. All sums are in minutes and converted to hours in the response (two decimals).

- Day type: holiday if the date exists in Holidays; weekend if Saturday or Sunday; otherwise working. Computed in a shared date utility, not in the pipeline.
- R1 My summary: match employeeId and range; group by (projectId, taskId) and sum; lookup project and task names; roll up to byProject with nested byTask; a second group by workDate gives byDay; percentage share = project minutes over total.
- R2 Monthly grid: match month range; join day status; group by (employeeId, workDate) summing minutes; group by employeeId pushing day totals; lookup employees. The application then fills the full day list for the month, adds the day type and cell flag, and computes row and column totals.
- Cell flags: ok (480 to 600), under (less than 480 on a working day), missing (no entry on a working day, and the date is not in the future), pending (status submitted), rejected, holiday, weekend, future.
- R3 Employee totals: group by employeeId for total minutes and distinct days; a second grouping by (employeeId, projectId) gives the breakdown; average per logged day = total over distinct days.
- R4 Project totals: group by projectId for total minutes and distinct employeeIds; second groupings by (projectId, employeeId) and (projectId, taskId) give the breakdowns.
- R5 Compliance: for each active employee, list working days in the range that are missing or under 480 minutes. Joins the day calendar with grouped day totals, in the service layer.
- CSV: R2 columns are employee code, name, one column per day, total. R3 columns are code, name, total hours, days logged, average. R4 columns are project code, name, total hours, contributors. R1 columns are project, task, hours, share. Files are streamed with proper escaping.
- Performance: indexes in section 5 cover all matches. Reports return only aggregates, never raw entry lists.

## 9. Validation

- Server: a Zod schema per route validates body, query and params. Unknown keys are stripped. ObjectIds, calendar-valid dates (no 2026-02-31) and months are checked. Strings are trimmed.
- Business rules (section 3) are enforced in the service layer, not only in schemas.
- Client: react-hook-form with the same rules. Hours input accepts 0.25 to 10 in 0.25 steps. Submit is disabled while the day total is outside the allowed band, with the reason shown. Server errors are mapped back to the matching fields.

## 10. Error handling

- ApiError class (status, code, message, details) and an asyncHandler wrapper for all controllers.
- One central error middleware maps: Zod errors -> 400, Mongoose ValidationError -> 400, CastError -> 400, duplicate key 11000 -> 409, JWT errors -> 401, ApiError -> its own status, anything else -> 500 with a generic message.
- A 404 handler for unknown routes. Requests are logged with morgan; errors are logged with context, never with passwords or tokens.
- React: an error boundary, toast notifications for API errors, inline field errors, a retry action on network failure, and automatic logout with redirect on 401.

## 11. Frontend specification (React)

### 11.1 Pages and routes

- /login (public). /change-password (forced when mustChangePassword).
- /dashboard (all).
- /timesheet (all): day view with week strip, entries table, add row, totals bar showing the 8 to 10 hour band, status badge, reviewer comment, Save and Submit and Recall actions.
- /reports/me (all): range picker with quick ranges, project breakdown table, share chart, daily bars, CSV export.
- /approvals (manager, admin): queue and day review drawer with approve and reject.
- /reports/monthly, /reports/employees, /reports/projects, /reports/compliance (manager, admin).
- /admin/employees, /admin/projects (with members and tasks), /admin/holidays, /admin/audit (admin).

### 11.2 Components

AppLayout with role-aware sidebar, ProtectedRoute and RoleRoute, DataTable (sort, pagination, empty and loading states), DateRangePicker, MonthPicker, HoursInput, DayProgressBar (0 to 12 hours with the 8 to 10 band marked), WeekStrip, StatusBadge, EntryRow, ConfirmDialog, Toast, CsvExportButton, charts (Recharts) for share and daily bars, MonthlyGrid with colour-coded flags and a legend.

### 11.3 Behaviour

- Axios instance attaches the token and handles 401 globally. Auth state in a context, token in memory with sessionStorage persistence.
- Server state via TanStack Query (cache, refetch after mutations). Optimistic updates are not used for entries, because the server may reject on the cap.
- Every page has loading, empty and error states. Layout is responsive down to 360px width. Inputs are keyboard accessible with labels.

## 12. Architecture and folder structure

Layers: routes -> controllers (HTTP only) -> services (business rules) -> models. Middleware: authenticate, authorize(roles), validate(schema), errorHandler, rateLimiter.

```
timesheet-portal/
  server/
    src/
      config/        env.js, db.js
      models/        User, Project, Task, Holiday, TimesheetEntry, DayTimesheet, AuditLog
      routes/        auth, employees, projects, tasks, holidays, timesheets, approvals, reports, dashboard, audit
      controllers/
      services/      auth, employee, project, timesheet, approval, report, audit
      middleware/    authenticate, authorize, validate, errorHandler, rateLimiter
      validators/    zod schemas per module
      utils/         ApiError, asyncHandler, dateUtils, minutes, csv, stateMachine
      scripts/       seed.js, reconcile.js
      app.js, server.js
    tests/
      unit/ integration/ helpers/
    .env.example
  client/
    src/
      api/ components/ context/ hooks/ pages/ routes/ utils/
    .env.example
  README.md
  docs/            screenshots, architecture diagram, code0-log.md
```

## 13. Security

- Passwords hashed with bcrypt (cost 10 or higher). passwordHash is never returned.
- JWT secret from environment, 8 hour expiry. The auth middleware reloads the user on each request to enforce isActive and the current role.
- helmet, CORS allowlist from environment, JSON body size limit, express-rate-limit (login: 10 attempts per 15 minutes per IP), NoSQL injection protection through Zod validation plus express-mongo-sanitize.
- Authorisation checks are object-level: employees can only touch their own entries; managers can only approve direct reports. Tested explicitly.
- No secrets committed. .env.example documents every variable.

## 14. Testing plan

Tools: Jest, Supertest, mongodb-memory-server. Target: at least 80 percent coverage on services and utils.

**Unit**

- minutes utility: valid and invalid values, 15-minute steps, conversions.
- dateUtils: weekend, holiday, future, too-old, invalid calendar dates, month ranges.
- stateMachine: every allowed and every forbidden transition.
- report cell-flag logic: ok, under, missing, pending, rejected, holiday, weekend, future.

**Integration**

- Auth: login success and failure, expired token, inactive user, forced password change, rate limit.
- RBAC: each role against each protected route family; employee cannot read another’s data; manager cannot approve a non-report.
- Entries: create, edit, delete; duplicate rejected; inactive project or task rejected; non-member rejected; project date window enforced.
- Daily cap: 10 hours accepted exactly, 10 hours 15 minutes rejected; 20 parallel requests of 60 minutes each on an empty day, never exceeding 600 total; totalMinutes equals the entry sum afterwards.
- Submit: under 8 hours rejected; exactly 8 accepted; weekend and holiday relaxed rule; double submit safe; locked after submit.
- Approval flow: approve, reject without comment fails, reject then resubmit, reopen by admin only, self-approval blocked, two reviewers racing on one day results in exactly one success.
- Reports: fixture of known entries produces exact hand-calculated totals for R1 to R4; status filters respected; range limit enforced; CSV output parses back to the same numbers.
- Admin: duplicate email or code rejected; last admin protected; audit records created for every audited action and cannot be modified.

**Manual QA checklist** (in README): login for each role, full day entry to approval, grid colours, CSV opens in a spreadsheet, mobile width layout.

## 15. Seed data (npm run seed)

- 1 admin, 2 managers, 10 employees (each linked to a manager), with known demo credentials listed in the README.
- 4 projects with 3 to 5 tasks each; members assigned across employees.
- National and company holidays for the current year.
- Two months of generated entries: mostly compliant days, some under 8 hours, some missing, some submitted, approved and rejected, so every report and flag has data.
- Seeding bypasses the backdate limit and is idempotent (safe to re-run).

## 16. Configuration and deployment

**Environment variables (server):** PORT, MONGODB\_URI, JWT\_SECRET, JWT\_EXPIRES\_IN, CLIENT\_ORIGIN, BACKDATE\_LIMIT\_DAYS, ORG\_TIMEZONE, NODE\_ENV. **Environment variables (client):** VITE\_API\_URL.

**Deployment:** MongoDB Atlas (free cluster), API on Render, client on Vercel. Render’s free tier sleeps, so the README notes the first request may be slow and the health endpoint is used to warm it. Correctness never depends on background jobs, because the app has none.

**Run locally:** install dependencies in server and client, copy .env.example to .env, run seed, start server and client. Scripts: dev, start, test, seed, reconcile.

## 17. README and Code0 documentation plan

The README must contain, in order: project name and description; features; tech stack; architecture (diagram plus folder structure); setup and installation; how to run; demo credentials; screenshots or a short GIF (day entry, rejection and resubmit, monthly grid, project report); AI development experience; the 3 to 5 Code0 tasks; testing instructions; known limitations; live demo links.

**Code0 log (docs/code0-log.md).** For each activity record: what was asked, how it helped, what was independently verified, final outcome. Suggested activities:

1. Scaffolding the Express structure, middleware chain and error handling. Verified by reading each file and running the route tests.
2. Generating Mongoose models and indexes. Verified by inspecting indexes in Atlas and testing duplicate-key behaviour.
3. Debugging the daily cap race. Verified with the 20-parallel-request test and the reconcile script.
4. Drafting the report aggregation pipelines. Verified against hand-calculated fixture totals.
5. Generating test cases and refactoring services. Verified by mutation checks (break a rule, confirm a test fails).

Keep a screenshot of each Code0 session. Be able to explain every file in a follow-up call.

## 18. Known limitations (to state in the README)

- No leave management: leave days must be recorded as holiday or left without entries.
- Admins cannot enter time on behalf of employees, and employees cannot log beyond the backdate limit.
- One organisation, one timezone, one manager per employee.
- Reports are computed on demand with no caching, which is fine at this scale.
- Passwords are reset by admins; there is no email-based recovery.
- No notifications: employees and managers see state changes only in the app.
- Atomicity relies on conditional updates and compensation, not multi-document transactions, so a crash between steps can leave a mismatch that the reconcile script repairs.

## 19. Definition of done

- All FR items except those marked optional work end to end.
- Every business rule in section 3 is enforced and covered by a test.
- The 20-parallel-request cap test passes.
- Reports match fixture totals exactly.
- Role checks verified for every route family.
- Deployed with a public repository, live links, and demo credentials.
- README complete per section 17, including the Code0 log and known limitations.
- No secrets in the repository, and .env.example files are present.
- You can explain every file, the cap logic and the report pipelines without notes.
