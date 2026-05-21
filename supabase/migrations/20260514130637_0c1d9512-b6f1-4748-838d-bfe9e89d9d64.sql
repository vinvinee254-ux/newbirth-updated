
-- Posts: attachments + featured
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false;

-- Public can read posts (for home page)
DROP POLICY IF EXISTS "Public can view posts" ON public.posts;
CREATE POLICY "Public can view posts" ON public.posts FOR SELECT TO anon USING (true);

-- Student documents (private, per-student)
CREATE TABLE IF NOT EXISTS public.student_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  file_path text NOT NULL,
  bucket text NOT NULL DEFAULT 'student-files',
  title text NOT NULL,
  description text,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage student docs" ON public.student_documents FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Students view own docs" ON public.student_documents FOR SELECT TO authenticated
  USING (auth.uid() = student_id);

-- Broadcast documents (all authenticated students)
CREATE TABLE IF NOT EXISTS public.broadcast_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_path text NOT NULL,
  bucket text NOT NULL DEFAULT 'broadcast-files',
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'announcement',
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.broadcast_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage broadcast docs" ON public.broadcast_documents FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Auth users view broadcast docs" ON public.broadcast_documents FOR SELECT TO authenticated
  USING (true);

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('public-files','public-files',true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('student-files','student-files',false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('broadcast-files','broadcast-files',false) ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "public-files read" ON storage.objects;
CREATE POLICY "public-files read" ON storage.objects FOR SELECT USING (bucket_id = 'public-files');

DROP POLICY IF EXISTS "public-files admin write" ON storage.objects;
CREATE POLICY "public-files admin write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'public-files' AND public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "public-files admin update" ON storage.objects;
CREATE POLICY "public-files admin update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'public-files' AND public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "public-files admin delete" ON storage.objects;
CREATE POLICY "public-files admin delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'public-files' AND public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "student-files admin all" ON storage.objects;
CREATE POLICY "student-files admin all" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'student-files' AND public.has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id = 'student-files' AND public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "student-files owner read" ON storage.objects;
CREATE POLICY "student-files owner read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'student-files' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "broadcast-files admin all" ON storage.objects;
CREATE POLICY "broadcast-files admin all" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'broadcast-files' AND public.has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id = 'broadcast-files' AND public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "broadcast-files auth read" ON storage.objects;
CREATE POLICY "broadcast-files auth read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'broadcast-files');
