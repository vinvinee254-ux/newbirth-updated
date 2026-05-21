# Newbirth Institute — Production Management System

Most of what you listed is **already built** in the current project: Supabase auth, email verification, password reset (`/reset-password`), strong passwords + HIBP, admin RBAC via `user_roles` + `has_role()`, RLS on every table, protected routes, students/applications/courses/posts/notifications/files admin pages, student dashboard, contact form, etc.

This plan adds the **missing modules** and polishes the rest. Rate limiting is handled by Supabase Auth itself (built-in throttling per IP/user) — no app code needed.

## 1. New database tables (one migration)

- `calendar_events` — title, description, event_date, end_date, type (academic/holiday/exam/deadline/event), course_id (nullable), location
- `grades` — student_id, school_year, term, subject_code, subject_title, grade, units, course_id
- `fee_structures` — course_id, term, school_year, amount, currency, description, document_path (nullable)
- `timetables` + `timetable_slots` — per course schedule (day, start, end, subject, room, instructor)
- `messages` — sender_id, recipient_id, body, attachment_path, read, created_at (student↔admin only, enforced by RLS)
- `contact_inquiries` — name, email, phone, subject, message, status, replied_at
- `site_settings` (key/value jsonb) — editable homepage/contact/branding content
- `events` (institute events shown on homepage) — title, description, date, image, featured

All tables get RLS:
- Admins: full access (`has_role(auth.uid(),'admin')`)
- Students: read own data only; for calendar/fees/timetable read where enrolled or public
- Messages: only sender or recipient can read; students can only message admins (enforced by trigger checking recipient has admin role)
- `contact_inquiries`: public insert, admin-only read

## 2. New admin pages (under `/admin/...`)

- `/admin/calendar` — CRUD events, month/list view
- `/admin/grades` — table per student/term, bulk entry, PDF export
- `/admin/fees` — fee structures per course/term, PDF upload
- `/admin/timetables` — per-course weekly grid editor
- `/admin/messages` — inbox with student conversations, file attachments
- `/admin/inquiries` — contact form submissions
- `/admin/events` — institute events
- `/admin/settings` — edit homepage/contact content, branding, change own password
- `/admin/analytics` — counts + recent activity (extend existing Overview)

Admin sidebar updated to include all new sections, grouped: **Academics** (Courses, Grades, Timetables, Calendar), **People** (Students, Applications, Messages, Inquiries), **Content** (Posts, Events, Files, Settings).

## 3. New student dashboard sections

- **My Grades** — view + download PDF
- **My Fees** — fee structure for enrolled course + PDF download
- **My Timetable** — weekly schedule for enrolled course
- **Calendar** — upcoming events
- **Messages** — chat with admin, attachments
- Existing: My Applications, My Documents, Announcements

## 4. Admin student-account tools

- Send password-reset email to any student (uses `resetPasswordForEmail`)
- Force password reset flag on profile (student must reset on next login)
- Activate/suspend (already exists)
- Edit student profile fields
- **Never expose passwords** — Supabase stores them hashed; no UI shows them

## 5. Homepage editable content

- `site_settings` keys: `hero`, `about_blurb`, `contact_info`, `featured_courses`, `social_links`
- Homepage reads from `site_settings` with sensible defaults
- Admin `/admin/settings` edits these via JSON-aware forms

## 6. Security hardening (verify/finish)

- Confirm `auto_confirm_email = false` (email verification required)
- Confirm `password_hibp_enabled = true`
- All new tables: RLS on, deny-by-default
- Messaging trigger blocks student→student
- File uploads validated (size, mime) client-side; storage RLS already per-folder

## 7. UI polish

- Responsive tables w/ skeletons + empty states on all new pages
- Loading spinners, toast feedback
- Mobile-friendly sidebar (already collapsible)
- Pagination + search/filter on grades, messages, inquiries

## Technical notes

- PDF export via `jspdf` + `jspdf-autotable` (small client-side libs)
- Messaging uses Supabase Realtime on `messages` table
- Storage buckets reused: `student-files`, `broadcast-files`, `public-files`
- New buckets if needed: `fee-documents` (private), `course-documents` (public)

## Scope of this build

Given the size, I'll ship in this order in **one go**:
1. Migration (all new tables + RLS + triggers + buckets)
2. Admin pages: Calendar, Grades, Fees, Timetables, Messages, Inquiries, Settings
3. Student dashboard sections for each
4. Sidebar + routing updates
5. Site settings → Homepage wiring
6. Polish pass

Approve to proceed.
