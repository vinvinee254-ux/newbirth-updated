# 🎓 Newbirth Institute — School Management System

## What's New in This Update

### ✅ Changes Made
1. **Lovable branding removed** — all Lovable meta tags, tagger package, and vite config references removed
2. **Password simplified** — students only need lowercase letters + numbers (no uppercase/special chars required)
3. **Remember Me** — added checkbox on login page
4. **Currency → KSh** — all fees now display in Kenyan Shillings (KSh) throughout
5. **Teacher system** — full teacher management in admin + teacher dashboard at `/teacher`
6. **Smart routing** — admins go to `/admin`, teachers to `/teacher`, students to `/dashboard`
7. **Admin Settings** — change admin email/password, contact info, social media links
8. **Teacher Dashboard** — teachers can manage grades, timetables, messages, files, events, posts

---

## 🚀 Getting Started in VS Code

```bash
# 1. Open the project folder in VS Code
cd newbirth-gateway254-main

# 2. Install dependencies (removes lovable-tagger automatically)
npm install

# 3. Start development server
npm run dev
```

Open: http://localhost:8080

---

## 🗄️ Supabase Setup (Required)

### Run the Teacher Migration
1. Go to your Supabase project → **SQL Editor**
2. Open `supabase/migrations/20240601_teacher_system.sql`
3. Copy and run it in the SQL Editor

### Enable Email Auth
- Supabase Dashboard → Authentication → Providers → Email ✅
- Enable "Confirm email" for email verification

### Admin User Setup
1. Create a user via Supabase Auth (or let them sign up)
2. Go to SQL Editor and run:
```sql
INSERT INTO user_roles (user_id, role)
VALUES ('YOUR-USER-UUID-HERE', 'admin');
```

---

## 👤 User Roles & Access

| Role | Login | Dashboard |
|------|-------|-----------|
| **Admin** | `/auth` | `/admin` — full control |
| **Teacher** | `/auth` | `/teacher` — grades, timetables, messages |
| **Student** | `/auth` | `/dashboard` — view only |

### Creating Teacher Accounts
- Admin only: go to **Admin → Teachers → Add Teacher**
- Teachers CANNOT self-register
- Teacher credentials are set by admin

---

## 💰 Currency
All fees display in **KSh (Kenyan Shillings)** throughout the system.

---

## 📁 Key Files Changed
```
src/
├── App.tsx              ← Added /teacher route, smart redirects
├── hooks/useAuth.tsx    ← Added 'teacher' role support
├── pages/
│   ├── Auth.tsx         ← Remember Me, simplified password
│   ├── Dashboard.tsx    ← Redirects teachers/admins away
│   ├── TeacherDashboard.tsx  ← NEW: Teacher portal
│   └── admin/
│       ├── Teachers.tsx ← NEW: Teacher management
│       └── Settings.tsx ← Email/password/contact/social
├── components/
│   ├── ProtectedRoute.tsx ← Added teacherOrAdmin prop
│   └── admin/AdminSidebar.tsx ← Added Teachers link
index.html               ← Lovable branding removed
vite.config.ts           ← lovable-tagger removed
supabase/migrations/     ← Teacher RLS policies SQL
```

---

## 🔒 Security Notes
- All routes are protected by role checks in both frontend and Supabase RLS
- Teachers cannot access admin settings, student passwords, or admin controls
- Students can only see their own grades, fees, timetable, documents
- Students cannot message other students (only teachers/admin)

