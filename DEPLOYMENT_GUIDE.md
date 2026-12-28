# Angel One Vercel Deployment Guide

## Current Situation
Your Vercel project `angelone` is deployed at `https://angelone-ql1yf0w6p-lalit-patidars-projects.vercel.app` but showing Vercel's dashboard HTML instead of your app. This happened because Vercel auto-detected the framework incorrectly.

## Solution: Two Vercel Projects (Recommended)

This approach uses **one GitHub repo** but **two Vercel projects** - one for the backend API, one for the admin panel. One `git push` triggers both.

---

### Project A: Backend API (Node + MongoDB)

1. Go to [vercel.com → New Project → Import Git Repository](https://vercel.com/new)
2. GitHub: `lalitpatidar15/angelone-clone`
3. **Root Directory**: `server`
4. **Framework**: `Node`
5. **Build Command**: (leave default - uses `node index.js`)
6. **Click Create Project**

**Add Environment Variables (CRITICAL - click "Add Variable" for each):**

| Variable | Value | Type |
|---|---|---|
| `MONGODB_URI` | `mongodb+srv://lalitpatidar1524_db_user:hlMKB1S8jcZ2tL6w@cluster0.g1leamc.mongodb.net/angelone?retryWrites=true&w=majority` | **Secret** |
| `JWT_SECRET` | `angelone-demo-secret-change-me` | **Secret** |
| `VERCEL` | `1` | Variable |

7. Click **Deploy**
8. Wait for deployment to complete → note the URL (e.g., `https://project-a-url.vercel.app`)

---

### Project B: Admin Panel (React + Vite)

1. **Add New → Import Git Repository** (same repo `lalitpatidar15/angelone-clone`)
2. **Root Directory**: `admin`
3. **Framework**: `Vite` (or `Other` if Vite not listed)
4. **Build Command**: `npm run build`
5. **Output Directory**: `dist`
6. **Click Create Project**

**Add Environment Variables:**

| Variable | Value | Type |
|---|---|---|
| `VITE_API_URL` | `https://<project-a-url>.vercel.app` | Variable |
   *(replace `<project-a-url>` with your Project A URL from step 6)*

7. Click **Deploy**
8. Wait for deployment → note the URL (e.g., `https://project-b-url.vercel.app`)

---

### Step 3: Push to GitHub (One Command)

```bash
cd D:\angelone
git add -A
git commit -m "Update: MongoDB + Vercel two-project setup"
git push origin main
```

**Result:** Both projects automatically rebuild and deploy.

---

### Step 4: Test Your Deployments

**Backend API:**
```
https://<project-a-url>.vercel.app/api/health
# Expected: {"ok":true}

https://<project-a-url>.vercel.app/api/auth/login
# POST {client_id:"R123456",password:"user123"}
# Expected: JWT token
```

**Admin Panel:**
```
https://<project-b-url>.vercel.app
# Your admin login page
```

**Mobile App:**
Set `API_BASE_URL_OVERRIDE` in `mobile/src/api/config.ts` to:
```
https://<project-a-url>.vercel.app
```

---

### Why This Works

| Aspect | Project A (API) | Project B (Admin) |
|---|---|---|
| **Root Dir** | `server/` | `admin/` |
| **Framework** | Node | Vite/React |
| **Build** | `node index.js` | `npm run build` |
| **Output** | Serverless Function | Static `dist/` |
| **Env Vars** | MONGODB_URI, JWT_SECRET | VITE_API_URL |
| **Domain** | `api.angelone.com` (or vercel.app) | `admin.angelone.com` (or vercel.app) |

---

### Alternative: Single Project (If You Really Want)

If you absolutely must have one Vercel project, you can reconfigure, but it's more fragile:

1. Delete current deployment
2. Add `vercel.json` at root `D:\angelone\vercel.json`:
   ```json
   {
     "builds": {
       "api": "server/index.js",
       "admin": "admin/src/App.jsx"
     },
     "routes": {
       "/api/(.*)": "api",
       "/admin(.*)": "admin",
       "/(.*)": "index.html"
     }
   }
   ```
3. Add same env vars as above
4. Deploy: `vercel deploy --prod`

**⚠️ Not recommended** - Two projects is much more reliable and only takes 2 extra clicks.

---

### Quick Checklist

- [ ] Project A deployed (API + MongoDB)
- [ ] Project B deployed (Admin panel)
- [ ] `VITE_API_URL` in Project B points to Project A
- [ ] `API_BASE_URL_OVERRIDE` in mobile set to Project A URL
- [ ] `git push origin main` triggers both deploys
- [ ] Test: `/api/health`, admin login, mobile screens load

---

### Need Help?

If you get stuck at any step, let me know which step and what error you see, and I'll help troubleshoot. The two-project approach is the most reliable for your full-stack setup.
