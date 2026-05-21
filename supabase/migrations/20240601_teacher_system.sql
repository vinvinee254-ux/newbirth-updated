-- ============================================================
-- NEWBIRTH INSTITUTE — Teacher System Migration
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. Add 'teacher' to the role enum if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'teacher'
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')
  ) THEN
    ALTER TYPE app_role ADD VALUE 'teacher';
  END IF;
EXCEPTION WHEN others THEN
  -- If app_role enum doesn't exist, user_roles may use text type — that's fine
  NULL;
END$$;

-- 2. Ensure user_roles table allows 'teacher' role value (if using text column)
-- This is safe to run even if already exists
CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, role)
);

-- 3. RLS: Teachers can view student profiles (not edit)
CREATE POLICY IF NOT EXISTS "teachers_view_profiles"
ON profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
);

-- 4. RLS: Teachers can insert/update grades
CREATE POLICY IF NOT EXISTS "teachers_manage_grades"
ON grades FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
);

-- 5. RLS: Teachers can insert/update timetables
CREATE POLICY IF NOT EXISTS "teachers_manage_timetables"
ON timetable_entries FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
);

-- 6. RLS: Teachers can create posts/announcements
CREATE POLICY IF NOT EXISTS "teachers_manage_posts"
ON posts FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
);

-- 7. RLS: Teachers can manage messages (reply to students)
CREATE POLICY IF NOT EXISTS "teachers_manage_messages"
ON messages FOR ALL
TO authenticated
USING (
  sender_id = auth.uid()
  OR recipient_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('teacher', 'admin')
  )
)
WITH CHECK (
  sender_id = auth.uid()
);

-- 8. Students CANNOT message each other — enforce at app level
-- (Messaging UI only shows teachers/admin as recipients)

-- ============================================================
-- NOTE: After running this migration:
-- 1. Go to Admin → Teachers to create teacher accounts
-- 2. Teachers login at /auth and are redirected to /teacher dashboard
-- 3. Students login at /auth and are redirected to /dashboard
-- ============================================================
