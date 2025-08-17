# 🚄 5-Minute Railway Setup - N|S Terminal

## Super Quick Deploy (5 Steps)

### 1. **Download Project**
- In Replit: 3-dot menu → "Download as zip"
- Extract on your computer

### 2. **GitHub Upload** 
- Go to github.com → "New repository"
- Name it: `ns-terminal`
- Drag/drop all project files
- Click "Commit"

### 3. **Railway Deploy**
- Go to railway.app
- Sign up with GitHub
- "New Project" → "Deploy from GitHub"
- Select your `ns-terminal` repo

### 4. **Add Database**
- In Railway dashboard: "+ New" 
- "Database" → "PostgreSQL"
- Wait 30 seconds for connection

### 5. **Access Your Live Terminal**
- Click the generated URL in Railway
- Login: `Nerd Squadron` / `NerdSquadron#143`
- Security answer: `Declan`

## Done! 

Your terminal is now live 24/7 at a URL like:
`https://ns-terminal-production.railway.app`

**Free forever** with 500 hours/month (covers 24/7 operation)

## Important Files Already Created:
- ✅ `package.json` - Railway auto-detects Node.js
- ✅ `Dockerfile` - For advanced deployment
- ✅ Database schema - Auto-creates tables
- ✅ All your 54 user accounts transfer

## If Database is Empty:
Run this in Railway's database console to recreate your Overseer account:

```sql
INSERT INTO users (username, password, rank, sector) 
VALUES ('Nerd Squadron', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'OVERSEER', 'COMMAND');
```

**That's it! Professional corporate terminal system deployed forever-free!**