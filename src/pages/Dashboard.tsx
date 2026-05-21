import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import ApplyCourse from "@/components/dashboard/ApplyCourse";
import MyApplications from "@/components/dashboard/MyApplications";
import MyDocuments from "@/components/dashboard/MyDocuments";
import MyGrades from "@/components/dashboard/MyGrades";
import MyFees from "@/components/dashboard/MyFees";
import MyTimetable from "@/components/dashboard/MyTimetable";

import MyMessages from "@/components/dashboard/MyMessages";
import {
  Megaphone, BookOpen, CalendarDays, Loader2, Search, Sparkles, Inbox, Clock, FileText, Download,
} from "lucide-react";

interface Attachment { path: string; name: string; type: string; }
interface Post {
  id: string;
  title: string;
  content: string;
  category: string;
  image_url: string | null;
  attachments: Attachment[];
  featured: boolean;
  created_at: string;
}

const tabs = [
  { value: "all", label: "All", icon: Sparkles },
  { value: "announcement", label: "Announcements", icon: Megaphone },
  { value: "academic", label: "Academic", icon: BookOpen },
  { value: "event", label: "Events", icon: CalendarDays },
] as const;

const CATEGORY_STYLES: Record<string, { badge: string; ring: string; icon: any; label: string }> = {
  announcement: {
    badge: "bg-accent/15 text-accent border-accent/30",
    ring: "from-accent/30 to-accent/0",
    icon: Megaphone,
    label: "Announcement",
  },
  academic: {
    badge: "bg-primary/10 text-primary border-primary/30",
    ring: "from-primary/30 to-primary/0",
    icon: BookOpen,
    label: "Academic",
  },
  event: {
    badge: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
    ring: "from-emerald-500/30 to-emerald-500/0",
    icon: CalendarDays,
    label: "Event",
  },
};

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export default function Dashboard() {
  const { user, role } = useAuth();
  if (role === "teacher") return <Navigate to="/teacher" replace />;
  if (role === "admin") return <Navigate to="/admin" replace />;
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [appKey, setAppKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("posts")
        .select("*")
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false });
      setPosts(((data ?? []) as any[]).map((p) => ({
        ...p,
        attachments: Array.isArray(p.attachments) ? p.attachments : [],
      })) as Post[]);
      setLoading(false);
    };
    load();

    const channel = supabase
      .channel("posts-feed")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const counts = useMemo(() => ({
    all: posts.length,
    announcement: posts.filter((p) => p.category === "announcement").length,
    academic: posts.filter((p) => p.category === "academic").length,
    event: posts.filter((p) => p.category === "event").length,
  }), [posts]);

  const firstName = (user?.user_metadata?.full_name?.split(" ")[0]) || user?.email?.split("@")[0] || "Student";

  const filterFor = (cat: string) => {
    const base = cat === "all" ? posts : posts.filter((p) => p.category === cat);
    if (!query.trim()) return base;
    const q = query.toLowerCase();
    return base.filter((p) => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q));
  };

  return (
    <div className="animate-fade-in">
      {/* HERO / WELCOME */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-hero text-primary-foreground">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_white,_transparent_60%)]" />
        <div className="container py-12 md:py-16 relative">
          <Badge variant="secondary" className="bg-white/15 text-primary-foreground border-white/20 backdrop-blur mb-4">
            <Sparkles className="h-3.5 w-3.5 mr-1" /> Student Dashboard
          </Badge>
          <h1 className="font-display text-3xl md:text-5xl font-bold leading-tight">
            Welcome back, <span className="text-gold">{firstName}</span> 👋
          </h1>
          <p className="text-primary-foreground/80 mt-3 max-w-xl">
            All the latest announcements, academic updates and events from Newbirth Institute — in one place, updated in real time.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 max-w-xl">
            {[
              { label: "Announcements", value: counts.announcement, icon: Megaphone },
              { label: "Academic", value: counts.academic, icon: BookOpen },
              { label: "Events", value: counts.event, icon: CalendarDays },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-white/10 border border-white/15 backdrop-blur px-4 py-3">
                <s.icon className="h-4 w-4 text-gold mb-1" />
                <div className="font-display text-2xl font-bold leading-none">{s.value}</div>
                <div className="text-[11px] uppercase tracking-wider text-primary-foreground/70 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container py-10 space-y-8">
        {/* Apply for a course + my applications/enrollments + my docs */}
        <ApplyCourse onApplied={() => setAppKey((k) => k + 1)} />
        <MyApplications refreshKey={appKey} />

        <div className="grid lg:grid-cols-2 gap-6">
          <MyGrades />
          <MyFees />
        </div>
        <MyTimetable />
        <MyMessages />
        <MyDocuments />

        {/* Search bar */}
        <div className="relative mb-6 max-w-xl">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search posts…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-11 bg-card shadow-sm"
          />
        </div>

        <Tabs defaultValue="all">
          <TabsList className="mb-6 flex flex-wrap h-auto gap-1 p-1 bg-muted/60">
            {tabs.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <t.icon className="h-4 w-4" />
                {t.label}
                <span className="ml-1 text-xs px-1.5 py-0.5 rounded-full bg-muted-foreground/15">
                  {counts[t.value as keyof typeof counts]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>

          {tabs.map((t) => {
            const list = filterFor(t.value);
            return (
              <TabsContent key={t.value} value={t.value} className="mt-0">
                {loading ? (
                  <div className="flex justify-center py-20">
                    <Loader2 className="h-7 w-7 animate-spin text-accent" />
                  </div>
                ) : list.length === 0 ? (
                  <Card className="p-14 text-center border-dashed">
                    <div className="inline-flex h-14 w-14 rounded-2xl bg-muted items-center justify-center mb-4">
                      <Inbox className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-primary mb-1">Nothing here yet</h3>
                    <p className="text-sm text-muted-foreground">
                      {query ? "No posts match your search." : "Check back soon — new posts appear here automatically."}
                    </p>
                  </Card>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {list.map((p, idx) => {
                      const cat = CATEGORY_STYLES[p.category] ?? CATEGORY_STYLES.announcement;
                      const Icon = cat.icon;
                      const featured = idx === 0 && t.value === "all";
                      return (
                        <Card
                          key={p.id}
                          className={`group relative overflow-hidden border-border/60 shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-0.5 ${
                            featured ? "md:col-span-2" : ""
                          }`}
                        >
                          {/* decorative corner glow */}
                          <div className={`pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gradient-to-br ${cat.ring} blur-2xl`} />

                          {p.image_url && (
                            <div className={`overflow-hidden ${featured ? "h-64" : "h-44"}`}>
                              <img
                                src={p.image_url}
                                alt={p.title}
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition-smooth"
                              />
                            </div>
                          )}

                          <div className="p-6 relative">
                            <div className="flex items-center gap-2 mb-3 flex-wrap">
                              <Badge variant="outline" className={`capitalize gap-1 ${cat.badge}`}>
                                <Icon className="h-3 w-3" /> {cat.label}
                              </Badge>
                              <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {timeAgo(p.created_at)}
                              </span>
                              {featured && (
                                <Badge className="bg-gradient-gold text-accent-foreground border-0 ml-auto">
                                  <Sparkles className="h-3 w-3 mr-1" /> Latest
                                </Badge>
                              )}
                            </div>
                            <h3 className={`font-display font-bold text-primary mb-2 ${featured ? "text-2xl md:text-3xl" : "text-xl"}`}>
                              {p.title}
                            </h3>
                            <p className={`text-foreground/80 whitespace-pre-wrap leading-relaxed ${featured ? "" : "line-clamp-4"}`}>
                              {p.content}
                            </p>
                            {p.attachments?.length > 0 && (
                              <div className="mt-4 space-y-1.5">
                                {p.attachments.map((a, i) => {
                                  const url = supabase.storage.from("public-files").getPublicUrl(a.path).data.publicUrl;
                                  return (
                                    <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-accent hover:underline bg-muted/40 rounded px-3 py-2">
                                      <FileText className="h-4 w-4" />
                                      <span className="flex-1 truncate">{a.name}</span>
                                      <Download className="h-3.5 w-3.5" />
                                    </a>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      </section>
    </div>
  );
}
