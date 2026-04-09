# Deploying IEPF Tracker to Railway

This guide will get your IEPF Tracker live on the internet in about 15 minutes.

## Prerequisites

1. A **GitHub account** (free) — https://github.com
2. A **Railway account** (free trial, then $5/month) — https://railway.app
3. **Git** installed on your PC — https://git-scm.com/downloads

---

## Step 1 — Create a GitHub Repository

1. Go to https://github.com/new
2. Repository name: `iepf-tracker`
3. Keep it **Private**
4. Click **Create repository**
5. Don't add any files yet — leave it empty

---

## Step 2 — Push Your Code to GitHub

Open Command Prompt in your `iepf-tracker-v6` folder and run these commands one by one:

```bash
git init
git add .
git commit -m "IEPF Tracker v1.0"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/iepf-tracker.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

If Git asks for credentials, use your GitHub username and a **Personal Access Token** 
(not your password). Generate one at: https://github.com/settings/tokens

---

## Step 3 — Deploy on Railway

1. Go to https://railway.app and sign in with GitHub
2. Click **"New Project"**
3. Select **"Deploy from GitHub Repo"**
4. Find and select your `iepf-tracker` repo
5. Click **"Deploy Now"** — it will start building (it will fail initially, that's OK)

---

## Step 4 — Add PostgreSQL Database

1. In your Railway project dashboard, click **"+ New"** (top right)
2. Select **"Database"** → **"Add PostgreSQL"**
3. Railway creates a PostgreSQL instance automatically
4. Click on the PostgreSQL service → go to **"Variables"** tab
5. Copy the `DATABASE_URL` value

---

## Step 5 — Set Environment Variables

1. Click on your **iepf-tracker** service (not the PostgreSQL one)
2. Go to **"Variables"** tab
3. Click **"+ New Variable"** and add these:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (click the reference button, select Postgres) |
| `JWT_SECRET` | Any long random string, e.g. `mySecureJwtSecret2026xYz!@#` |
| `NEXT_PUBLIC_APP_NAME` | `IEPF Tracker` |

**Important:** For `DATABASE_URL`, use Railway's variable reference `${{Postgres.DATABASE_URL}}` 
so it auto-connects to your PostgreSQL service.

---

## Step 6 — Redeploy

After setting variables, Railway will automatically redeploy. Wait for it to finish.

The build script (`prisma generate && prisma db push && next build`) will:
- Generate the Prisma client
- Create all database tables automatically
- Build the Next.js app

---

## Step 7 — Generate a Public URL

1. Click on your **iepf-tracker** service
2. Go to **"Settings"** tab
3. Scroll to **"Networking"** section
4. Click **"Generate Domain"**
5. You'll get a URL like: `iepf-tracker-production.up.railway.app`

---

## Step 8 — Seed the Database (First Time Only)

You need to run the seed script once to create the default users and master data.

**Option A — Railway CLI (Recommended)**

1. Install Railway CLI: https://docs.railway.com/guides/cli
2. Run:
```bash
npm install -g @railway/cli
railway login
railway link
railway run npm run db:seed
```

**Option B — Manual via Railway Shell**

1. In your Railway service, go to **"Settings"**
2. Look for **"Execute Command"** or use the Railway CLI
3. Run: `npm run db:seed`

**Option C — If Railway doesn't offer shell access easily**

You can temporarily add the seed to your build script. In `package.json`, change:
```json
"build": "prisma generate && prisma db push && tsx prisma/seed.ts && next build",
```
Deploy once, then change it back to:
```json
"build": "prisma generate && prisma db push && next build",
```
And redeploy.

---

## Step 9 — Access Your App!

Open your Railway URL in any browser from anywhere in the world:

```
https://iepf-tracker-production.up.railway.app
```

Login: `admin@company.com` / `Admin@123`

Share this URL with your team — they can access it from any device, any city.

---

## Custom Domain (Optional)

If you want a custom domain like `tracker.yourcompany.com`:

1. Go to your service **Settings** → **Networking**
2. Click **"Custom Domain"**
3. Enter your domain name
4. Add the CNAME record shown in Railway to your domain's DNS settings
5. Railway handles SSL automatically

---

## Costs

Railway pricing:
- **Trial**: $5 free credit (enough for a few weeks)
- **Hobby Plan**: $5/month — includes enough resources for small internal apps
- **PostgreSQL**: Included in the plan, billed by usage (~$1-3/month for small apps)

Total estimated cost: **~$5-8/month** for your IEPF Tracker running 24/7.

---

## Troubleshooting

**Build fails?** 
- Check the deploy logs in Railway
- Make sure DATABASE_URL is set correctly

**Can't login?**
- Make sure you ran the seed script (Step 8)

**Changes not reflecting?**
- Push to GitHub: `git add . && git commit -m "update" && git push`
- Railway auto-deploys on every push

**Need to reset the database?**
- Railway CLI: `railway run npm run db:reset`
