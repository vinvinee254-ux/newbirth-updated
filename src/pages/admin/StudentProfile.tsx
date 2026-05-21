import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Mail, Phone, Calendar, BookOpen, FileText, User } from "lucide-react";
import { toast } from "sonner";

interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  status: string;
  registration_date: string;
}
interface Enrollment { id: string; course_id: string; enrolled_at: string; course_title?: string; }
interface App { id: string; course_id: string; status: string; applied_at: string; course_title?: string; }

export default function StudentProfile() {
  const { id } = useParams();
  const [p, setP] = useState<Profile | null>(null);
  const [enr, setEnr] = useState<Enrollment[]>([]);
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const [{ data: prof }, { data: e }, { data: a }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
      supabase.from("student_enrollments").select("*").eq("student_id", id).order("enrolled_at", { ascending: false }),
      supabase.from("course_applications").select("*").eq("student_id", id).order("applied_at", { ascending: false }),
    ]);
    setP(prof as Profile | null);
    const cids = [...new Set([...(e ?? []), ...(a ?? [])].map((x: any) => x.course_id))];
    let cm = new Map<string, string>();
    if (cids.length) {
      const { data: c } = await supabase.from("courses").select("id, title").in("id", cids);
      cm = new Map((c ?? []).map((x: any) => [x.id, x.title]));
    }
    setEnr(((e as Enrollment[]) ?? []).map((x) => ({ ...x, course_title: cm.get(x.course_id) })));
    setApps(((a as App[]) ?? []).map((x) => ({ ...x, course_title: cm.get(x.course_id) })));
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const toggleStatus = async () => {
    if (!p) return;
    const next = p.status === "active" ? "suspended" : "active";
    const { error } = await supabase.from("profiles").update({ status: next }).eq("id", p.id);
    if (error) return toast.error(error.message);
    toast.success(`Student ${next}`);
    load();
  };

  if (loading) return <div className="container max-w-5xl py-8 space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-48 w-full" /></div>;
  if (!p) return <div className="container py-12 text-center text-muted-foreground">Student not found.</div>;

  return (
    <div className="container max-w-5xl py-8 space-y-6 animate-fade-in">
      <Link to="/admin/students" className="text-sm text-muted-foreground hover:text-accent inline-flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to students
      </Link>

      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gradient-gold flex items-center justify-center text-accent-foreground">
              <User className="h-8 w-8" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-2xl font-bold text-primary truncate">{p.full_name || "Unnamed student"}</h1>
              <div className="text-sm text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 mt-1">
                <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {p.email}</span>
                {p.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {p.phone}</span>}
                <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Joined {new Date(p.registration_date).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={p.status === "active" ? "default" : "destructive"} className="capitalize">{p.status}</Badge>
              <Button variant="outline" onClick={toggleStatus}>{p.status === "active" ? "Suspend" : "Activate"}</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-5">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><BookOpen className="h-4 w-4 text-accent" /> Enrolled Courses ({enr.length})</CardTitle></CardHeader>
          <CardContent>
            {enr.length === 0 ? <p className="text-sm text-muted-foreground">No active enrollments.</p> : (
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
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4 text-accent" /> Application History ({apps.length})</CardTitle></CardHeader>
          <CardContent>
            {apps.length === 0 ? <p className="text-sm text-muted-foreground">No applications submitted.</p> : (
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
    </div>
  );
}
