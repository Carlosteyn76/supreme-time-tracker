# Deployment Guide

## Prerequisites

- Supabase project created ✅
- GitHub account (csteyn76@gmail.com)
- Vercel account (carlosteyn@live.co.za)

## Step 1: Complete Supabase Setup

### Run Database Schema

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **SQL Editor**
4. Copy the entire contents of `supabase-schema.sql`
5. Paste into SQL Editor
6. Click **Run** to execute

This will create:
- All database tables
- Row Level Security policies
- Indexes for performance

### Create First Admin User

1. In Supabase Dashboard → **Authentication** → **Users**
2. Click **"Add User"**
3. Enter email and password for admin account
4. After user is created, go to **Table Editor** → **users** table
5. Find your user record
6. Update the `role` column to `'admin'`
7. Save changes

### Create Test Employee (Optional)

1. Repeat the above process
2. Set `role` to `'employee'`
3. Use for testing employee dashboard

## Step 2: Local Testing

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

### Test the Application

1. Open `http://localhost:5173`
2. Log in with admin credentials
3. Test creating tasks, starting/ending day
4. Verify all features work correctly

## Step 3: Push to GitHub

### Initialize Git Repository

```bash
git init
git add .
git commit -m "Initial commit - Supreme Time Tracker"
```

### Create GitHub Repository

1. Go to [GitHub](https://github.com)
2. Log in with csteyn76@gmail.com
3. Click **"New repository"**
4. Name: `supreme-time-tracker`
5. Make it **Private** (recommended for internal use)
6. Do NOT initialize with README (we already have one)
7. Click **"Create repository"**

### Push Code to GitHub

```bash
git branch -M main
git remote add origin https://github.com/csteyn76/supreme-time-tracker.git
git push -u origin main
```

## Step 4: Deploy to Vercel

### Connect Vercel to GitHub

1. Go to [Vercel](https://vercel.com)
2. Log in with carlosteyn@live.co.za
3. Click **"Add New"** → **"Project"**
4. Click **"Import Git Repository"**
5. Select your GitHub account
6. Find and select `supreme-time-tracker`

### Configure Project Settings

1. **Framework Preset**: Vite
2. **Root Directory**: `./` (leave as default)
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`

### Add Environment Variables

Click **"Environment Variables"** and add:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://zcajdxzhdpfygwigxvki.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjYWpkeHpoZHBmeWd3aWd4dmtpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4MTg3MjQsImV4cCI6MjA4NjM5NDcyNH0.4pg0ql_1x7wETviIQjUvPTs65rNgEc7bTMmtBvC28dI` |

### Deploy

1. Click **"Deploy"**
2. Wait for build to complete (usually 1-2 minutes)
3. Once complete, you'll get a URL like: `https://supreme-time-tracker.vercel.app`

## Step 5: Post-Deployment

### Test Production Build

1. Visit your Vercel URL
2. Test login with admin account
3. Test employee dashboard features
4. Verify real-time updates work
5. Test on mobile devices (for admin monitoring)

### Custom Domain (Optional)

1. In Vercel Dashboard → Your Project → **Settings** → **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions
4. Wait for DNS propagation (can take up to 48 hours)

### Share with Team

1. Bookmark the Vercel URL
2. Share with employees
3. Provide login credentials
4. Train users on the system

## Automatic Deployments

Every time you push to the `main` branch on GitHub:
- Vercel will automatically build and deploy
- You'll receive email notifications
- Previous deployments are kept for rollback

## Monitoring

### Check Deployment Status

1. Go to Vercel Dashboard
2. Select your project
3. View **Deployments** tab
4. Check build logs if issues occur

### Monitor Supabase Usage

1. Go to Supabase Dashboard
2. Check **Database** → **Usage**
3. Monitor API requests
4. Free tier supports up to 5 users easily

## Troubleshooting

### Build Fails

- Check Vercel build logs
- Ensure all environment variables are set
- Verify `package.json` dependencies

### Database Connection Issues

- Verify Supabase URL and Anon Key
- Check RLS policies are enabled
- Ensure tables are created

### Authentication Problems

- Verify admin user exists in `users` table
- Check `role` is set correctly
- Ensure RLS policies allow access

## Rollback

If a deployment has issues:

1. Go to Vercel Dashboard → **Deployments**
2. Find a working previous deployment
3. Click **"..."** → **"Promote to Production"**

## Backup

### Database Backup

1. Supabase Dashboard → **Database** → **Backups**
2. Free tier includes daily backups
3. Can restore from any backup point

### Code Backup

- Code is backed up on GitHub
- Vercel keeps deployment history
- Download source from GitHub anytime

## Support Contacts

- **Supabase**: https://supabase.com/support
- **Vercel**: https://vercel.com/support
- **GitHub**: https://support.github.com

## Security Checklist

- ✅ Environment variables stored securely in Vercel
- ✅ `.env.local` added to `.gitignore`
- ✅ Row Level Security enabled on all tables
- ✅ HTTPS enforced by Vercel
- ✅ Supabase Anon Key is safe to expose (RLS protects data)

## Next Steps

1. Create employee accounts in Supabase
2. Train team on using the system
3. Monitor usage for first week
4. Gather feedback for improvements
5. Plan Phase 2 features (reporting enhancements)
