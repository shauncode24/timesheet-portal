# Code0 activity log

Record only work actually done with Code0, at the time you do it. The README needs 3 to 5 activities. Screenshots go in [screenshots/](screenshots/).

Suggested activities (§17): Express scaffolding; Mongoose models and indexes; the daily cap race; report aggregation pipelines; test cases and refactoring.

---

## Activity 1: Dashboard Summary Cards Layout Correction

### What I asked
In the Dashboard UI, the ensure all five summary cards are displayed in a single horizontal row without wrapping.

### How it helped
It found where the summary cards are rendered in the dashboard page and changed the container to a non-wrapping flex row (`flex flex-nowrap gap-4`). That keeps all five cards on a single line with even spacing, instead of letting the fifth card drop onto a second row when the space is tight. It was a small, targeted layout change, so it was quick to review in the diff.

### What I verified independently
Checked the dashboard to make sure all five cards appeared in one row, with proper spacing and no overlapping or distorted content.

### Outcome
The dashboard now looks more organised and compact, with all five summary cards aligned neatly in a single row.

![Code0 session for activity](screenshots/code0-01.png)

---

## Activity 2: Sidebar Redesign

### What I asked
Redesign the application sidebar to make it collapsible and extensible, while keeping navigation simple and easy to use.

### How it helped
It provided a more flexible navigation structure, allowing users to save screen space when needed without losing access to the main navigation options.

### What I verified independently
Checked that the sidebar could switch between expanded and collapsed states, navigation icons remained accessible, and the main content adjusted correctly.

### Outcome
The sidebar navigation was redesigned to offer a more compact and flexible layout, improving usability and making better use of the available screen space.

![Code0 session for activity](screenshots/code0-02.png)

---

## Activity 3: Unsaved Changes Warning – Timesheet

### What I asked
Implement an unsaved-changes warning on the Timesheet page whenever a user attempts to leave, refresh, or close the page without saving their edits.

### How it helped
Helped implement the unsaved-changes detection and warning mechanism, handling navigation attempts and ensuring users are prompted before accidentally losing their timesheet edits.

### What I verified independently
Checked that the warning appears when navigating away with unsaved edits, provides options to stay on the page or discard changes, and does not appear after changes have been saved.

### Outcome
An additional safeguard was introduced to protect users from losing unsaved timesheet changes, making the editing experience more reliable and user-friendly.

![Code0 session for activity](screenshots/code0-03.png)

---

## Activity 4: Missing-Timesheet Reminders

### What I asked
Introduce reminders for users who have not completed or submitted their timesheets for the required period, using an in-app banner for now.

### How it helped
Code0 first asked me two clarifying questions: whether users should be able to dismiss the reminder and whether the notification should appear globally or only on the Dashboard. It then asked a follow-up about how long to wait before showing the reminder again after dismissal. Based on my responses, it implemented the reminder functionality accordingly.

### What I verified independently
Checked whether the reminder appears when a timesheet is pending, whether users can navigate directly to the Timesheet page, and whether the banner disappears after submission.

### Outcome
An in-app reminder mechanism was introduced to make pending timesheet submissions more visible and reduce the chances of users forgetting to complete them.

![Code0 session for activity](screenshots/code0-04.png)

---

## Activity 5: OpenAPI / Swagger API Documentation

### What I asked
Generate an OpenAPI/Swagger specification for all existing backend API routes and make the documentation accessible through /api/docs.

### How it helped
Code0 helped inspect the existing API routes and generate structured API documentation, including endpoints, request parameters, response formats, and relevant details. It also helped configure the documentation to be served directly through /api/docs.

### What I verified independently
Checked whether the Swagger documentation was accessible at /api/docs and whether the existing API endpoints were listed with their corresponding methods and descriptions.

### Outcome
The project now has a centralised API documentation interface, making it easier to understand, explore, and test backend endpoints without manually inspecting the route implementations.

![Code0 session for activity](screenshots/code0-05.png)
