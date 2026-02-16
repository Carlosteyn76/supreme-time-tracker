# Supreme Time Tracker

A desktop-first employee time tracking web application built with React, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Multi-user Authentication**: Employee and Admin roles
- **Real-time Task Tracking**: Track tasks across 4 categories (Production, Maintenance, Break, Education)
- **Concurrent Task Management**: Up to 4 production tasks simultaneously
- **Working Hours Compliance**: Track late starts and overtime
- **Daily & Monthly Reporting**: Comprehensive reports with Excel/PDF export
- **Admin Monitoring**: Real-time employee task monitoring

## Tech Stack

- **Frontend**: React 18 with TypeScript
- **Styling**: Tailwind CSS
- **Database & Auth**: Supabase
- **State Management**: Zustand
- **Date/Time**: date-fns
- **Icons**: Lucide React
- **Build Tool**: Vite
- **Deployment**: Vercel

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

The `.env.local` file is already configured with your Supabase credentials:

```
VITE_SUPABASE_URL=https://zcajdxzhdpfygwigxvki.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. Set Up Database

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Navigate to SQL Editor
3. Copy and paste the contents of `supabase-schema.sql`
4. Run the SQL to create all tables and Row Level Security policies

### 4. Create Admin User

1. In Supabase Dashboard → Authentication → Users
2. Click "Add User" and create an admin account
3. Go to Table Editor → `users` table
4. Find your user record and update `role` to `'admin'`

### 5. Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## User Roles

### Employee Role
- Login with username/password
- Start/End day tracking
- Create and manage tasks
- View only their own data
- Track time across 4 categories

### Admin Role
- Login with username/password
- Monitor all employees in real-time
- View employee task details
- Generate daily and monthly reports
- Export reports to Excel/PDF

## Task Categories

1. **Production** (Blue)
   - Maximum 4 concurrent tasks
   - Can run simultaneously

2. **Maintenance** (Orange)
   - Exclusive task (blocks all others)
   - Must complete other tasks first

3. **Break** (Green)
   - Exclusive task (blocks all others)
   - Must complete other tasks first

4. **Education** (Purple)
   - Exclusive task (blocks all others)
   - Requires training type field
   - Must complete other tasks first

## Working Hours

- **Standard Start**: 08:30
- **Standard End**:
  - Monday-Thursday: 16:30
  - Friday: 15:00

Reports flag late starts and overtime for compliance tracking.

## Deployment to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit - Supreme Time Tracker"
git branch -M main
git remote add origin https://github.com/csteyn76/supreme-time-tracker.git
git push -u origin main
```

### 2. Deploy to Vercel

1. Log into [Vercel](https://vercel.com) with carlosteyn@live.co.za
2. Click "Add New" → "Project"
3. Import your GitHub repository
4. Configure:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Click "Deploy"

Your app will be live at `https://your-project.vercel.app`

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Login.tsx
│   ├── ProtectedRoute.tsx
│   ├── TaskCard.tsx
│   └── CreateTaskModal.tsx
├── pages/              # Page components
│   ├── EmployeeDashboard.tsx
│   ├── AdminDashboard.tsx
│   └── Reports.tsx
├── store/              # State management
│   └── authStore.ts
├── lib/                # External services
│   └── supabase.ts
├── types/              # TypeScript types
│   └── index.ts
├── utils/              # Utility functions
│   └── timeUtils.ts
├── App.tsx             # Main app component
├── main.tsx            # Entry point
└── index.css           # Global styles
```

## Database Schema

- **users**: User accounts (employees and admins)
- **tasks**: Task records with category and status
- **time_entries**: Time tracking entries for each task
- **work_sessions**: Daily work session start/end times

## Security

- Row Level Security (RLS) enabled on all tables
- Employees can only access their own data
- Admins can access all employee data
- Secure password storage (handled by Supabase)

## Future Enhancements

- Company branding customization
- Break duration warnings
- Comparison reporting vs. standard times
- Additional sub-categories
- CRM integration hooks
- Custom domain setup

## Support

For issues or questions, contact: carlosteyn@live.co.za

## License

Internal use only - No license required
