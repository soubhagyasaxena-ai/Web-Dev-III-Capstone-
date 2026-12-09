# NEXORA — Handbook analysis and project plan

Handbook domain: **Project 5 — Project Management & Team Collaboration** (10 marks).

## Marking scheme and where each mark comes from

| Criterion | Marks | Frontend | Backend |
|---|---|---|---|
| Authentication, workspace, role permissions | 1.5 | Register, login, logout, reset pages, protected routes, workspace create/join, role views | bcrypt, JWT, authorization on every route |
| Project, member and task CRUD | 2.5 | All forms, lists, detail pages, confirmations | Models, routes, validation, persistence |
| Kanban, assignment, collaboration | 2.5 | Drag-and-drop, multi-assignee, comments, links, activity | Status updates, comments, activity records |
| Dashboard, milestones, notifications, database/API | 2 | Charts, calendar, timeline, notification centre | Aggregations, notification creation, schema |
| UI/UX, responsiveness, demo | 1.5 | Responsive design | Seed data and demo accounts |

The handbook states that a frontend with sample data does not satisfy the requirements, and that a good interface cannot make up for a missing backend.

## Handbook requirements beyond your original brief

- Task **list view** with filters by assignee, priority and status (built)
- Public landing page, not-found page, reset-password page (built)
- Pagination or filtering (built)
- Create **or join** a workspace (built)
- Seed/demo data and **demo credentials for each role** (seed script included)
- **Meaningful Git commits** (yours — commit in stages)
- Explain the code, database design, authentication and **at least three API routes** in the viva
- Cite libraries and external assets; never commit `.env`
- `@mentions` are optional and **not built**

## Roles

| Capability | Owner / Admin | Project Manager | Team Member |
|---|---|---|---|
| Workspace settings, delete workspace | Yes | No | No |
| Invite, change roles, remove members | Yes | No | No |
| Create project | Yes | Yes | No |
| Edit / archive project, set members | All | Projects they own or belong to | No |
| Create / edit / delete tasks | All | In their projects | No |
| Move task, add links | All | In their projects | Tasks assigned to them |
| Comment | All | In their projects | In their projects |
| Manage milestones | All | In their projects | No |

## Architecture

```
React (Vercel)  --HTTPS JSON + Bearer token-->  Express API (Render)  -->  MongoDB Atlas
```

```
client/src
  components/   reusable UI, charts, task and milestone widgets
  pages/        one file per screen
  layouts/      app shell and sign-in shell
  context/      auth, workspace, toast, confirm
  hooks/        useApi, useForm
  services/     axios client, endpoint functions, preview stub
  routes/       route guards
  utils/        constants, dates, validation
server/src      config, controllers, middleware, models, routes, utils
```

State uses the Context API. Server data is fetched per page, so there is no second copy to keep in sync.

## Milestones

| # | Milestone | Status |
|---|---|---|
| 1 | Handbook analysis | Done |
| 2 | Architecture | Done |
| 3–4 | UI design and frontend | Done; tested with a stand-in router (see 04_TESTING.md) |
| 5 | Entities and API contract | Done |
| 6 | Backend code and integration guide | Written; verify on your database |
| 7 | Testing checklists | Done |
| 8 | Report, README, post, script | Drafted; placeholders to fill |
| 9 | Deployment guide | Written; **nothing is deployed** |
