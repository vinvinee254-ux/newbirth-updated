import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Department, Course, DepartmentWithCourses } from "@/lib/courses";

export function useDepartments() {
  const [data, setData] = useState<DepartmentWithCourses[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [{ data: depts }, { data: courses }] = await Promise.all([
      supabase.from("departments").select("*").order("sort_order"),
      supabase.from("courses").select("*").order("sort_order"),
    ]);
    const grouped = (depts as Department[] ?? []).map((d) => ({
      ...d,
      courses: (courses as Course[] ?? []).filter((c) => c.department_id === d.id),
    }));
    setData(grouped);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("departments-courses")
      .on("postgres_changes", { event: "*", schema: "public", table: "departments" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "courses" }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { departments: data, loading, reload: load };
}
