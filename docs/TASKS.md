# Implementation plan

Section numbers refer to [SPEC.md](SPEC.md). Work top to bottom.

## Rules for every subphase

- `docs/` must stay in `.gitignore`. Never `git add` it, not even with `-f`.
- Because `docs/` is not pushed, anything the public repo needs goes outside it: README screenshots in `screenshots/`, and the Code0 activities and architecture diagram written into README.md itself.
- Build API, validation, audit writes (§4.10), tests and UI for that subphase only.
- Every UI page has loading, empty and error states, labelled inputs, and works at 360px (§11.3).
- Tick a box only when its "done when" check has been run and passed, and all earlier tests still pass.
- A phase is finished only when every box in it is ticked.
- Add to README, DECISIONS.md and code0-log.md as you go.

## Needs you (cannot be done by an AI assistant alone)

- [ ] Before 1.1: MongoDB available (Atlas cluster or local) and `server/.env` filled
- [ ] Throughout: run the Code0 activities, screenshot each, check the result yourself (does not block the build)
- [ ] Throughout: commit after each subphase
- [ ] Before 7.1: GitHub (public repo), Atlas, Render and Vercel accounts
- [ ] 7.3: submit the links

---

## The 5 Code0 places

**Rule for the assistant:** do not wait for me. When you finish one of these subphases, tell me it is a Code0 place, give me a short prompt to paste into Code0 and what to verify, then continue. I run Code0 when I can, on the code already built, to understand, debug, refactor or test it.

| # | Subphase | Do this in Code0 | Verify yourself |
|---|---|---|---|
| 1 | 1.1 Server scaffold | Explain and review the middleware chain and error handling | Read each file; hit health and an unknown route |
| 2 | 1.3 Models and utils | Review the Mongoose models and indexes | Inspect indexes; test duplicate-key behaviour |
| 3 | 3.1 Entry API | Stress and debug the atomic daily cap | 20-parallel-request test; `totalMinutes` equals the entry sum |
| 4 | 4.3 Monthly grid | Explain and check the aggregation pipeline | Compare with hand-calculated fixture totals |
| 5 | 6.1 Test completion | Add missing test cases and refactor a service | Break a rule and confirm a test fails |

Screenshot each session, log it in [code0-log.md](code0-log.md) and summarise it in README.md.

---

## Phase 1: Foundation

- [x] **1.1 Server scaffold**: config, app/server, envelopes, `ApiError`, `asyncHandler`, validate and error middleware, 404, logging, health, test setup, `.env.example`
  - Spec: §6.1, §6.9, §6.10, §10, §12, §16
  - Done when: `GET /api/health` reports database connectivity and an unknown route returns the 404 envelope.
- [x] **1.2 Client scaffold**: Vite, Tailwind, `theme.css`, router, Axios instance, TanStack Query, `AppLayout`, `Toast`, error boundary, `.env.example`
  - Spec: §10, §11.2, §11.3, §12
  - Done when: the app runs, calls the health endpoint, and takes every colour from `theme.css`.
- [x] **1.3 Models and utils**: all seven models and indexes, `minutes`, `dateUtils`, `stateMachine`
  - Spec: §3 (BR-02, 05, 06, 07, 11), §5, §8 (day type), §14 (unit)
  - Done when: util unit tests pass, indexes exist in MongoDB, and audit records cannot be updated or deleted.

## Phase 2: Accounts and master data

- [x] **2.1 Auth API**: login, me, change password, authenticate, authorize, rate limit, audit service, first-admin seed
  - Spec: §2, §3 (BR-14, 19), §4.1, §4.10, §6.2, §13
  - Done when: auth tests pass (bad login, expired token, inactive user, forced change, rate limit).
- [x] **2.2 Auth UI**: login, change password, own profile, auth context, `ProtectedRoute`, `RoleRoute`, role-aware sidebar, logout on 401
  - Spec: §2, §10, §11.1, §11.2, §11.3
  - Done when: the seeded admin logs in, is forced to change password, and each role sees only its links.
- [x] **2.3 Employees**: create, list with search, filters and pagination, edit, deactivate, reset password; `DataTable`, `ConfirmDialog`
  - Spec: §3 (BR-15, 18, 21), §4.2, §6.3
  - Done when: duplicate email or code and last-admin tests pass, and every action works in the UI.
- [x] **2.4 Projects and tasks**: create, edit, archive, members, tasks
  - Spec: §3 (BR-15, 16), §4.3, §4.4, §6.4
  - Done when: an admin sets up a project with members and tasks, and an employee sees only member projects.
