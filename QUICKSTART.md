# Quick Start Guide

## 🚀 Get Started in 5 Steps

### Step 1: Install Dependencies (2 minutes)

Open terminal and navigate to the project folder:

```bash
cd "c:\Users\carlo\CascadeProjects\Supreme Time keeping"
npm install
```

This will install all required packages (React, Supabase, Tailwind CSS, etc.)

### Step 2: Set Up Supabase Database (5 minutes)

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project (already created)
3. Click **SQL Editor** in the left menu
4. Open the file `supabase-schema.sql` from this project
5. Copy ALL the contents
6. Paste into Supabase SQL Editor
7. Click **Run** (or press Ctrl+Enter)

✅ You should see "Success. No rows returned" - this is correct!

### Step 3: Create Your Admin Account (2 minutes)

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Click **SQL Editor** in the left menu
3. Open the file `create-admin-user.sql` from this project
4. **IMPORTANT**: Edit the SQL to change:
   - Username (default: `admin`)
   - Password (default: `admin123` - **CHANGE THIS!**)
   - Full name (default: `Administrator`)
5. Copy the edited SQL
6. Paste into Supabase SQL Editor
7. Click **Run**

✅ You should see "Success. 1 row(s) affected"

**Default Login Credentials:**
- Username: `admin`
- Password: `admin123` (or whatever you changed it to)

**Note:** This app uses username/password authentication (not email). The Supabase Authentication user you created earlier is not used by this app.

### Step 4: Run the Application (1 minute)

In your terminal, navigate to the project folder and run:

```bash
cd "c:\Users\carlo\CascadeProjects\Supreme Time keeping"
npm run dev
```

Open your browser to: **http://localhost:5173**

### Step 5: Test Everything (5 minutes)

1. **Login** with your admin credentials
2. You should see the **Admin Dashboard**
3. Click **"Reports"** to see the reporting interface
4. Sign out and create a test employee user in Supabase
5. Log in as employee to test the employee dashboard

---

## 📋 What You Can Do Now

### As Admin:
- Monitor all employees in real-time
- View active tasks and time breakdowns
- Access reporting system
- See category totals (Production, Maintenance, Break, Education)

### As Employee:
- Start/End day tracking
- Create tasks in 4 categories
- Run up to 4 production tasks simultaneously
- Pause/Resume/Complete tasks
- View live timers

---

## 🎯 Next Steps

### Create Employee Accounts

For each employee, repeat Step 3 but set `role` to `employee` instead of `admin`.

### Test Task Features

1. **Start Day** - Click "Start Day" button
2. **Create Production Task** - Add description, start task
3. **Create Multiple Tasks** - Test concurrent production (max 4)
4. **Try Exclusive Tasks** - Maintenance/Break/Education block others
5. **End Day** - Pauses all tasks and logs end time

### Working Hours Compliance

The system tracks:
- **Late Start**: If start time is after 08:30
- **Overtime**: If end time is after 16:30 (Mon-Thu) or 15:00 (Fri)
- These appear as flags in reports

---

## 🔧 Troubleshooting

### "Cannot connect to Supabase"
- Check `.env.local` file exists
- Verify Supabase URL and Anon Key are correct
- Make sure you ran `npm install`

### "Invalid credentials" when logging in
- Verify user exists in Supabase Authentication
- Check password is correct
- Ensure user has a role set in the `users` table

### "No tables found"
- Run the SQL schema in Supabase SQL Editor
- Check all tables were created (users, tasks, time_entries, work_sessions)

### Lint errors in IDE
- These are normal before running `npm install`
- They will disappear after installation

---

## 📱 Mobile Access (Admin Only)

Admins can monitor employees from mobile devices:
- The admin dashboard is responsive
- View employee status on tablets/phones
- Real-time updates every 30 seconds

---

## 🎨 Category Colors

- **Production**: Blue (#3B82F6)
- **Maintenance**: Orange (#F97316)
- **Break**: Green (#10B981)
- **Education**: Purple (#A855F7)

---

## 📊 Task Rules

### Production Tasks
- ✅ Can run 4 simultaneously
- ✅ Can create while others are active
- ❌ Cannot create if exclusive task is running

### Exclusive Tasks (Maintenance, Break, Education)
- ❌ Cannot create if ANY task is active
- ✅ Must complete/pause all tasks first
- ✅ Education requires "Training Type" field

---

## 🚢 Ready to Deploy?

See `DEPLOYMENT.md` for complete deployment instructions to Vercel.

---

## 📞 Need Help?

- Check `README.md` for full documentation
- Review `DEPLOYMENT.md` for deployment steps
- Contact: carlosteyn@live.co.za

---

## ✅ Checklist

- [ ] Dependencies installed (`npm install`)
- [ ] Database schema created in Supabase
- [ ] Admin user created and role set
- [ ] Application running locally (`npm run dev`)
- [ ] Logged in successfully
- [ ] Created test task
- [ ] Ready for employee accounts

**You're all set! 🎉**
