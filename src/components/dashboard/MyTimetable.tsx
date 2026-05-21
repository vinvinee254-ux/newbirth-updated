import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Inbox } from "lucide-react";

interface Slot { id: string; day_of_week: number; start_time: string; end_time: string; subject: string; room: string | null; instructor: string | null; }
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MyTimetable() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("timetable_slots").select("*").order("day_of_week").order("start_time");
      setSlots((data as Slot[]) ?? []); setLoading(false);
    })();
  }, []);

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" /> My Timetable</CardTitle></CardHeader>
      <CardContent>
        {loading ? <div className="text-sm text-muted-foreground">Loading…</div>
          : slots.length === 0 ? <div className="text-center py-8 text-muted-foreground"><Inbox className="h-8 w-8 mx-auto mb-2" />No timetable available</div>
            : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {DAYS.map((d, di) => {
                  const day = slots.filter(s => s.day_of_week === di);
                  if (day.length === 0) return null;
                  return (
                    <div key={di} className="border rounded-lg p-3">
                      <div className="font-semibold text-sm mb-2">{d}</div>
                      {day.map(s => (
                        <div key={s.id} className="text-xs py-1 border-t first:border-t-0">
                          <div className="text-muted-foreground">{s.start_time} – {s.end_time}</div>
                          <div className="font-medium">{s.subject}</div>
                          {(s.room || s.instructor) && <div className="text-muted-foreground">{s.room}{s.room && s.instructor ? " • " : ""}{s.instructor}</div>}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
      </CardContent>
    </Card>
  );
}
