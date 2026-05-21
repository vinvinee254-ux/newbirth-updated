
-- 1. profiles: add status + registration_date
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS registration_date timestamptz NOT NULL DEFAULT now();

-- 2. course_applications
CREATE TABLE IF NOT EXISTS public.course_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  applied_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_course_apps_student ON public.course_applications(student_id);
CREATE INDEX IF NOT EXISTS idx_course_apps_status ON public.course_applications(status);

ALTER TABLE public.course_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own applications" ON public.course_applications;
CREATE POLICY "Students view own applications" ON public.course_applications
  FOR SELECT TO authenticated USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "Students create own applications" ON public.course_applications;
CREATE POLICY "Students create own applications" ON public.course_applications
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Admins manage applications" ON public.course_applications;
CREATE POLICY "Admins manage applications" ON public.course_applications
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER course_apps_touch_updated_at
  BEFORE UPDATE ON public.course_applications
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 3. student_enrollments
CREATE TABLE IF NOT EXISTS public.student_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_enroll_student ON public.student_enrollments(student_id);

ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own enrollments" ON public.student_enrollments;
CREATE POLICY "Students view own enrollments" ON public.student_enrollments
  FOR SELECT TO authenticated USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "Admins manage enrollments" ON public.student_enrollments;
CREATE POLICY "Admins manage enrollments" ON public.student_enrollments
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 4. admin_notifications
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  title text NOT NULL,
  message text,
  link text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notif_read ON public.admin_notifications(read);
CREATE INDEX IF NOT EXISTS idx_notif_created ON public.admin_notifications(created_at DESC);

ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage notifications" ON public.admin_notifications;
CREATE POLICY "Admins manage notifications" ON public.admin_notifications
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Triggers to auto-create notifications + auto-enroll on approval

-- 5a. New profile -> signup notification
CREATE OR REPLACE FUNCTION public.notify_on_new_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.admin_notifications(type, title, message, link)
  VALUES ('signup', 'New student signed up',
          COALESCE(NEW.full_name, NEW.email) || ' just registered.',
          '/admin/students/' || NEW.id::text);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_notify_new_profile ON public.profiles;
CREATE TRIGGER trg_notify_new_profile
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_profile();

-- 5b. New application -> notification
CREATE OR REPLACE FUNCTION public.notify_on_new_application()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s_name text;
  c_title text;
BEGIN
  SELECT COALESCE(full_name, email) INTO s_name FROM public.profiles WHERE id = NEW.student_id;
  SELECT title INTO c_title FROM public.courses WHERE id = NEW.course_id;
  INSERT INTO public.admin_notifications(type, title, message, link)
  VALUES ('application', 'New course application',
          COALESCE(s_name,'A student') || ' applied for ' || COALESCE(c_title,'a course') || '.',
          '/admin/applications');
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_notify_new_application ON public.course_applications;
CREATE TRIGGER trg_notify_new_application
  AFTER INSERT ON public.course_applications
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_application();

-- 5c. New post -> announcement notification
CREATE OR REPLACE FUNCTION public.notify_on_new_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.admin_notifications(type, title, message, link)
  VALUES ('announcement', 'New post published', NEW.title, '/admin/posts');
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_notify_new_post ON public.posts;
CREATE TRIGGER trg_notify_new_post
  AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_post();

-- 5d. Application approved -> create enrollment + reviewed_at
CREATE OR REPLACE FUNCTION public.handle_application_status_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.reviewed_at = now();
    NEW.reviewed_by = auth.uid();
    IF NEW.status = 'approved' THEN
      INSERT INTO public.student_enrollments(student_id, course_id)
      VALUES (NEW.student_id, NEW.course_id)
      ON CONFLICT (student_id, course_id) DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_app_status_change ON public.course_applications;
CREATE TRIGGER trg_app_status_change
  BEFORE UPDATE ON public.course_applications
  FOR EACH ROW EXECUTE FUNCTION public.handle_application_status_change();

-- 6. Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_notifications;
