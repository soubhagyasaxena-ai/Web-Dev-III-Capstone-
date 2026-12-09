# Deployment guide

Nothing has been deployed yet. Hosting dashboards change, so follow each provider's current labels.

## 1. Before you start
- Backend works locally with the frontend and `npm run smoke` passes
- Code is on GitHub; `.env` files are not in it (`git status` before every commit)
- Commit `client/package-lock.json` (created by `npm install`)

## 2. MongoDB Atlas
1. Create a free cluster.
2. Create a database user with a strong password and access to your database only.
3. Under network access, allow your computer. Render's free service has no fixed IP, so you will likely need `0.0.0.0/0`; the strong password then matters even more.
4. Copy the connection string, add the database name, and keep it only in environment variables.

## 3. Backend on Render
1. New Web Service from your repository, root directory `server`.
2. Build command `npm install`, start command `npm start`.
3. Add `MONGODB_URI`, `JWT_SECRET` (long and random), `JWT_EXPIRES_IN`, `CLIENT_URL`. Add `NODE_ENV=production` and `APP_TIMEZONE=Asia/Kolkata`. Render supplies `PORT`.
4. Deploy and open `/api/health`. Run `npm run seed` once from your computer with the production `MONGODB_URI` if you want the demo accounts there.

## 4. Frontend on Vercel
1. Import the repository, root directory `client`, framework Vite.
2. Add `VITE_API_URL=https://<your-service>.onrender.com/api` and `VITE_USE_MOCK=false`.
3. Deploy. `vercel.json` already makes page refreshes work on any route.
4. Variables beginning `VITE_` are public. Never put secrets in them. Redeploy after changing them.

## 5. CORS
Set `CLIENT_URL` on Render to your exact Vercel address, with `https` and no trailing slash. Allow only that origin (plus localhost in development), the `Authorization` and `Content-Type` headers, and GET, POST, PUT, PATCH, DELETE and OPTIONS.

## 6. Production checks
- [ ] No yellow preview banner
- [ ] Register, log in, create workspace, project and task
- [ ] Reload and confirm the data is still there
- [ ] Refresh on `/app/projects` does not give a 404
- [ ] Each demo account sees the right screens
- [ ] Restricted calls are rejected in Postman
- [ ] Test from a phone on mobile data

Free Render services sleep when idle, so the first request can take around a minute. Open the site a few minutes before your demonstration.
