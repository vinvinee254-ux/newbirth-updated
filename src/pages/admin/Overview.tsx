import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import {
  Users, FileText, BookOpen, Bell, Megaphone, Clock, Check, X, UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface Stats {
  students: number;
  applications: number;
  pending: number;
  courses: number;
  active: number;
  announcements: number;
}

interface RecentProfile { id: string; full_name: string; email: string; created_at: string; }
interface RecentPost { id: string; title: string; category: string; created_at: string; }
interface RecentApp {
  id: string; status: string; applied_at: string;
  student_id: string; course_id: string;
  student_name?: string; course_title?: string;
}

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

const STAT_CARDS = [
  { key: "students", label: "Total Students", icon: Users, color: "from-blue-500/20 to-blue-500/0", iconColor: "text-blue-600" },
  { key: "applications", label: "Applications", icon: FileText, color: "from-purple-500/20 to-purple-500/0", iconColor: "text-purple-600" },
  { key: "pending", label: "Pending Review", icon: Clock, color: "from-amber-500/20 to-amber-500/0", iconColor: "text-amber-600" },
  { key: "courses", label: "Courses", icon: BookOpen, color: "from-emerald-500/20 to-emerald-500/0", iconColor: "text-emerald-600" },
  { key: "active", label: "Active Students", icon: UserCheck, color: "from-cyan-500/20 to-cyan-500/0", iconColor: "text-cyan-600" },
  { key: "announcements", label: "Announcements", icon: Megaphone, color: "from-rose-500/20 to-rose-500/0", iconColor: "text-rose-600" },
] as const;

export default function Overview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [profiles, setProfiles] = useState<RecentProfile[]>([]);
  const [posts, setPosts] = useState<RecentPost[]>([]);
  const [apps, setApps] = useState<RecentApp[]>([]);

  const load = async () => {
    const [
      { count: students },
      { count: applications },
      { count: pending },
      { count: courses },
      { count: active },
      { count: announcements },
      { data: rp },
      { data: rpost },
      { data: rapp },
    ] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("course_applications").select("*", { count: "exact", head: true }),
      supabase.from("course_applications").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("courses").select("*", { count: "exact", head: true }),
      supabase.from("profiles").select("*", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("posts").select("*", { count: "exact", head: true }),
      supabase.from("profiles").select("id, full_name, email, created_at").order("created_at", { ascending: false }).limit(5),
      supabase.from("posts").select("id, title, category, created_at").order("created_at", { ascending: false }).limit(5),
      supabase.from("course_applications").select("id, status, applied_at, student_id, course_id").order("applied_at", { ascending: false }).limit(5),
    ]);
    setStats({
      students: students ?? 0,
      applications: applications ?? 0,
      pending: pending ?? 0,
      courses: courses ?? 0,
      active: active ?? 0,
      announcements: announcements ?? 0,
    });
    setProfiles((rp as RecentProfile[]) ?? []);
    setPosts((rpost as RecentPost[]) ?? []);

    // hydrate names/titles
    const apps = (rapp as RecentApp[]) ?? [];
    if (apps.length) {
      const sids = [...new Set(apps.map((a) => a.student_id))];
      const cids = [...new Set(apps.map((a) => a.course_id))];
      const [{ data: s }, { data: c }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, email").in("id", sids),
        supabase.from("courses").select("id, title").in("id", cids),
      ]);
      const sm = new Map((s ?? []).map((x: any) => [x.id, x.full_name || x.email]));
      const cm = new Map((c ?? []).map((x: any) => [x.id, x.title]));
      setApps(apps.map((a) => ({ ...a, student_name: sm.get(a.student_id), course_title: cm.get(a.course_id) })));
    } else setApps([]);
  };

  useEffect(() => { load(); }, []);

  const reviewApp = async (id: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("course_applications").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Application ${status}`);
    load();
  };

  return (
    <div className="container max-w-7xl py-8 space-y-8 animate-fade-in">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-primary">Dashboard Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">Welcome to the Newbirth Institute admin console.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {STAT_CARDS.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.key} className="relative overflow-hidden">
              <div className={`absolute inset-0 bg-gradient-to-br ${s.color}`} />
              <CardContent className="p-4 relative">
                <Icon className={`h-5 w-5 ${s.iconColor} mb-2`} />
                <div className="text-2xl font-bold font-display">
                  {stats ? stats[s.key as keyof Stats] : <Skeleton className="h-7 w-12" />}
                </div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground mt-1">{s.label}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Lists */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4 text-accent" /> Recent Registrations</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {profiles.length === 0 ? <p className="text-sm text-muted-foreground">No students yet.</p> : profiles.map((p) => (
              <Link key={p.id} to={`/admin/students/${p.id}`} className="flex items-start justify-between gap-2 hover:bg-muted/50 -mx-2 px-2 py-1.5 rounded">
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{p.full_name || p.email}</div>
                  <div className="text-xs text-muted-foreground truncate">{p.email}</div>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0 mt-0.5">{timeAgo(p.created_at)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Megaphone className="h-4 w-4 text-accent" /> Recent Announcements</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {posts.length === 0 ? <p className="text-sm text-muted-foreground">No posts yet.</p> : posts.map((p) => (
              <div key={p.id} className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{p.title}</div>
                  <Badge variant="outline" className="capitalize text-[10px] mt-0.5">{p.category}</Badge>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0 mt-0.5">{timeAgo(p.created_at)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4 text-accent" /> Recent Applications</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {apps.length === 0 ? <p className="text-sm text-muted-foreground">No applications yet.</p> : apps.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-sm truncate">{a.student_name || "—"}</div>
                  <div className="text-xs text-muted-foreground truncate">{a.course_title || "—"}</div>
                </div>
                {a.status === "pending" ? (
                  <div className="flex gap-1">
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => reviewApp(a.id, "approved")}><Check className="h-3.5 w-3.5 text-emerald-600" /></Button>
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => reviewApp(a.id, "rejected")}><X className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                ) : (
                  <Badge variant={a.status === "approved" ? "default" : "destructive"} className="capitalize text-[10px]">{a.status}</Badge>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
