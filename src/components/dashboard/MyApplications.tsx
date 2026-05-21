import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { FileText, BookOpen } from "lucide-react";

interface Row {
  id: string;
  status: string;
  applied_at: string;
  course_id: string;
  course_title?: string;
}
interface Enr {
  id: string;
  enrolled_at: string;
  course_id: string;
  course_title?: string;
}

export default function MyApplications({ refreshKey = 0 }: { refreshKey?: number }) {
  const { user } = useAuth();
  const [apps, setApps] = useState<Row[]>([]);
  const [enr, setEnr] = useState<Enr[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: a }, { data: e }] = await Promise.all([
        supabase.from("course_applications").select("*").eq("student_id", user.id).order("applied_at", { ascending: false }),
        supabase.from("student_enrollments").select("*").eq("student_id", user.id).order("enrolled_at", { ascending: false }),
      ]);
      const cids = [...new Set([...(a ?? []), ...(e ?? [])].map((x: any) => x.course_id))];
      let cm = new Map<string, string>();
      if (cids.length) {
        const { data: c } = await supabase.from("courses").select("id, title").in("id", cids);
        cm = new Map((c ?? []).map((x: any) => [x.id, x.title]));
      }
      setApps(((a as Row[]) ?? []).map((x) => ({ ...x, course_title: cm.get(x.course_id) })));
      setEnr(((e as Enr[]) ?? []).map((x) => ({ ...x, course_title: cm.get(x.course_id) })));
    })();
  }, [user, refreshKey]);

  return (
    <div className="grid md:grid-cols-2 gap-5">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-accent" /> My Courses ({enr.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {enr.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active enrollments yet.</p>
          ) : (
            <ul className="space-y-2">
              {enr.map((e) => (
                <li key={e.id} className="flex items-center justify-between text-sm bg-muted/40 px-3 py-2 rounded">
                  <span className="truncate">{e.course_title || "—"}</span>
                  <span className="text-xs text-muted-foreground">{new Date(e.enrolled_at).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4 text-accent" /> My Applications ({apps.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {apps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No applications yet — apply for a course above!</p>
          ) : (
            <ul className="space-y-2">
              {apps.map((a) => (
                <li key={a.id} className="flex items-center justify-between text-sm bg-muted/40 px-3 py-2 rounded">
                  <span className="truncate">{a.course_title || "—"}</span>
                  <Badge
                    variant={a.status === "approved" ? "default" : a.status === "rejected" ? "destructive" : "secondary"}
                    className="capitalize text-[10px]"
                  >{a.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