- [x] **2.5 Holidays**: add, list by year, delete
  - Spec: §4.5, §6.5
  - Done when: a holiday added in the UI changes that date's day type.

## Phase 3: Timesheets and approvals

- [x] **3.1 Entry API**: day, week, create, update, delete, atomic daily cap
  - Spec: §3 (BR-01 to 10, 17), §4.6, §6.6, §7.1 to §7.3
  - Done when: the 20-parallel-request test never exceeds 600 and `totalMinutes` equals the entry sum.
- [x] **3.2 Day view UI**: date picker, `WeekStrip`, `EntryRow`, `HoursInput`, `DayProgressBar`, `StatusBadge`, add, edit, delete
  - Spec: §4.6 (FR-S1 to S6), §9, §11.1, §11.2
  - Done when: a full day can be logged in the browser and server errors appear on the right fields.
- [x] **3.3 Submit and recall**: API and UI, including the reviewer comment
  - Spec: §3 (BR-04, 11), §4.6 (FR-S7), §6.6, §7.4, §7.5
  - Done when: under 8 hours is rejected, exactly 8 is accepted, weekend rule works, and the day locks.
- [x] **3.4 Approvals**: queue, day review drawer, approve, reject, admin reopen
  - Spec: §3 (BR-12, 13), §4.7, §6.7, §7.5
  - Done when: reject, resubmit, approve works end to end, self-approval is blocked, and a two-reviewer race gives one success.

## Phase 4: Reports

- [x] **4.1 Seed data**: full demo data, idempotent
  - Spec: §15
  - Done when: running `seed` twice gives the same data.
- [x] **4.2 My summary**: API and UI, `DateRangePicker`, quick ranges, share chart, daily bars, CSV util and `CsvExportButton`
  - Spec: §3 (BR-20), §4.8 (FR-R1, R6), §6.8, §8
  - Done when: totals match a hand-calculated fixture and the CSV matches the screen.
- [x] **4.3 Monthly grid**: API and UI, `MonthPicker`, `MonthlyGrid`, flags, legend, filters, CSV
  - Spec: §4.8 (FR-R2), §6.8, §8
  - Done when: every cell flag has a unit test and renders, and row and column totals match the fixture.
- [x] **4.4 Employee and project totals**: API, UI, CSV
  - Spec: §4.8 (FR-R3, R4), §6.8, §8
  - Done when: both match the fixture and respect the status filter.
- [x] **4.5 Compliance**: API and UI
  - Spec: §4.8 (FR-R5), §6.8, §8
  - Done when: missing and under-8 days match the fixture.

## Phase 5: Dashboard, audit and extras

- [x] **5.1 Dashboard**: counts per role
  - Spec: §4.9, §6.9
  - Done when: each role sees correct counts from seed data.
- [x] **5.2 Audit log viewer**: filtered, paginated, admin only
  - Spec: §4.10, §6.9
  - Done when: every action listed in §4.10 shows up after being performed.
- [x] **5.3 Copy previous working day** (optional in spec, cut first)
  - Spec: §4.6 (FR-S8), and BR-01 to 10 still apply
  - Done when: copied entries obey the cap, duplicate and project rules.
- [x] **5.4 Bulk approve** (optional in spec, cut first)
  - Spec: §4.7 (FR-W5), §6.7
  - Done when: each item follows the single-approve rules and failures are reported per item.

## Phase 6: Quality

- [x] **6.1 Test completion**: every business rule BR-01 to 21 traced to a test, role checks for every route family
  - Spec: §3, §14, §19
  - Done when: all tests pass with at least 80% coverage on services and utils.
- [x] **6.2 Reconcile and security**: reconcile script, helmet, CORS, body limit, sanitising
  - Spec: §7.6, §13
  - Done when: reconcile reports zero mismatches and repairs a deliberately broken total.
- [ ] **6.3 Manual QA and fixes**: full checklist for each role, 360px, keyboard, network failure retry
  - Spec: §10, §11.3, §14 (manual QA)
  - Done when: the checklist is in the README, passes, and anything unfixed is listed as a limitation.

## Phase 7: Ship

- [ ] **7.1 Deploy**: Atlas, Render, Vercel, production seed
  - Spec: §16
  - Done when: the live app works with the demo credentials.
- [ ] **7.2 Documentation**: README in full, architecture diagram, screenshots or GIF, known limitations, Code0 log
  - Spec: §17, §18
  - Done when: a fresh clone runs by following only the README.
- [ ] **7.3 Final check and submit**: definition of done, no secrets, explain-it-yourself review
  - Spec: §19
  - Done when: every item in §19 is true and the links are sent.
