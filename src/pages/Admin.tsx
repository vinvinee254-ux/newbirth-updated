import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useDepartments } from "@/hooks/useDepartments";
import { ICONS, ICON_OPTIONS, COLOR_OPTIONS } from "@/lib/courses";
import { Pencil, Trash2, Plus, X, BookOpen, Megaphone, Upload, FileText, Sparkles, Loader2 } from "lucide-react";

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

const postSchema = z.object({
  title: z.string().trim().min(3, "Title too short").max(150),
  content: z.string().trim().min(5, "Content too short").max(5000),
  category: z.enum(["announcement", "academic", "event"]),
  image_url: z.string().trim().url("Invalid URL").max(500).optional().or(z.literal("")),
});

const emptyPost = { title: "", content: "", category: "announcement" as const, image_url: "", featured: false, attachments: [] as Attachment[] };

// Legacy export kept for backwards-compatibility — new admin uses /admin/* nested routes.
export default function Admin() {
  return <PostsAdmin />;
}

/* ============== POSTS ============== */
export function PostsAdmin() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [form, setForm] = useState(emptyPost);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [attachFile, setAttachFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("posts").select("*").order("featured", { ascending: false }).order("created_at", { ascending: false });
    setPosts(((data ?? []) as any[]).map((p) => ({
      ...p,
      attachments: Array.isArray(p.attachments) ? (p.attachments as Attachment[]) : [],
    })) as Post[]);
  };
  useEffect(() => { load(); }, []);

  const uploadToPublic = async (file: File): Promise<{ path: string; url: string } | null> => {
    const path = `posts/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const up = await supabase.storage.from("public-files").upload(path, file, { upsert: false });
    if (up.error) { toast.error(up.error.message); return null; }
    const { data } = supabase.storage.from("public-files").getPublicUrl(path);
    return { path, url: data.publicUrl };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = postSchema.safeParse(form);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setUploading(true);

    let image_url = form.image_url || null;
    if (imageFile) {
      const u = await uploadToPublic(imageFile);
      if (!u) { setUploading(false); return; }
      image_url = u.url;
    }
    let attachments = [...form.attachments];
    if (attachFile) {
      const u = await uploadToPublic(attachFile);
      if (!u) { setUploading(false); return; }
      attachments.push({ path: u.path, name: attachFile.name, type: attachFile.type });
    }

    const payload = {
      title: parsed.data.title!, content: parsed.data.content!, category: parsed.data.category!,
      image_url, attachments: attachments as any, featured: form.featured, author_id: user!.id,
    };
    const res = editingId
      ? await supabase.from("posts").update(payload).eq("id", editingId)
      : await supabase.from("posts").insert(payload);
    setUploading(false);
    if (res.error) return toast.error(res.error.message);
    toast.success(editingId ? "Post updated" : "Post published");
    setForm(emptyPost); setEditingId(null); setShowForm(false);
    setImageFile(null); setAttachFile(null);
    load();
  };

  const edit = (p: Post) => {
    setForm({
      title: p.title, content: p.content, category: p.category as any,
      image_url: p.image_url ?? "", featured: p.featured, attachments: p.attachments ?? [],
    });
    setEditingId(p.id); setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Post deleted");
    load();
  };

  const removeAttachment = (idx: number) => {
    setForm({ ...form, attachments: form.attachments.filter((_, i) => i !== idx) });
  };

  return (
    <>
      <div className="flex justify-end mb-6">
        <Button variant="hero" onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(emptyPost); setImageFile(null); setAttachFile(null); }}>
          {showForm ? <><X className="h-4 w-4" /> Cancel</> : <><Plus className="h-4 w-4" /> New Post</>}
        </Button>
      </div>

      {showForm && (
        <Card className="p-6 mb-8 shadow-elegant">
          <h2 className="font-display text-xl font-bold text-primary mb-4">{editingId ? "Edit Post" : "New Post"}</h2>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Label>Title</Label>
                <Input maxLength={150} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="announcement">📢 Announcement</SelectItem>
                    <SelectItem value="academic">📚 Academic Update</SelectItem>
                    <SelectItem value="event">📅 Event</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
              <Sparkles className="h-4 w-4 text-accent" />
              <div className="flex-1">
                <Label htmlFor="featured" className="cursor-pointer">Featured post</Label>
                <p className="text-xs text-muted-foreground">Featured posts appear first on home & dashboard.</p>
              </div>
              <Switch id="featured" checked={form.featured} onCheckedChange={(v) => setForm({ ...form, featured: v })} />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Cover image (upload or URL)</Label>
                <Input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
                <Input maxLength={500} placeholder="…or paste image URL" className="mt-2" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
              </div>
              <div>
                <Label>Attach a file (PDF, document, image)</Label>
                <Input type="file" onChange={(e) => setAttachFile(e.target.files?.[0] ?? null)} />
                {form.attachments.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {form.attachments.map((a, i) => (
                      <li key={i} className="flex items-center justify-between gap-2 text-xs bg-muted/40 rounded px-2 py-1">
                        <span className="flex items-center gap-1 truncate"><FileText className="h-3 w-3" /> {a.name}</span>
                        <button type="button" onClick={() => removeAttachment(i)} className="text-destructive"><X className="h-3 w-3" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div>
              <Label>Content</Label>
              <Textarea rows={6} maxLength={5000} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <Button type="submit" variant="hero" disabled={uploading}>
              {uploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Publishing…</> : (editingId ? "Update Post" : <><Upload className="h-4 w-4 mr-2" /> Publish Post</>)}
            </Button>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        {posts.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">No posts yet. Create your first post above.</Card>
        ) : posts.map((p) => (
          <Card key={p.id} className="p-5 flex flex-col md:flex-row md:items-start gap-4 shadow-card">
            {p.image_url && <img src={p.image_url} alt="" className="w-full md:w-32 h-32 object-cover rounded-lg" loading="lazy" />}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Badge variant="secondary" className="capitalize bg-accent/15 text-accent-foreground">{p.category}</Badge>
                {p.featured && <Badge className="bg-gradient-gold text-accent-foreground border-0"><Sparkles className="h-3 w-3 mr-1" /> Featured</Badge>}
                {p.attachments?.length > 0 && <Badge variant="outline" className="gap-1"><FileText className="h-3 w-3" /> {p.attachments.length}</Badge>}
                <span className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-primary truncate">{p.title}</h3>
              <p className="text-sm text-muted-foreground line-clamp-2">{p.content}</p>
            </div>
            <div className="flex md:flex-col gap-2">
              <Button size="sm" variant="outline" onClick={() => edit(p)}><Pencil className="h-4 w-4" /></Button>
              <Button size="sm" variant="outline" onClick={() => remove(p.id)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

/* ============== COURSES ============== */
const deptSchema = z.object({
  name: z.string().trim().min(2).max(150),
  icon_key: z.string().min(1),
  color: z.string().min(1),
  sort_order: z.number().int().min(0).max(999),
});

export function CoursesAdmin() {
  const { departments, reload } = useDepartments();
  const [editingDept, setEditingDept] = useState<string | null>(null);
  const [deptForm, setDeptForm] = useState({ name: "", icon_key: "BookOpen", color: COLOR_OPTIONS[3], sort_order: 99 });
  const [showDeptForm, setShowDeptForm] = useState(false);
  const [newCourseTitle, setNewCourseTitle] = useState<Record<string, string>>({});

  const saveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = deptSchema.safeParse(deptForm);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    const payload = { name: parsed.data.name, icon_key: parsed.data.icon_key, color: parsed.data.color, sort_order: parsed.data.sort_order };
    const res = editingDept
      ? await supabase.from("departments").update(payload).eq("id", editingDept)
      : await supabase.from("departments").insert(payload);
    if (res.error) return toast.error(res.error.message);
    toast.success(editingDept ? "Department updated" : "Department added");
    setDeptForm({ name: "", icon_key: "BookOpen", color: COLOR_OPTIONS[3], sort_order: 99 });
    setEditingDept(null); setShowDeptForm(false);
    reload();
  };

  const editDept = (d: typeof departments[number]) => {
    setDeptForm({ name: d.name, icon_key: d.icon_key, color: d.color, sort_order: d.sort_order });
    setEditingDept(d.id); setShowDeptForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const removeDept = async (id: string) => {
    if (!confirm("Delete this department and all its courses?")) return;
    const { error } = await supabase.from("departments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Department deleted"); reload();
  };

  const addCourse = async (departmentId: string) => {
    const title = (newCourseTitle[departmentId] || "").trim();
    if (title.length < 2) return toast.error("Course title required");
    const { error } = await supabase.from("courses").insert({ department_id: departmentId, title, sort_order: 99 });
    if (error) return toast.error(error.message);
    toast.success("Course added");
    setNewCourseTitle((s) => ({ ...s, [departmentId]: "" }));
    reload();
  };

  const renameCourse = async (id: string, current: string) => {
    const next = prompt("Edit course title", current)?.trim();
    if (!next || next === current) return;
    const { error } = await supabase.from("courses").update({ title: next }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Course updated"); reload();
  };

  const removeCourse = async (id: string) => {
    if (!confirm("Delete this course?")) return;
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Course deleted"); reload();
  };

  return (
    <>
      <div className="flex justify-end mb-6">
        <Button variant="hero" onClick={() => { setShowDeptForm(!showDeptForm); setEditingDept(null); setDeptForm({ name: "", icon_key: "BookOpen", color: COLOR_OPTIONS[3], sort_order: 99 }); }}>
          {showDeptForm ? <><X className="h-4 w-4" /> Cancel</> : <><Plus className="h-4 w-4" /> New Department</>}
        </Button>
      </div>

      {showDeptForm && (
        <Card className="p-6 mb-8 shadow-elegant">
          <h2 className="font-display text-xl font-bold text-primary mb-4">{editingDept ? "Edit Department" : "New Department"}</h2>
          <form onSubmit={saveDept} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label>Name</Label>
                <Input maxLength={150} required value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
              </div>
              <div>
                <Label>Icon</Label>
                <Select value={deptForm.icon_key} onValueChange={(v) => setDeptForm({ ...deptForm, icon_key: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ICON_OPTIONS.map((k) => {
                      const I = ICONS[k];
                      return <SelectItem key={k} value={k}><span className="flex items-center gap-2"><I className="h-4 w-4" /> {k}</span></SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Color Gradient</Label>
                <Select value={deptForm.color} onValueChange={(v) => setDeptForm({ ...deptForm, color: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COLOR_OPTIONS.map((c) => (
                      <SelectItem key={c} value={c}>
                        <span className="flex items-center gap-2">
                          <span className={`inline-block h-4 w-4 rounded bg-gradient-to-br ${c}`} /> {c.replace("from-", "").replace(" to-", " → ")}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Sort Order</Label>
                <Input type="number" min={0} max={999} value={deptForm.sort_order} onChange={(e) => setDeptForm({ ...deptForm, sort_order: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <Button type="submit" variant="hero">{editingDept ? "Update Department" : "Add Department"}</Button>
          </form>
        </Card>
      )}

      <div className="space-y-5">
        {departments.map((d) => {
          const Icon = ICONS[d.icon_key] ?? ICONS.BookOpen;
          return (
            <Card key={d.id} className="p-6 shadow-card">
              <div className="flex items-start gap-4 mb-4 pb-4 border-b border-border">
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${d.color} text-white shadow-md`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display text-lg font-bold text-primary">{d.name}</h3>
                  <p className="text-xs text-muted-foreground">{d.courses.length} courses · sort {d.sort_order}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => editDept(d)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="outline" onClick={() => removeDept(d.id)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>

              <ul className="space-y-2 mb-4">
                {d.courses.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 text-sm bg-muted/40 rounded px-3 py-2">
                    <span className="truncate">{c.title}</span>
                    <div className="flex gap-1 shrink-0">
                      <Button size="sm" variant="ghost" onClick={() => renameCourse(c.id, c.title)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => removeCourse(c.id)} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2">
                <Input
                  placeholder="Add a new course…"
                  value={newCourseTitle[d.id] || ""}
                  onChange={(e) => setNewCourseTitle((s) => ({ ...s, [d.id]: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCourse(d.id); } }}
                />
                <Button variant="outline" onClick={() => addCourse(d.id)}><Plus className="h-4 w-4" /></Button>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
