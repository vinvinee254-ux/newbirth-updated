import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, Plus, Trash2, Inbox } from "lucide-react";
import { toast } from "sonner";

interface Slot { id: string; course_id: string; day_of_week: number; start_time: string; end_time: string; subject: string; room: string | null; instructor: string | null; }
interface Course { id: string; title: string; }
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function TimetablesAdmin() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ day_of_week: 1, start_time: "08:00", end_time: "10:00", subject: "", room: "", instructor: "" });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("courses").select("id, title").order("title");
      setCourses((data as Course[]) ?? []);
      if (data?.[0]) setSelectedCourse(data[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!selectedCourse) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase.from("timetable_slots").select("*").eq("course_id", selectedCourse).order("day_of_week").order("start_time");
      setSlots((data as Slot[]) ?? []);
      setLoading(false);
    })();
  }, [selectedCourse]);

  const reload = async () => {
    const { data } = await supabase.from("timetable_slots").select("*").eq("course_id", selectedCourse).order("day_of_week").order("start_time");
    setSlots((data as Slot[]) ?? []);
  };

  const save = async () => {
    if (!selectedCourse || !form.subject) return toast.error("Select course and subject");
    const { error } = await supabase.from("timetable_slots").insert({ course_id: selectedCourse, ...form });
    if (error) return toast.error(error.message);
    toast.success("Slot added"); setOpen(false);
    setForm({ day_of_week: 1, start_time: "08:00", end_time: "10:00", subject: "", room: "", instructor: "" });
    reload();
  };
  const del = async (id: string) => {
    if (!confirm("Delete slot?")) return;
    const { error } = await supabase.from("timetable_slots").delete().eq("id", id);
    if (error) return toast.error(error.message);
    reload();
  };

  return (
    <div className="container max-w-7xl py-8 animate-fade-in space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2"><Clock className="h-7 w-7" /> Timetables</h1>
          <p className="text-sm text-muted-foreground mt-1">Build weekly schedules per course.</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-64"><SelectValue placeholder="Select course" /></SelectTrigger>
            <SelectContent>{courses.map(c => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}</SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button disabled={!selectedCourse}><Plus className="h-4 w-4 mr-1" /> Add slot</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add timetable slot</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Day</Label>
                  <Select value={String(form.day_of_week)} onValueChange={(v) => setForm({ ...form, day_of_week: Number(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{DAYS.map((d, i) => <SelectItem key={i} value={String(i)}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Start</Label><Input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></div>
                  <div><Label>End</Label><Input type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} /></div>
                </div>
                <div><Label>Subject</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Room</Label><Input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div>
                  <div><Label>Instructor</Label><Input value={form.instructor} onChange={(e) => setForm({ ...form, instructor: e.target.value })} /></div>
                </div>
              </div>
              <DialogFooter><Button onClick={save}>Add</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {!selectedCourse ? <Card><CardContent className="py-12 text-center text-muted-foreground">Select a course first</CardContent></Card>
        : loading ? <Skeleton className="h-64" />
          : slots.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">
              <Inbox className="h-8 w-8 mx-auto mb-2" /> No slots yet for this course
            </CardContent></Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {DAYS.map((dayName, di) => {
                const day = slots.filter(s => s.day_of_week === di);
                if (day.length === 0) return null;
                return (
                  <Card key={di}>
                    <CardHeader className="pb-2"><CardTitle className="text-base">{dayName}</CardTitle></CardHeader>
                    <CardContent className="space-y-2">
                      {day.map(s => (
                        <div key={s.id} className="p-2 border rounded flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs text-muted-foreground">{s.start_time} – {s.end_time}</div>
                            <div className="font-medium truncate">{s.subject}</div>
                            {(s.room || s.instructor) && <div className="text-xs text-muted-foreground truncate">{s.room}{s.room && s.instructor ? " • " : ""}{s.instructor}</div>}
                          </div>
                          <Button size="icon" variant="ghost" onClick={() => del(s.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
    </div>
  );
}
