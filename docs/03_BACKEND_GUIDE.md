# Backend: how to run it and how to explain it

## Run it on your computer (Windows PowerShell)

### 1. Create the database (MongoDB Atlas, free)
1. Sign up and create a free cluster.
2. **Database Access:** add a user with a password (letters and numbers avoid encoding problems).
3. **Network Access:** add your current IP address.
4. **Connect → Drivers:** copy the connection string. Put your password in it, and add `nexora` before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/nexora?retryWrites=true&w=majority`

Never commit or share this string.

### 2. Start the server (a new terminal, in the `nexora` folder)
```powershell
cd server
npm install
copy .env.example .env
```
Open `server\.env`, paste the connection string after `MONGODB_URI=`, and put any long random text after `JWT_SECRET=`. Save.
```powershell
npm run seed
npm run dev
```
You should see `Connected to MongoDB` and `NEXORA API running on http://localhost:5000`.

### 3. Check it (a second terminal, in `server`)
```powershell
npm run smoke
```
This runs 56 checks on your real database. All should pass. It leaves four test users ending in `@smoke.test`; delete them in Atlas if you like.

### 4. Point the frontend at it (in `client`)
```powershell
Set-Content .env "VITE_USE_MOCK=false"
npm run dev
```
The yellow banner should be gone. Log in as `owner@example.com`, `manager@example.com` or `member@example.com` with password `Demo@1234`.

## Common problems
| Message | Fix |
|---|---|
| `bad auth` | Wrong database username or password in `MONGODB_URI` |
| `Could not connect to any servers` | Add your IP in Atlas Network Access |
| `querySrv ECONNREFUSED` | Your network's DNS is blocking it; try another network or a mobile hotspot |
| "Cannot reach the server" in the app | The server terminal is not running |

Password reset has no email service: the reset link is printed in the server terminal.

## How the code is organised (`server/src`)
| File | What it does |
|---|---|
| `server.js`, `app.js` | Start-up, security headers, CORS, JSON parsing |
| `routes/index.js` | Every endpoint in one list |
| `middleware/auth.js` | Reads the token: **who are you?** |
| `middleware/access.js` | Role and project checks: **are you allowed?** |
| `middleware/error.js` | One error format |
| `models/index.js` | The ten collections |
| `controllers/` | What each endpoint does |
| `utils/` | Validation, response shapes, activity, notifications, cascading delete |

## Three routes to learn for the viva

**`POST /api/auth/login`** (`controllers/auth.js`)
1. The rate limiter blocks repeated guessing.
2. The email and password are checked to be text.
3. The user is found by email; `bcrypt.compare` checks the password against the stored hash.
4. A signed token holding the user id is returned. The password hash is never sent.

**`PATCH /api/tasks/:id/status`** (`controllers/tasks.js`)
1. `requireAuth` verifies the token.
2. `taskAccess` finds the task, its project and your role.
3. A team member may move only tasks assigned to them, otherwise 403.
4. The status is saved, activity recorded and others notified.

**`GET /api/workspaces/:wid/dashboard`** (`controllers/planning.js`)
1. Confirms you belong to the workspace.
2. Takes only the projects you may see.
3. Loads their tasks and counts totals, statuses, overdue work and each person's load.

## Questions to practise
- Why hash passwords instead of encrypting them? What does the number 12 in `SALT_ROUNDS` change?
- What is inside a JWT? Why can anyone read it but not change it?
- Why does an outsider get 404 and not 403?
- Why are comments a separate collection but attachments embedded in the task?
- What would `{"email": {"$ne": null}}` do without the type checks?

The library used is `bcryptjs`, a JavaScript implementation of the bcrypt algorithm.

## Limits to know
- Logging out or changing a password does not cancel tokens already issued; they expire after `JWT_EXPIRES_IN`.
- The dashboard counts in application code, which suits small teams; large data would need database aggregation.
- Multi-step writes do not use database transactions.
