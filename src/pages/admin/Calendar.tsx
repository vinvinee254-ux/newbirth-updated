import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar as CalIcon, Plus, Trash2, Pencil, Inbox } from "lucide-react";
import { toast } from "sonner";

interface Ev {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  end_date: string | null;
  type: string;
  location: string | null;
}

const TYPES = ["event", "academic", "holiday", "exam", "deadline"];
const typeColor: Record<string, string> = {
  event: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  academic: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  holiday: "bg-green-500/10 text-green-700 dark:text-green-300",
  exam: "bg-red-500/10 text-red-700 dark:text-red-300",
  deadline: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
};

export default function CalendarAdmin() {
  const [rows, setRows] = useState<Ev[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Ev | null>(null);
  const [form, setForm] = useState({ title: "", description: "", event_date: "", end_date: "", type: "event", location: "" });

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("calendar_events").select("*").order("event_date", { ascending: true });
    setRows((data as Ev[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const reset = () => { setForm({ title: "", description: "", event_date: "", end_date: "", type: "event", location: "" }); setEditing(null); };
  const startEdit = (e: Ev) => {
    setEditing(e);
    setForm({
      title: e.title, description: e.description ?? "",
      event_date: e.event_date.slice(0, 16), end_date: e.end_date?.slice(0, 16) ?? "",
      type: e.type, location: e.location ?? "",
    });
    setOpen(true);
  };
  const save = async () => {
    if (!form.title.trim() || !form.event_date) return toast.error("Title and date required");
    const payload: any = {
      title: form.title.trim(), description: form.description || null,
      event_date: new Date(form.event_date).toISOString(),
      end_date: form.end_date ? new Date(form.end_date).toISOString() : null,
      type: form.type, location: form.location || null,
    };
    const { error } = editing
      ? await supabase.from("calendar_events").update(payload).eq("id", editing.id)
      : await supabase.from("calendar_events").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Updated" : "Created");
    setOpen(false); reset(); load();
  };
  const del = async (id: string) => {
    if (!confirm("Delete event?")) return;
    const { error } = await supabase.from("calendar_events").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted"); load();
  };

  return (
    <div className="container max-w-6xl py-8 animate-fade-in space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
            <CalIcon className="h-7 w-7" /> Calendar
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Schedule academic events, exams, deadlines and holidays.</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" /> New event</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit event" : "New event"}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Start</Label><Input type="datetime-local" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /></div>
                <div><Label>End (optional)</Label><Input type="datetime-local" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Type</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              </div>
            </div>
            <DialogFooter><Button onClick={save}>{editing ? "Update" : "Create"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Upcoming & past events</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {loading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
            : rows.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Inbox className="h-8 w-8 mx-auto mb-2" /> No events yet
              </div>
            ) : rows.map((e) => (
              <div key={e.id} className="flex items-start gap-4 p-3 border rounded-lg hover:bg-muted/30">
                <div className="text-center min-w-[60px]">
                  <div className="text-xs text-muted-foreground uppercase">{new Date(e.event_date).toLocaleString("en", { month: "short" })}</div>
                  <div className="text-2xl font-bold">{new Date(e.event_date).getDate()}</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">{e.title}</span>
                    <Badge className={typeColor[e.type] ?? ""}>{e.type}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {new Date(e.event_date).toLocaleString()}{e.location ? ` • ${e.location}` : ""}
                  </div>
                  {e.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{e.description}</p>}
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" onClick={() => startEdit(e)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => del(e.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}
