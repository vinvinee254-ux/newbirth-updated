import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Inbox } from "lucide-react";

interface Ev { id: string; title: string; description: string | null; event_date: string; type: string; location: string | null; }

export default function MyCalendar() {
  const [rows, setRows] = useState<Ev[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("calendar_events").select("*").gte("event_date", new Date().toISOString()).order("event_date").limit(20);
      setRows((data as Ev[]) ?? []); setLoading(false);
    })();
  }, []);

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5" /> Upcoming Events</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {loading ? <div className="text-sm text-muted-foreground">Loading…</div>
          : rows.length === 0 ? <div className="text-center py-8 text-muted-foreground"><Inbox className="h-8 w-8 mx-auto mb-2" />Nothing coming up</div>
            : rows.map(e => (
              <div key={e.id} className="flex items-start gap-3 p-2 border rounded">
                <div className="text-center min-w-[48px]">
                  <div className="text-[10px] text-muted-foreground uppercase">{new Date(e.event_date).toLocaleString("en", { month: "short" })}</div>
                  <div className="text-xl font-bold leading-tight">{new Date(e.event_date).getDate()}</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{e.title}</span>
                    <Badge variant="outline" className="text-[10px]">{e.type}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">{new Date(e.event_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{e.location ? ` • ${e.location}` : ""}</div>
                </div>
              </div>
            ))}
      </CardContent>
    </Card>
  );
}
