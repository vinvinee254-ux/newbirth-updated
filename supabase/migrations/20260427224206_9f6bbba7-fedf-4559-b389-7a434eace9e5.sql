
-- Departments
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  icon_key text NOT NULL DEFAULT 'BookOpen',
  color text NOT NULL DEFAULT 'from-blue-500 to-indigo-600',
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Courses
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  title text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_courses_department ON public.courses(department_id);

-- RLS
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- Public read (Courses page is public)
CREATE POLICY "Anyone can view departments" ON public.departments FOR SELECT USING (true);
CREATE POLICY "Anyone can view courses" ON public.courses FOR SELECT USING (true);

-- Admin write
CREATE POLICY "Admins manage departments" ON public.departments FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage courses" ON public.courses FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- Updated_at triggers
CREATE TRIGGER trg_departments_updated BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_courses_updated BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.departments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.courses;

-- Seed data
WITH d AS (
  INSERT INTO public.departments (name, icon_key, color, sort_order) VALUES
  ('School of Hospitality and Tourism', 'ChefHat',       'from-amber-500 to-orange-500',   1),
  ('School of Social Science',           'HeartHandshake','from-cyan-500 to-sky-600',       2),
  ('School of Hair and Beauty Therapy',  'Scissors',     'from-pink-500 to-rose-500',      3),
  ('School of Information Technology',   'Monitor',      'from-blue-500 to-indigo-600',    4),
  ('School of Fashion and Design',       'Sparkles',     'from-purple-500 to-fuchsia-500', 5),
  ('School of Business',                 'Briefcase',    'from-emerald-500 to-teal-600',   6),
  ('School of Engineering',              'Wrench',       'from-slate-500 to-slate-700',    7)
  RETURNING id, name
)
INSERT INTO public.courses (department_id, title, sort_order)
SELECT d.id, c.title, c.ord FROM d JOIN (VALUES
  ('School of Hospitality and Tourism','Hospitality / Catering Management',1),
  ('School of Hospitality and Tourism','Food Production and Service',2),
  ('School of Hospitality and Tourism','House Keeping Management',3),
  ('School of Hospitality and Tourism','Pastry & Baking',4),
  ('School of Hospitality and Tourism','Front Office Management',5),
  ('School of Hospitality and Tourism','Tourism Management',6),
  ('School of Hospitality and Tourism','Tour Guiding and Travel Operation',7),
  ('School of Social Science','Social Work',1),
  ('School of Social Science','Community Development',2),
  ('School of Social Science','Guidance & Counselling',3),
  ('School of Social Science','Public Administration',4),
  ('School of Social Science','Disaster Management',5),
  ('School of Social Science','Project Planning and Management',6),
  ('School of Social Science','Certified Nursing Assistant',7),
  ('School of Hair and Beauty Therapy','Cosmetology',1),
  ('School of Hair and Beauty Therapy','Hair Dressing',2),
  ('School of Hair and Beauty Therapy','Beauty Therapy',3),
  ('School of Hair and Beauty Therapy','Nail Technology',4),
  ('School of Hair and Beauty Therapy','Berbaring',5),
  ('School of Hair and Beauty Therapy','Massage Therapy',6),
  ('School of Information Technology','Computer Packages',1),
  ('School of Information Technology','Information Communication Technology',2),
  ('School of Information Technology','Information Technology',3),
  ('School of Information Technology','Computerised Accounting',4),
  ('School of Information Technology','Programming, Web Design & Graphics',5),
  ('School of Fashion and Design','Fashion Design & Tailoring',1),
  ('School of Fashion and Design','Tailoring',2),
  ('School of Fashion and Design','Dress Making',3),
  ('School of Fashion and Design','Interior Design',4),
  ('School of Business','Business Management',1),
  ('School of Business','Entrepreneurship',2),
  ('School of Business','Human Resource Management',3),
  ('School of Business','Procurement and Stores',4),
  ('School of Business','Secretarial Studies',5),
  ('School of Business','Office Admin and B. Management',6),
  ('School of Business','Certified Public Accounts (CPA)',7),
  ('School of Business','Supply Management',8),
  ('School of Business','Sales and Marketing',9),
  ('School of Engineering','Electrical Installation',1),
  ('School of Engineering','Plumbing Technology',2),
  ('School of Engineering','Automotive',3),
  ('School of Engineering','Mechanical',4),
  ('School of Engineering','Mobile and Computer Repair',5)
) AS c(dept, title, ord) ON c.dept = d.name;
