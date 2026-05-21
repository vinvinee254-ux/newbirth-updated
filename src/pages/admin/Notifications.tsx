import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Bell, UserPlus, FileText, Megaphone, Inbox, CheckCheck } from "lucide-react";
import { toast } from "sonner";

interface Notif {
  id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
}

const TYPE_META: Record<string, { icon: any; color: string; label: string }> = {
  signup: { icon: UserPlus, color: "text-blue-600 bg-blue-500/10", label: "Signup" },
  application: { icon: FileText, color: "text-purple-600 bg-purple-500/10", label: "Application" },
  announcement: { icon: Megaphone, color: "text-emerald-600 bg-emerald-500/10", label: "Announcement" },
};

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleString();
}

export default function Notifications() {
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("admin_notifications").select("*").order("created_at", { ascending: false }).limit(200);
    setItems((data as Notif[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("admin-notifs-page")
      .on("postgres_changes", { event: "*", schema: "public", table: "admin_notifications" }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = useMemo(
    () => filter === "all" ? items : items.filter((i) => i.type === filter),
    [items, filter]
  );

  const open = async (n: Notif) => {
    if (!n.read) await supabase.from("admin_notifications").update({ read: true }).eq("id", n.id);
    if (n.link) navigate(n.link);
  };

  const markAll = async () => {
    const { error } = await supabase.from("admin_notifications").update({ read: true }).eq("read", false);
    if (error) return toast.error(error.message);
    toast.success("All notifications marked as read");
    load();
  };

  return (
    <div className="container max-w-4xl py-8 space-y-6 animate-fade-in">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
            <Bell className="h-7 w-7" /> Notifications
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Live activity from across the platform.</p>
        </div>
        <div className="flex gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="signup">Signups</SelectItem>
              <SelectItem value="application">Applications</SelectItem>
              <SelectItem value="announcement">Announcements</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={markAll} className="gap-2">
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">{filtered.length} notification{filtered.length !== 1 ? "s" : ""}</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="divide-y border-t">
            {loading ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-4"><Skeleton className="h-10 w-full" /></div>
            )) : filtered.length === 0 ? (
              <div className="p-12 text-center">
                <Inbox className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No notifications</p>
              </div>
            ) : filtered.map((n) => {
              const meta = TYPE_META[n.type] ?? TYPE_META.announcement;
              const Icon = meta.icon;
              return (
                <button
                  key={n.id}
                  onClick={() => open(n)}
                  className="w-full text-left p-4 hover:bg-muted/40 transition flex items-start gap-3"
                >
                  <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${meta.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">{n.title}</span>
                      {!n.read && <span className="h-2 w-2 rounded-full bg-accent shrink-0" />}
                      <Badge variant="outline" className="text-[10px] capitalize ml-auto">{meta.label}</Badge>
                    </div>
                    {n.message && <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>}
                    <span className="text-[10px] text-muted-foreground">{timeAgo(n.created_at)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
