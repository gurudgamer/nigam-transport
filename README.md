# Nigam Transport – Fleet Manager

Static front-end (`index.html`) + one serverless function (`api/db.js`) + Upstash Redis.

## Deploy
1. Upload this folder to a new GitHub repository (the files must be at the repo root).
2. On vercel.com: Add New > Project > import the repository > Deploy.
3. In the Vercel project: Storage > Marketplace > Upstash Redis > Create, and connect it to this project.
4. Settings > Environment Variables: add `ADMIN_PASSWORD` (your own strong password) for Production.
5. Deployments > Redeploy (so the new variables apply).

## Use
- Open the site, log in as Admin with `ADMIN_PASSWORD`, add trucks and drivers (name + PIN), then create orders.
- Drivers choose their name, enter the PIN, and see only their own orders.
