import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, Plus, Trash2, Pencil, Star, Inbox } from "lucide-react";
import { toast } from "sonner";

interface Ev { id: string; title: string; description: string | null; event_date: string; image_url: string | null; featured: boolean; }

export default function EventsAdmin() {
  const [rows, setRows] = useState<Ev[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Ev | null>(null);
  const [form, setForm] = useState({ title: "", description: "", event_date: "", image_url: "", featured: false });

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("institute_events").select("*").order("event_date", { ascending: false });
    setRows((data as Ev[]) ?? []); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const reset = () => { setEditing(null); setForm({ title: "", description: "", event_date: "", image_url: "", featured: false }); };
  const startEdit = (e: Ev) => { setEditing(e); setForm({ title: e.title, description: e.description ?? "", event_date: e.event_date.slice(0, 16), image_url: e.image_url ?? "", featured: e.featured }); setOpen(true); };
  const save = async () => {
    if (!form.title || !form.event_date) return toast.error("Title and date required");
    const payload: any = { ...form, event_date: new Date(form.event_date).toISOString() };
    const { error } = editing
      ? await supabase.from("institute_events").update(payload).eq("id", editing.id)
      : await supabase.from("institute_events").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Updated" : "Created"); setOpen(false); reset(); load();
  };
  const del = async (id: string) => {
    if (!confirm("Delete event?")) return;
    const { error } = await supabase.from("institute_events").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted"); load();
  };

  return (
    <div className="container max-w-6xl py-8 animate-fade-in space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2"><CalendarDays className="h-7 w-7" /> Institute Events</h1>
          <p className="text-sm text-muted-foreground mt-1">Public-facing events shown on the homepage.</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" /> New event</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit event" : "New event"}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><Label>Date</Label><Input type="datetime-local" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /></div>
              <div><Label>Image URL (optional)</Label><Input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
              <div className="flex items-center gap-2"><Switch checked={form.featured} onCheckedChange={(v) => setForm({ ...form, featured: v })} /><Label>Featured on homepage</Label></div>
            </div>
            <DialogFooter><Button onClick={save}>{editing ? "Update" : "Create"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">{rows.length} events</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {loading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20" />)
            : rows.length === 0 ? <div className="text-center py-12 text-muted-foreground"><Inbox className="h-8 w-8 mx-auto mb-2" />No events yet</div>
              : rows.map(e => (
                <div key={e.id} className="flex items-center gap-3 p-3 border rounded-lg">
                  {e.image_url && <img src={e.image_url} className="h-14 w-14 rounded object-cover" alt="" />}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium flex items-center gap-2">{e.title} {e.featured && <Star className="h-4 w-4 text-accent fill-accent" />}</div>
                    <div className="text-xs text-muted-foreground">{new Date(e.event_date).toLocaleString()}</div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => startEdit(e)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => del(e.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              ))}
        </CardContent>
      </Card>
    </div>
  );
}
