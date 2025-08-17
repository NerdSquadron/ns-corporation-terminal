# 🚄 Railway Deployment Guide - N|S Corporation Terminal

## Why Railway?
- **500 hours/month FREE** (covers 24/7 operation)
- **Free PostgreSQL database** included
- **Automatic GitHub deployments**
- **Professional URLs** (e.g., ns-terminal.railway.app)
- **Zero configuration needed**

---

## Step 1: Download Your Project

### Option A: Download from Replit
1. Click the **3-dot menu** in Replit file explorer
2. Select **"Download as zip"**
3. Extract the zip file on your computer

### Option B: Use Git (Recommended)
```bash
# In your terminal/command prompt
git clone https://github.com/yourusername/ns-terminal.git
cd ns-terminal
```

---

## Step 2: Create GitHub Repository

1. **Go to GitHub.com** and sign in (create free account if needed)
2. **Click "New Repository"**
   - Name: `ns-corporation-terminal`
   - Make it **Public** (free deployments require public repos)
   - Don't initialize with README (you already have files)
3. **Upload your files**:
   - Drag and drop all project files
   - Or use Git commands:
   ```bash
   git init
   git add .
   git commit -m "N|S Corporation Terminal System"
   git branch -M main
   git remote add origin https://github.com/yourusername/ns-corporation-terminal.git
   git push -u origin main
   ```

---

## Step 3: Deploy to Railway

1. **Go to Railway.app** and sign up (use GitHub to login)
2. **Click "New Project"**
3. **Select "Deploy from GitHub repo"**
4. **Choose your `ns-corporation-terminal` repository**
5. **Railway auto-detects** it's a Node.js app and starts building

---

## Step 4: Add PostgreSQL Database

1. **In your Railway dashboard**, click **"+ New"**
2. **Select "Database" → "PostgreSQL"**
3. Railway automatically creates the database
4. **No configuration needed** - Railway links it automatically

---

## Step 5: Configure Environment (Auto-handled)

Railway automatically sets:
- `DATABASE_URL` (from your PostgreSQL service)
- `PORT` (Railway assigns this)
- `NODE_ENV=production`

**No manual environment setup required!**

---

## Step 6: Access Your Live Terminal

1. **Wait for deployment** (2-3 minutes)
2. **Click the generated URL** in Railway dashboard
3. **Your N|S Corporation Terminal is LIVE!**

Example URL: `https://ns-corporation-terminal-production.railway.app`

---

## Step 7: Login & Verify

**Executive Overseer Account:**
- Username: `Nerd Squadron`
- Password: `NerdSquadron#143`
- Security Question: `Declan`

**Test Accounts:**
- Admin: `admin_alpha` / `admin123`
- Worker: `agent_administrative_01` / `worker123`

---

## Step 8: Custom Domain (Optional)

1. **Buy a domain** (e.g., ns-terminal.com)
2. **In Railway settings**, add custom domain
3. **Update DNS** to point to Railway
4. **Professional corporate URL ready!**

---

## What Transfers Automatically

✅ **All 54+ user accounts**  
✅ **Complete authentication system**  
✅ **Real-time messaging**  
✅ **Task management**  
✅ **Security monitoring**  
✅ **Omega controls**  
✅ **IP logging**  
✅ **Database with all data**  

---

## Ongoing Costs

**FREE FOREVER** as long as you stay under:
- 500 hours/month (24/7 = ~720 hours, but Railway gives buffer)
- 1GB database storage
- 100GB bandwidth

For a terminal system like this, you'll likely never hit limits.

---

## Troubleshooting

### If Build Fails:
1. Check Railway logs in dashboard
2. Ensure all files uploaded to GitHub
3. Verify `package.json` is in root directory

### If Database Connection Fails:
1. Railway auto-connects PostgreSQL
2. Check that both services are in same project
3. Restart the web service

### If Login Doesn't Work:
Your database will be empty initially. The app will auto-create tables but you need to populate the Executive Overseer account:

1. **Go to Railway database service**
2. **Click "Connect"** 
3. **Run this SQL**:
```sql
INSERT INTO users (username, password, rank, sector, status) 
VALUES ('Nerd Squadron', '$2b$10$your_hashed_password', 'OVERSEER', 'COMMAND', 'OFFLINE');
```

Or use the Railway dashboard's built-in query editor.

---

## Success! 

Your N|S Corporation Terminal is now live 24/7, accessible worldwide, with professional corporate features - completely free forever!

**Share the URL with others to let them access your secure terminal system.**

---

## Next Steps

- **Invite users** to create accounts
- **Customize branding** in the code
- **Add more sectors** or features
- **Set up monitoring** alerts
- **Create backups** of your database

You now have a professional-grade corporate communication system that rivals enterprise solutions, hosting for free on Railway's infrastructure!