import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Banknote, Plus, Trash2, Pencil, Download, Inbox, User, BookOpen } from "lucide-react";
import { toast } from "sonner";

interface Fee {
  id: string; course_id: string | null; student_id: string | null;
  term: string; school_year: string;
  amount: number; currency: string; description: string | null; document_path: string | null;
}
interface Course { id: string; title: string; }
interface Student { id: string; full_name: string; email: string; }

type Target = "course" | "student";

export default function FeesAdmin() {
  const [rows, setRows] = useState<Fee[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Fee | null>(null);
  const [target, setTarget] = useState<Target>("course");
  const [form, setForm] = useState({
    course_id: "", student_id: "",
    term: "Term 1", school_year: new Date().getFullYear().toString(),
    amount: 0, currency: "KSh", description: "", document_path: "",
  });
  const [file, setFile] = useState<File | null>(null);

  const load = async () => {
    setLoading(true);
    const [{ data: f }, { data: c }, { data: s }] = await Promise.all([
      supabase.from("fee_structures").select("*").order("created_at", { ascending: false }),
      supabase.from("courses").select("id, title").order("title"),
      supabase.from("profiles").select("id, full_name, email").order("full_name"),
    ]);
    setRows((f as Fee[]) ?? []);
    setCourses((c as Course[]) ?? []);
    setStudents((s as Student[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c.title])), [courses]);
  const studentMap = useMemo(() => new Map(students.map(s => [s.id, s.full_name || s.email])), [students]);

  const reset = () => {
    setEditing(null); setFile(null); setTarget("course");
    setForm({ course_id: "", student_id: "", term: "Term 1", school_year: new Date().getFullYear().toString(), amount: 0, currency: "KSh", description: "", document_path: "" });
  };
  const startEdit = (f: Fee) => {
    setEditing(f); setFile(null);
    setTarget(f.student_id ? "student" : "course");
    setForm({
      course_id: f.course_id ?? "", student_id: f.student_id ?? "",
      term: f.term, school_year: f.school_year, amount: Number(f.amount),
      currency: f.currency, description: f.description ?? "", document_path: f.document_path ?? "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (target === "course" && !form.course_id) return toast.error("Select a course");
    if (target === "student" && !form.student_id) return toast.error("Select a student");
    if (!form.amount) return toast.error("Amount required");

    let doc_path = form.document_path || null;
    if (file) {
      const folder = target === "course" ? form.course_id : form.student_id;
      const path = `${folder}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("fee-documents").upload(path, file);
      if (upErr) return toast.error(upErr.message);
      doc_path = path;
    }
    const payload: any = {
      course_id: target === "course" ? form.course_id : null,
      student_id: target === "student" ? form.student_id : null,
      term: form.term, school_year: form.school_year,
      amount: Number(form.amount), currency: form.currency,
      description: form.description || null, document_path: doc_path,
    };
    const { error } = editing
      ? await supabase.from("fee_structures").update(payload).eq("id", editing.id)
      : await supabase.from("fee_structures").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Updated" : "Sent"); setOpen(false); reset(); load();
  };
  const del = async (id: string) => {
    if (!confirm("Delete fee structure?")) return;
    const { error } = await supabase.from("fee_structures").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted"); load();
  };
  const download = async (path: string) => {
    const { data } = await supabase.storage.from("fee-documents").createSignedUrl(path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  return (
    <div className="container max-w-7xl py-8 animate-fade-in space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2"><Banknote className="h-7 w-7" /> Fee Structures</h1>
          <p className="text-sm text-muted-foreground mt-1">Send fee structures to an entire course or to a single student.</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" /> New fee</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit fee" : "Send fee structure"}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="mb-2 block">Send to</Label>
                <RadioGroup value={target} onValueChange={(v) => setTarget(v as Target)} className="grid grid-cols-2 gap-2">
                  <Label className={`flex items-center gap-2 border rounded-md p-3 cursor-pointer ${target === "course" ? "border-primary bg-primary/5" : ""}`}>
                    <RadioGroupItem value="course" /> <BookOpen className="h-4 w-4" /> Whole course
                  </Label>
                  <Label className={`flex items-center gap-2 border rounded-md p-3 cursor-pointer ${target === "student" ? "border-primary bg-primary/5" : ""}`}>
                    <RadioGroupItem value="student" /> <User className="h-4 w-4" /> Single student
                  </Label>
                </RadioGroup>
              </div>

              {target === "course" ? (
                <div><Label>Course</Label>
                  <Select value={form.course_id} onValueChange={(v) => setForm({ ...form, course_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
                    <SelectContent>{courses.map(c => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              ) : (
                <div><Label>Student</Label>
                  <Select value={form.student_id} onValueChange={(v) => setForm({ ...form, student_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {students.map(s => <SelectItem key={s.id} value={s.id}>{s.full_name || s.email} <span className="text-xs text-muted-foreground ml-1">{s.email}</span></SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div><Label>School year</Label><Input value={form.school_year} onChange={(e) => setForm({ ...form, school_year: e.target.value })} /></div>
                <div><Label>Term</Label><Input value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} /></div>
              </div>
              <div>
                <Label>Amount (KSh)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">KSh</span>
                  <Input type="number" className="pl-12" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                </div>
              </div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><Label>Document (PDF, optional)</Label><Input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
            </div>
            <DialogFooter><Button onClick={save}>{editing ? "Update" : "Send"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">{rows.length} fee structures</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Target</TableHead><TableHead className="hidden md:table-cell">Year / Term</TableHead>
              <TableHead>Amount</TableHead><TableHead className="hidden lg:table-cell">Description</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading ? Array.from({ length: 4 }).map((_, i) => <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
                : rows.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-12">
                    <Inbox className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">No fee structures</p>
                  </TableCell></TableRow>
                ) : rows.map(f => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {f.student_id ? <User className="h-4 w-4 text-accent" /> : <BookOpen className="h-4 w-4 text-primary" />}
                        <span>{f.student_id ? (studentMap.get(f.student_id) || "Student") : (courseMap.get(f.course_id || "") || "—")}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{f.school_year} • {f.term}</TableCell>
                    <TableCell className="font-bold">KSh {Number(f.amount).toLocaleString()}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground line-clamp-1">{f.description}</TableCell>
                    <TableCell className="text-right">
                      {f.document_path && <Button size="icon" variant="ghost" onClick={() => download(f.document_path!)}><Download className="h-4 w-4" /></Button>}
                      <Button size="icon" variant="ghost" onClick={() => startEdit(f)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => del(f.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
