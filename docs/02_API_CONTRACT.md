# NEXORA — Data model and REST API contract

The agreement between `client/` and `server/`. Both follow these shapes.

## Conventions

- Base path `/api`. JSON in and out.
- Private routes need `Authorization: Bearer <JWT>`.
- Return `id` (string) in every object, not `_id`. Never return password hashes or reset tokens.
- Date-only fields (`startDate`, `endDate`, `dueDate`) are `"YYYY-MM-DD"` strings in responses. Timestamps are ISO 8601.
- Success: `{ "data": ... }`. Paginated lists add `"meta": { "page": 1, "totalPages": 3, "total": 25 }`.
- Query parameters: `page` (default 1), `limit` (default 20, maximum 500).

### Errors

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Check the highlighted fields.", "fields": { "email": "Email is already registered." } } }
```

| Status | Code | When |
|---|---|---|
| 400 | VALIDATION_ERROR | Bad or missing input; **wrong current password** |
| 401 | UNAUTHORIZED | Missing, invalid or expired token; wrong login details |
| 403 | FORBIDDEN | Signed in but not allowed |
| 404 | NOT_FOUND | Missing record, or one in a workspace the user is not in |
| 409 | CONFLICT | Duplicate email, already a member |
| 429 | RATE_LIMITED | Too many login or reset attempts |
| 500 | SERVER_ERROR | Unexpected; no stack trace in the response |

A 401 on any request made with a token logs the user out in the UI. Use it only for authentication problems.

## Entities

| Entity | Fields | Relationships and constraints |
|---|---|---|
| User | name, email, passwordHash, avatarUrl, preferences.emailNotifications, resetTokenHash, resetTokenExpires | email unique, lowercase |
| Workspace | name, description, ownerId, inviteCode | owner → User; inviteCode unique |
| WorkspaceMember | workspaceId, userId, role (`owner`, `manager`, `member`), joinedAt | unique pair (workspaceId, userId) |
| Project | workspaceId, ownerId, name, description, color, status, startDate, endDate, archived | belongs to Workspace |
| ProjectMember | projectId, userId | unique pair; user must be a workspace member |
| Task | projectId, title, description, status, priority, dueDate, assigneeIds[], labels[], attachments[{name,url}], createdBy | assignees must be project members |
| Comment | taskId, userId, body, createdAt | belongs to Task |
| Milestone | projectId, title, dueDate, completed | belongs to Project |
| Activity | workspaceId, projectId, taskId?, actorId, action, createdAt | append only |
| Notification | userId (recipient), type, message, taskId, read, createdAt | `dedupeKey` helps avoid repeat deadline notices |

Enums: task status `todo | in_progress | review | done`; priority `low | medium | high | urgent`; project status `planning | active | on_hold | completed`; notification type `assignment | status | comment | deadline`.

Useful indexes: Task (projectId, status), Task (assigneeIds, dueDate), Notification (userId, read, createdAt), Activity (workspaceId, createdAt).

## Response objects

| Object | Shape |
|---|---|
| User | `{ id, name, email, avatarUrl, preferences: { emailNotifications } }` |
| Workspace | `{ id, name, description, inviteCode, role, permissions[] }` — `role` and `permissions` are for the requester; send `inviteCode` only with `members:manage` |
| Member | `{ id, user: User, role, joinedAt }` — `id` is the WorkspaceMember id |
| Project | `{ id, name, description, color, status, startDate, endDate, archived, owner: User, members: [User], taskCount, completedCount, progress, permissions[] }` |
| Task | `{ id, title, description, status, priority, dueDate, labels[], attachments: [{ id, name, url }], project: { id, name, color }, assignees: [User], permissions[], createdAt }` |
| Comment | `{ id, taskId, author: User, body, createdAt }` |
| Milestone | `{ id, projectId, title, dueDate, completed, project: { id, name } }` |
| Activity | `{ id, actor: User, action, projectId, taskId, createdAt }` — `action` is readable text such as `moved “Title” to Review` |
| Notification | `{ id, type, message, taskId, read, createdAt }` |

`progress` is the rounded percentage of the project's tasks that are `done` (0 when it has none).

### Permission strings

- Workspace: `workspace:manage`, `members:manage`, `project:create`, `project:edit`, `task:create`, `task:edit`, `task:delete`, `milestone:manage`
- On a Project: the subset the requester holds for that project
- On a Task: `task:edit`, `task:delete`, `task:move` as applicable

Follow the role table in 01_PROJECT_PLAN.md. The UI only reads these to show controls. **Every route must check access itself.**

## Endpoints

### Authentication and profile

| Method and path | Body | `data` returned | Access |
|---|---|---|---|
| POST /auth/register | name, email, password | `{ token, user }` (201) | Public |
| POST /auth/login | email, password | `{ token, user }` | Public |
| GET /auth/me | — | User | Signed in |
| POST /auth/logout | — | null | Signed in |
| POST /auth/forgot-password | email | null — same answer whether or not the email exists | Public |
| POST /auth/reset-password | token, password | null — token is single use and expires | Public |
| PATCH /users/me | any of name, email, avatarUrl, preferences | User | Self |
| PATCH /users/me/password | currentPassword, newPassword | null | Self |

The reset email should link to `<frontend>/reset-password?token=...`.

### Workspaces and members

| Method and path | Body / query | `data` returned | Access |
|---|---|---|---|
| GET /workspaces | — | [Workspace] the user belongs to | Signed in |
| POST /workspaces | name, description | Workspace (creator is owner) | Signed in |
| POST /workspaces/join | inviteCode | Workspace (joins as member) | Signed in |
| PATCH /workspaces/:wid | name, description | Workspace | Owner |
| DELETE /workspaces/:wid | — | null, removes dependent records | Owner |
| POST /workspaces/:wid/invite-code | — | Workspace with new code | Owner |
| GET /workspaces/:wid/members | — | [Member] | Member |
| PATCH /workspaces/:wid/members/:memberId | role (`manager` or `member`) | null | Owner |
| DELETE /workspaces/:wid/members/:memberId | — | null; also removes project membership and assignments | Owner; the owner cannot be removed |

### Projects

| Method and path | Body / query | `data` returned | Access |
|---|---|---|---|
| GET /workspaces/:wid/projects | search, status, archived (default false), page, limit | [Project] + meta | Member (own projects only for `member`) |
| POST /workspaces/:wid/projects | name, description, color, status, startDate, endDate, memberIds[] | Project | Owner, manager |
| GET /projects/:id | — | Project | Project access |
| PATCH /projects/:id | any project field, including `archived` | Project | Owner, project's manager |
| PUT /projects/:id/members | userIds[] (replaces the list) | Project | Owner, project's manager |

### Tasks, comments and links

| Method and path | Body / query | `data` returned | Access |
|---|---|---|---|
| GET /workspaces/:wid/tasks | projectId, assigneeId (`me` allowed), status, priority, search, page, limit; sort by dueDate | [Task] + meta | Member, visible projects only |
| POST /projects/:pid/tasks | title, description, status, priority, dueDate or null, labels[], assigneeIds[] | Task | task:create |
| GET /tasks/:id | — | Task | Project access |
| PATCH /tasks/:id | same fields as create | Task | task:edit |
| PATCH /tasks/:id/status | status | Task | task:move |
| DELETE /tasks/:id | — | null, removes its comments | task:delete |
| GET /tasks/:id/comments | — | [Comment], oldest first | Project access |
| POST /tasks/:id/comments | body | Comment | Project access |
| DELETE /comments/:id | — | null | Author or workspace owner |
| POST /tasks/:id/attachments | name, url (http/https only) | Task | task:move or task:edit |
| DELETE /tasks/:id/attachments/:attachmentId | — | Task | task:move or task:edit |

### Milestones, activity, dashboard, notifications

| Method and path | Body / query | `data` returned | Access |
|---|---|---|---|
| GET /workspaces/:wid/milestones | projectId | [Milestone] | Member, visible projects |
| POST /projects/:pid/milestones | title, dueDate | Milestone | milestone:manage |
| PATCH /milestones/:id | title, dueDate, completed | Milestone | milestone:manage |
| DELETE /milestones/:id | — | null | milestone:manage |
| GET /workspaces/:wid/activity | projectId, taskId, page, limit; newest first | [Activity] + meta | Member, visible projects |
| GET /workspaces/:wid/dashboard | — | see below | Member |
| GET /notifications | unread=true, page, limit | [Notification] + meta including `unread` count | Self |
| PATCH /notifications/:id | read | Notification | Recipient |
| POST /notifications/read-all | — | null | Self |

Dashboard `data` (counted over projects visible to the requester):

```json
{
  "totals": { "projects": 3, "completed": 2, "pending": 7, "overdue": 1 },
  "statusCounts": { "todo": 4, "in_progress": 2, "review": 1, "done": 2 },
  "productivity": [{ "user": { "id": "…", "name": "…" }, "completed": 1, "open": 3 }],
  "projects": ["Project"], "myTasks": ["Task"], "upcoming": ["Task"], "recentActivity": ["Activity"]
}
```

`pending` means not done. `overdue` means not done with a due date before today. `myTasks` holds the requester's open tasks; `upcoming` the next five open tasks by due date.

## Request and response examples

```http
POST /api/auth/login
{ "email": "owner@example.com", "password": "<password>" }
```
```json
200 { "data": { "token": "<jwt>", "user": { "id": "…", "name": "Asha Rao", "email": "owner@example.com", "avatarUrl": "" } } }
```

```http
PATCH /api/tasks/665f…/status
{ "status": "review" }
```
```json
403 { "error": { "code": "FORBIDDEN", "message": "You can only move tasks assigned to you." } }
```

## Validation rules (enforce on the server)

| Field | Rule |
|---|---|
| name (person, workspace) | required, up to 60 characters |
| email | valid format, unique, stored lowercase |
| password | 8–72 characters, at least one letter and one number |
| project name / description | required, 80 / up to 1000 |
| project dates | both required; end not before start |
| task title / description | required, 150 / up to 3000 |
| milestone title, dueDate | required; title up to 120 |
| comment body | required, up to 2000 |
| attachment | name up to 80; url must start with http:// or https:// |
| enums | reject unknown values |
| ids | reject malformed ids with 400 or 404, not 500 |
| updates | accept only listed fields, so a client cannot set `role` or `ownerId` |

## Side effects

| Event | Activity | Notification to |
|---|---|---|
| Task assigned | yes | new assignees |
| Status changed | yes | other assignees and project owner |
| Comment added | yes | other assignees |
| Due within 24 hours | no | assignees, once |
| Project, task or milestone created, edited, removed | yes | — |

Do not notify the person who made the change.
