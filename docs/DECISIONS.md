# Key decisions (follow-up call cheat sheet)

- **Hours outside 8 to 10 only warn (replaces D5 and D6, changed by the user):** a day can be saved and submitted with any total from 15 minutes to 24 hours. The page warns under 8 h and over 10 h; the reports still flag working days under 8 h. 24 h stays as the hard limit, enforced by the same atomic counter, and one entry is still 15 minutes to 10 hours.
- **Integer minutes:** sums and cap comparisons are exact, with no floating-point drift from decimal hours.
- **String dates (`YYYY-MM-DD`):** a work date is a calendar day, not an instant, so it cannot shift with timezones and still sorts and range-matches correctly.
- **DayTimesheet counter:** one conditional `$inc` on one document enforces the 10-hour cap atomically, where read-then-write would let parallel requests both pass.
- **Express 4, not 5:** `express-mongo-sanitize` (spec §13) reassigns `req.query`, which Express 5 makes read-only.
- **Default Tailwind palette removed:** only colours defined in `theme.css` produce classes, so the one-file colour rule is enforced by the build.
- **Edit order for the cap:** an entry that grows reserves minutes first; one that shrinks is written first and frees minutes after. Undoing a half-done change can then never push a day over 10 hours.
- **Editing old days:** the backdate limit applies to new entries only, so a rejected day can still be corrected after 14 days. Project and task must still be loggable when the minutes go up.
- **Grid flags ignore the status filter:** the filter changes which hours are counted, not whether a day is missing or rejected. Uncounted hours show in brackets.
- **Join date:** days before an employee's join date are not "missing". Inactive employees are never flagged missing.
- **`mine=true` on GET /projects:** managers and admins can read every project, but may only log against those they are members of.
- **Demo seed skips existing days:** re-running it cannot overwrite work done in the app.
- **CSV safety:** text starting with `=`, `+`, `-` or `@` is prefixed with `'` so a spreadsheet does not run it as a formula.
- **Previous working day** means the last weekday that is not a holiday, not the last day with entries. If it is empty, nothing is copied and the message names the date.
- **Partial success:** copy and bulk approve apply the single-item rules to each item and report the ones refused, so one bad item does not block the rest.
- **Dashboard missing days** use the same rule as the compliance report: the last 14 days including today, from the join date.

