import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Award, Plus, Trash2, Pencil, Download, Search, Inbox } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Grade {
  id: string; student_id: string; course_id: string | null;
  school_year: string; term: string;
  subject_code: string; subject_title: string;
  grade: string; units: number;
}
interface Student { id: string; full_name: string; email: string; }

export default function GradesAdmin() {
  const [rows, setRows] = useState<Grade[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [studentFilter, setStudentFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Grade | null>(null);
  const [form, setForm] = useState({
    student_id: "", school_year: new Date().getFullYear().toString(), term: "Term 1",
    subject_code: "", subject_title: "", grade: "", units: 3,
  });

  const load = async () => {
    setLoading(true);
    const [{ data: g }, { data: s }] = await Promise.all([
      supabase.from("grades").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id, full_name, email").order("full_name"),
    ]);
    setRows((g as Grade[]) ?? []); setStudents((s as Student[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const studentMap = useMemo(() => new Map(students.map(s => [s.id, s])), [students]);
  const filtered = useMemo(() => {
    let r = rows;
    if (studentFilter !== "all") r = r.filter(g => g.student_id === studentFilter);
    if (q.trim()) {
      const t = q.toLowerCase();
      r = r.filter(g => g.subject_title.toLowerCase().includes(t) || g.subject_code.toLowerCase().includes(t)
        || studentMap.get(g.student_id)?.full_name?.toLowerCase().includes(t));
    }
    return r;
  }, [rows, q, studentFilter, studentMap]);

  const reset = () => { setEditing(null); setForm({ student_id: "", school_year: new Date().getFullYear().toString(), term: "Term 1", subject_code: "", subject_title: "", grade: "", units: 3 }); };
  const startEdit = (g: Grade) => { setEditing(g); setForm({ student_id: g.student_id, school_year: g.school_year, term: g.term, subject_code: g.subject_code, subject_title: g.subject_title, grade: g.grade, units: Number(g.units) }); setOpen(true); };

  const save = async () => {
    if (!form.student_id || !form.subject_title || !form.grade) return toast.error("Student, subject and grade required");
    const payload: any = { ...form, units: Number(form.units) };
    const { error } = editing
      ? await supabase.from("grades").update(payload).eq("id", editing.id)
      : await supabase.from("grades").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Updated" : "Added");
    setOpen(false); reset(); load();
  };
  const del = async (id: string) => {
    if (!confirm("Delete grade?")) return;
    const { error } = await supabase.from("grades").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted"); load();
  };

  const exportPdf = (studentId?: string) => {
    const list = studentId ? rows.filter(r => r.student_id === studentId) : filtered;
    if (list.length === 0) return toast.error("Nothing to export");
    const doc = new jsPDF();
    doc.setFontSize(16); doc.text("Newbirth Institute — Academic Report", 14, 16);
    if (studentId) { const s = studentMap.get(studentId); doc.setFontSize(11); doc.text(`Student: ${s?.full_name ?? ""} (${s?.email ?? ""})`, 14, 24); }
    autoTable(doc, {
      startY: studentId ? 30 : 22,
      head: [["Year", "Term", "Code", "Subject", "Grade", "Units"]],
      body: list.map(r => [r.school_year, r.term, r.subject_code, r.subject_title, r.grade, String(r.units)]),
    });
    doc.save(`grades-${Date.now()}.pdf`);
  };

  return (
    <div className="container max-w-7xl py-8 animate-fade-in space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2"><Award className="h-7 w-7" /> Grades</h1>
          <p className="text-sm text-muted-foreground mt-1">Record, edit and export student results.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => exportPdf()}><Download className="h-4 w-4 mr-1" /> Export PDF</Button>
          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" /> Add grade</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editing ? "Edit grade" : "Add grade"}</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Student</Label>
                  <Select value={form.student_id} onValueChange={(v) => setForm({ ...form, student_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                    <SelectContent>{students.map(s => <SelectItem key={s.id} value={s.id}>{s.full_name || s.email}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>School year</Label><Input value={form.school_year} onChange={(e) => setForm({ ...form, school_year: e.target.value })} /></div>
                  <div><Label>Term</Label><Input value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Subject code</Label><Input value={form.subject_code} onChange={(e) => setForm({ ...form, subject_code: e.target.value })} /></div>
                  <div><Label>Units</Label><Input type="number" value={form.units} onChange={(e) => setForm({ ...form, units: Number(e.target.value) })} /></div>
                </div>
                <div><Label>Subject title</Label><Input value={form.subject_title} onChange={(e) => setForm({ ...form, subject_title: e.target.value })} /></div>
                <div><Label>Grade</Label><Input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="A, B+, 85%, etc" /></div>
              </div>
              <DialogFooter><Button onClick={save}>{editing ? "Update" : "Add"}</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center gap-3">
          <CardTitle className="text-base flex-1">{filtered.length} grade entries</CardTitle>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8 h-9 w-56" placeholder="Search subject/student…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={studentFilter} onValueChange={setStudentFilter}>
              <SelectTrigger className="h-9 w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All students</SelectItem>
                {students.map(s => <SelectItem key={s.id} value={s.id}>{s.full_name || s.email}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead className="hidden md:table-cell">Year / Term</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead className="hidden lg:table-cell">Units</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? Array.from({ length: 4 }).map((_, i) => <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
                : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-12">
                    <Inbox className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">No grades</p>
                  </TableCell></TableRow>
                ) : filtered.map(g => (
                  <TableRow key={g.id}>
                    <TableCell className="font-medium">{studentMap.get(g.student_id)?.full_name || g.student_id.slice(0, 8)}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{g.school_year} • {g.term}</TableCell>
                    <TableCell><div className="text-xs text-muted-foreground">{g.subject_code}</div>{g.subject_title}</TableCell>
                    <TableCell><span className="font-bold">{g.grade}</span></TableCell>
                    <TableCell className="hidden lg:table-cell">{g.units}</TableCell>
                    <TableCell className="text-right">
                      <Button size="icon" variant="ghost" onClick={() => exportPdf(g.student_id)}><Download className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => startEdit(g)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => del(g.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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
