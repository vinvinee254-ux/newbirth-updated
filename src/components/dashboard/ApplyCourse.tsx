import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { GraduationCap, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Course { id: string; title: string; department_id: string; }
interface Dept { id: string; name: string; }

export default function ApplyCourse({ onApplied }: { onApplied?: () => void }) {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [depts, setDepts] = useState<Dept[]>([]);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [courseId, setCourseId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: c }, { data: d }, { data: a }] = await Promise.all([
        supabase.from("courses").select("id, title, department_id").order("title"),
        supabase.from("departments").select("id, name"),
        user ? supabase.from("course_applications").select("course_id").eq("student_id", user.id) : Promise.resolve({ data: [] as any }),
      ]);
      setCourses((c as Course[]) ?? []);
      setDepts((d as Dept[]) ?? []);
      setAppliedIds(new Set(((a as any[]) ?? []).map((x) => x.course_id)));
    })();
  }, [user]);

  const submit = async () => {
    if (!user || !courseId) return;
    setSubmitting(true);
    const { error } = await supabase.from("course_applications").insert({ student_id: user.id, course_id: courseId });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Application submitted!");
    setAppliedIds(new Set([...appliedIds, courseId]));
    setCourseId("");
    onApplied?.();
  };

  const deptName = (id: string) => depts.find((d) => d.id === id)?.name ?? "";
  const available = courses.filter((c) => !appliedIds.has(c.id));

  return (
    <Card className="border-accent/30">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <GraduationCap className="h-5 w-5 text-accent" /> Apply for a Course
        </CardTitle>
      </CardHeader>
      <CardContent>
        {available.length === 0 ? (
          <p className="text-sm text-muted-foreground">You've applied to every available course. 🎉</p>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2">
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger className="flex-1"><SelectValue placeholder="Select a course…" /></SelectTrigger>
              <SelectContent>
                {available.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title} <span className="text-muted-foreground text-xs">· {deptName(c.department_id)}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={submit} disabled={!courseId || submitting} variant="hero" className="gap-2">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Apply
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
