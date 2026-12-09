# NEXORA

Project management and team collaboration platform — a college capstone project.

> **Status:** frontend and backend written. Run `npm run smoke` against your own database to verify before relying on it. Not yet deployed.

## Features
Workspaces and roles · projects with members, dates, status and archive · tasks with multiple assignees, priority, labels and due dates · drag-and-drop Kanban and filterable list · comments, links and activity feed · dashboard charts · milestones, calendar and timeline · notifications · profile and workspace settings.

## Technology
React, React Router, Context API, Axios, Tailwind CSS, Vite, react-icons · Node.js, Express, MongoDB, Mongoose, JWT, bcrypt (backend) · Vercel, Render, MongoDB Atlas.

## Run the backend
Create a MongoDB Atlas database, then:

```bash
cd server
npm install
cp .env.example .env   # fill in MONGODB_URI and JWT_SECRET
npm run seed
npm run dev
```
Full steps: [docs/03_BACKEND_GUIDE.md](docs/03_BACKEND_GUIDE.md).

## Run the frontend
Needs Node.js 20.19+ or 22.12+.

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173.

**UI preview without a backend:** set `VITE_USE_MOCK=true` in `.env` and restart. A yellow banner marks sample data; nothing is saved.

## Environment variables
| Where | Names |
|---|---|
| client | `VITE_API_URL`, `VITE_USE_MOCK` |
| server | `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` |

## Demo accounts
Created by `npm run seed`. Demo use only.

| Role | Email | Password |
|---|---|---|
| Owner | owner@example.com | Demo@1234 |
| Project Manager | manager@example.com | Demo@1234 |
| Team Member | member@example.com | Demo@1234 |

## Links
Live site: _not deployed_ · API: _not deployed_

## API and database
See [docs/02_API_CONTRACT.md](docs/02_API_CONTRACT.md).

## Screenshots
_Add screenshots of the finished, connected application here._

## Documentation
[Plan](docs/01_PROJECT_PLAN.md) · [API](docs/02_API_CONTRACT.md) · [Backend guide](docs/03_BACKEND_GUIDE.md) · [Testing](docs/04_TESTING.md) · [Deployment](docs/05_DEPLOYMENT.md) · [Demo script](docs/06_DEMO_SCRIPT.md)

## Attribution
Open-source libraries listed above; icons from Lucide via react-icons; Instrument Sans from Google Fonts. Frontend, backend and documentation were prepared with AI assistance (Claude).
