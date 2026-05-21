import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Upload, FileText, Trash2, Users, User, Download, Loader2 } from "lucide-react";

interface Student { id: string; full_name: string; email: string; }
interface Doc { id: string; title: string; description: string | null; file_path: string; bucket: string; created_at: string; category?: string; student_id?: string; }

const CATEGORIES = ["announcement", "fee_structure", "timetable", "admission_letter", "document"] as const;

export default function Files() {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [personal, setPersonal] = useState<(Doc & { student?: Student })[]>([]);
  const [broadcast, setBroadcast] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);

  // form state
  const [pTitle, setPTitle] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pStudent, setPStudent] = useState("");
  const [pFile, setPFile] = useState<File | null>(null);
  const [pUploading, setPUploading] = useState(false);

  const [bTitle, setBTitle] = useState("");
  const [bDesc, setBDesc] = useState("");
  const [bCat, setBCat] = useState<typeof CATEGORIES[number]>("announcement");
  const [bFile, setBFile] = useState<File | null>(null);
  const [bUploading, setBUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    const [s, p, b] = await Promise.all([
      supabase.from("profiles").select("id,full_name,email").order("full_name"),
      supabase.from("student_documents").select("*").order("created_at", { ascending: false }),
      supabase.from("broadcast_documents").select("*").order("created_at", { ascending: false }),
    ]);
    setStudents((s.data as Student[]) ?? []);
    const studentMap = new Map(((s.data as Student[]) ?? []).map((x) => [x.id, x]));
    setPersonal(((p.data as Doc[]) ?? []).map((d) => ({ ...d, student: studentMap.get(d.student_id!) })));
    setBroadcast((b.data as Doc[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const uploadPersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pFile || !pStudent || !pTitle.trim()) return toast.error("Title, student and file are required");
    setPUploading(true);
    const path = `${pStudent}/${Date.now()}-${pFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const up = await supabase.storage.from("student-files").upload(path, pFile, { upsert: false });
    if (up.error) { setPUploading(false); return toast.error(up.error.message); }
    const ins = await supabase.from("student_documents").insert({
      student_id: pStudent, file_path: path, bucket: "student-files",
      title: pTitle.trim(), description: pDesc.trim() || null, uploaded_by: user!.id,
    });
    setPUploading(false);
    if (ins.error) return toast.error(ins.error.message);
    toast.success("Document sent to student");
    setPTitle(""); setPDesc(""); setPFile(null); setPStudent("");
    (document.getElementById("p-file") as HTMLInputElement | null)?.value && ((document.getElementById("p-file") as HTMLInputElement).value = "");
    load();
  };

  const uploadBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bFile || !bTitle.trim()) return toast.error("Title and file are required");
    setBUploading(true);
    const path = `${Date.now()}-${bFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const up = await supabase.storage.from("broadcast-files").upload(path, bFile, { upsert: false });
    if (up.error) { setBUploading(false); return toast.error(up.error.message); }
    const ins = await supabase.from("broadcast_documents").insert({
      file_path: path, bucket: "broadcast-files", title: bTitle.trim(),
      description: bDesc.trim() || null, category: bCat, uploaded_by: user!.id,
    });
    setBUploading(false);
    if (ins.error) return toast.error(ins.error.message);
    toast.success("Broadcast sent to all students");
    setBTitle(""); setBDesc(""); setBFile(null);
    (document.getElementById("b-file") as HTMLInputElement | null)?.value && ((document.getElementById("b-file") as HTMLInputElement).value = "");
    load();
  };

  const remove = async (table: "student_documents" | "broadcast_documents", id: string, bucket: string, path: string) => {
    if (!confirm("Delete this document permanently?")) return;
    await supabase.storage.from(bucket).remove([path]);
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    load();
  };

  const download = async (bucket: string, path: string) => {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
    if (error || !data) return toast.error("Could not get link");
    window.open(data.signedUrl, "_blank");
  };

  return (
    <div className="container max-w-6xl py-8 animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
          <FileText className="h-7 w-7" /> File Management
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Send PDFs and files to individual students or broadcast to everyone.</p>
      </div>

      <Tabs defaultValue="personal">
        <TabsList className="mb-6">
          <TabsTrigger value="personal" className="gap-2"><User className="h-4 w-4" /> Send to a Student</TabsTrigger>
          <TabsTrigger value="broadcast" className="gap-2"><Users className="h-4 w-4" /> Broadcast to All</TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          <Card className="p-6 mb-6 shadow-elegant">
            <form onSubmit={uploadPersonal} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Student</Label>
                  <Select value={pStudent} onValueChange={setPStudent}>
                    <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                    <SelectContent>
                      {students.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.full_name || s.email} — {s.email}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Title</Label>
                  <Input value={pTitle} onChange={(e) => setPTitle(e.target.value)} maxLength={150} required />
                </div>
              </div>
              <div>
                <Label>Description (optional)</Label>
                <Textarea rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} maxLength={500} />
              </div>
              <div>
                <Label>File (PDF, image, document)</Label>
                <Input id="p-file" type="file" onChange={(e) => setPFile(e.target.files?.[0] ?? null)} required />
              </div>
              <Button type="submit" variant="hero" disabled={pUploading}>
                {pUploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading…</> : <><Upload className="h-4 w-4 mr-2" /> Send to Student</>}
              </Button>
            </form>
          </Card>

          <h2 className="font-display text-lg font-bold text-primary mb-3">Sent Documents</h2>
          {loading ? <p className="text-muted-foreground text-sm">Loading…</p> : personal.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground border-dashed">No personal documents sent yet.</Card>
          ) : (
            <Card className="divide-y">
              {personal.map((d) => (
                <div key={d.id} className="p-4 flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-primary truncate">{d.title}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      → {d.student?.full_name || d.student?.email || "Unknown"} · {new Date(d.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => download(d.bucket, d.file_path)}><Download className="h-4 w-4" /></Button>
                  <Button size="sm" variant="outline" onClick={() => remove("student_documents", d.id, d.bucket, d.file_path)} className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="broadcast">
          <Card className="p-6 mb-6 shadow-elegant">
            <form onSubmit={uploadBroadcast} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Title</Label>
                  <Input value={bTitle} onChange={(e) => setBTitle(e.target.value)} maxLength={150} required />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={bCat} onValueChange={(v) => setBCat(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>{c.replace("_", " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Description (optional)</Label>
                <Textarea rows={2} value={bDesc} onChange={(e) => setBDesc(e.target.value)} maxLength={500} />
              </div>
              <div>
                <Label>File</Label>
                <Input id="b-file" type="file" onChange={(e) => setBFile(e.target.files?.[0] ?? null)} required />
              </div>
              <Button type="submit" variant="hero" disabled={bUploading}>
                {bUploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading…</> : <><Upload className="h-4 w-4 mr-2" /> Broadcast to All Students</>}
              </Button>
            </form>
          </Card>

          <h2 className="font-display text-lg font-bold text-primary mb-3">Broadcast Documents</h2>
          {loading ? <p className="text-muted-foreground text-sm">Loading…</p> : broadcast.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground border-dashed">No broadcast documents yet.</Card>
          ) : (
            <Card className="divide-y">
              {broadcast.map((d) => (
                <div key={d.id} className="p-4 flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-primary truncate">{d.title}</span>
                      <Badge variant="outline" className="text-[10px] capitalize">{d.category}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleDateString()}</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => download(d.bucket, d.file_path)}><Download className="h-4 w-4" /></Button>
                  <Button size="sm" variant="outline" onClick={() => remove("broadcast_documents", d.id, d.bucket, d.file_path)} className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
