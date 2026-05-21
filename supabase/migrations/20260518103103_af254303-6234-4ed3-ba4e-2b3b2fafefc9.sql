
ALTER TABLE public.fee_structures
  ADD COLUMN IF NOT EXISTS student_id uuid;

ALTER TABLE public.fee_structures
  ALTER COLUMN course_id DROP NOT NULL;

ALTER TABLE public.fee_structures
  DROP CONSTRAINT IF EXISTS fee_structures_target_check;
ALTER TABLE public.fee_structures
  ADD CONSTRAINT fee_structures_target_check
  CHECK (course_id IS NOT NULL OR student_id IS NOT NULL);

DROP POLICY IF EXISTS "Students view own targeted fees" ON public.fee_structures;
CREATE POLICY "Students view own targeted fees"
ON public.fee_structures
FOR SELECT
TO authenticated
USING (auth.uid() = student_id);
