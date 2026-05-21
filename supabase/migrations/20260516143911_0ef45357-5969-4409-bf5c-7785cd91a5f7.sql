
-- =========================================================
-- CALENDAR EVENTS
-- =========================================================
CREATE TABLE public.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  event_date timestamptz NOT NULL,
  end_date timestamptz,
  type text NOT NULL DEFAULT 'event',
  location text,
  course_id uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage calendar" ON public.calendar_events FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "Authenticated view calendar" ON public.calendar_events FOR SELECT TO authenticated USING (true);
CREATE TRIGGER trg_calendar_updated BEFORE UPDATE ON public.calendar_events
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- GRADES
-- =========================================================
CREATE TABLE public.grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  course_id uuid,
  school_year text NOT NULL,
  term text NOT NULL,
  subject_code text NOT NULL,
  subject_title text NOT NULL,
  grade text NOT NULL,
  units numeric NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage grades" ON public.grades FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "Students view own grades" ON public.grades FOR SELECT TO authenticated
  USING (auth.uid() = student_id);
CREATE TRIGGER trg_grades_updated BEFORE UPDATE ON public.grades
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX idx_grades_student ON public.grades(student_id);

-- =========================================================
-- FEE STRUCTURES
-- =========================================================
CREATE TABLE public.fee_structures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  term text NOT NULL,
  school_year text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'KES',
  description text,
  document_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage fees" ON public.fee_structures FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "Students view fees for enrolled courses" ON public.fee_structures FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_enrollments e
      WHERE e.student_id = auth.uid() AND e.course_id = fee_structures.course_id
    )
  );
CREATE TRIGGER trg_fees_updated BEFORE UPDATE ON public.fee_structures
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- TIMETABLES
-- =========================================================
CREATE TABLE public.timetable_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time text NOT NULL,
  end_time text NOT NULL,
  subject text NOT NULL,
  room text,
  instructor text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.timetable_slots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage timetable" ON public.timetable_slots FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "Students view timetable for enrolled courses" ON public.timetable_slots FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_enrollments e
      WHERE e.student_id = auth.uid() AND e.course_id = timetable_slots.course_id
    )
  );
CREATE TRIGGER trg_timetable_updated BEFORE UPDATE ON public.timetable_slots
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- MESSAGES (student <-> admin only)
-- =========================================================
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  body text NOT NULL DEFAULT '',
  attachment_path text,
  attachment_name text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Validate sender/recipient roles before insert: at least one side must be admin
CREATE OR REPLACE FUNCTION public.validate_message_parties()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.sender_id = NEW.recipient_id THEN
    RAISE EXCEPTION 'Cannot message yourself';
  END IF;
  IF NOT (has_role(NEW.sender_id,'admin') OR has_role(NEW.recipient_id,'admin')) THEN
    RAISE EXCEPTION 'Messages must involve an admin';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_validate_message BEFORE INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.validate_message_parties();

CREATE POLICY "Users read own conversation" ON public.messages FOR SELECT TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);
CREATE POLICY "Users send their own messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Recipients mark read" ON public.messages FOR UPDATE TO authenticated
  USING (auth.uid() = recipient_id) WITH CHECK (auth.uid() = recipient_id);
CREATE POLICY "Admins manage messages" ON public.messages FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE INDEX idx_messages_pair ON public.messages(sender_id, recipient_id, created_at DESC);

-- =========================================================
-- CONTACT INQUIRIES
-- =========================================================
CREATE TABLE public.contact_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  subject text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit inquiry" ON public.contact_inquiries FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins manage inquiries" ON public.contact_inquiries FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- =========================================================
-- SITE SETTINGS
-- =========================================================
CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins manage settings" ON public.site_settings FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_settings_updated BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Seed defaults
INSERT INTO public.site_settings (key, value) VALUES
  ('hero', '{"headline":"Welcome to Newbirth Institute","subheadline":"Empowering future leaders through quality education","cta_label":"Apply Now","cta_link":"/apply"}'::jsonb),
  ('contact_info', '{"email":"info@newbirth.ac.ke","phone":"+254 700 000 000","address":"Nairobi, Kenya","whatsapp":"+254700000000","map_embed":""}'::jsonb),
  ('about_blurb', '{"text":"Newbirth Institute is committed to academic excellence and holistic student development."}'::jsonb),
  ('social_links', '{"facebook":"","twitter":"","instagram":"","linkedin":""}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- =========================================================
-- INSTITUTE EVENTS (homepage)
-- =========================================================
CREATE TABLE public.institute_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  event_date timestamptz NOT NULL,
  image_url text,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.institute_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view institute events" ON public.institute_events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins manage institute events" ON public.institute_events FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_inst_events_updated BEFORE UPDATE ON public.institute_events
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- STORAGE buckets
-- =========================================================
INSERT INTO storage.buckets (id, name, public)
  VALUES ('fee-documents','fee-documents', false)
  ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public)
  VALUES ('message-attachments','message-attachments', false)
  ON CONFLICT (id) DO NOTHING;

-- Fee docs: admin write, authenticated read
CREATE POLICY "Admins manage fee docs" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id='fee-documents' AND has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id='fee-documents' AND has_role(auth.uid(),'admin'));
CREATE POLICY "Auth read fee docs" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='fee-documents');

-- Message attachments: only sender/recipient or admin
CREATE POLICY "Auth upload message attachments" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='message-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Auth read own message attachments" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='message-attachments' AND (
    auth.uid()::text = (storage.foldername(name))[1] OR has_role(auth.uid(),'admin')
  ));

-- =========================================================
-- Enable realtime for messages
-- =========================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
