# Testing record and checklists

## Backend tests

56 API checks (`server/scripts/smoke.js`) and 11 frontend-to-server browser checks passed **using temporary stand-ins for Express, Mongoose, bcryptjs, jsonwebtoken and the security middleware**, because packages could not be installed. No real MongoDB was used, and rate limiting and security headers were not exercised. **Run `npm run smoke` on your database and record the result.**

## Frontend preview tests

40 automated browser checks passed in Chromium on two consecutive runs, using the in-browser preview data.

**Limits of that testing:**
- Package installs were unavailable, so React Router was replaced by a small test-only stand-in, and Vite was not used (esbuild bundled the app). **Run `npm install && npm run build` and repeat the checklist below.**
- These frontend checks used sample data, so they do not prove persistence or security.
- Not tested: Firefox, Safari, real touch devices, screen readers.

Covered: landing page, redirects, form validation, register/forgot/reset screens, project create/edit/archive, task create/edit/delete with two assignees, comments, links, drag-and-drop, move menu, filters, list pagination, milestones, calendar and timeline, team management, notifications, profile, settings, 404, three role views, overflow at phone and tablet widths, server-unreachable and expired-token states.

Three defects were found and fixed: a late refresh could overwrite newly selected filters or tabs; success messages blocked buttons beneath them; the task list could jump back to page 1.

## Known limitations

- Cards cannot be reordered within a column
- Dragging does not work on most touch screens; each card has a move menu instead
- Attachments are links only; there is no file upload
- `@mentions` (optional) are not built
- Notifications refresh on navigation and every 60 seconds, not in real time
- The board shows up to 100 tasks and the calendar up to 500
- No email service: the notification preference is only stored, and reset links are printed in the server terminal (development only)
- Issued tokens stay valid until they expire
- Dedicated "delete project" is not offered; projects are archived

## Integration test cases (run after your backend is ready)

Run these by hand and fill in the last two columns.

| ID | Test | Expected | Actual | Pass? |
|---|---|---|---|---|
| T01 | Register with a new email | Account created, workspace setup shown | | |
| T02 | Register the same email again | 409, message under email | | |
| T03 | Login with wrong password | Clear error, stays on login | | |
| T04 | Open /app when logged out | Redirected to login | | |
| T05 | Join with a valid and an invalid code | Joins; clear error | | |
| T06 | Owner changes a member's role | New role after reload | | |
| T07 | Create a project, reload | Project still there | | |
| T08 | End date before start date, sent via Postman | 400 | | |
| T09 | Create a task with two assignees, reload | Both shown; both notified | | |
| T10 | Drag task to Review, reload | Stays in Review | | |
| T11 | Member moves an unassigned task via Postman | 403 | | |
| T12 | Member creates a project via Postman | 403 | | |
| T13 | User from another workspace requests a task id | 404 | | |
| T14 | Add a comment | Author and time shown; assignees notified | | |
| T15 | Delete a task | Confirmation, then gone with its comments | | |
| T16 | Mark notifications read, reload | Stays read | | |
| T17 | Dashboard totals compared with the database | Match | | |
| T18 | Use an expired token | Sent to login | | |
| T19 | Change password, then log in with the old one | Rejected | | |
| T20 | Stop the API and use the app | Error with retry, no blank screen | | |
| T21 | Reset password with a used or expired token | 400 | | |

## Manual UI checklist

- [ ] Every sidebar link opens its page for each role
- [ ] Every form shows errors for empty and invalid input
- [ ] Every delete, remove, archive and logout asks first
- [ ] Phone (390 px), tablet (820 px) and desktop layouts
- [ ] Keyboard only: tab through forms, move a card with its menu, close dialogs with Escape
- [ ] No red errors in the browser console during the main workflow
- [ ] The yellow preview banner is **absent** (it means sample data is on)
