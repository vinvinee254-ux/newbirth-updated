import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { UserCog, Plus, Trash2, Pencil, Search, Inbox, Eye, EyeOff, KeyRound } from "lucide-react";
import { toast } from "sonner";

interface Teacher {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  status: string;
  created_at: string;
}

export default function Teachers() {
  const [rows, setRows] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "" });

  const load = async () => {
    setLoading(true);
    // Fetch users with teacher role via user_roles join
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "teacher");
    const teacherIds = (roleData ?? []).map((r: any) => r.user_id);
    if (teacherIds.length === 0) { setRows([]); setLoading(false); return; }
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone, status, created_at")
      .in("id", teacherIds)
      .order("full_name");
    setRows((profiles as Teacher[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const t = q.toLowerCase();
    return rows.filter(r => r.full_name?.toLowerCase().includes(t) || r.email?.toLowerCase().includes(t));
  }, [rows, q]);

  const reset = () => {
    setEditing(null);
    setForm({ full_name: "", email: "", phone: "", password: "" });
    setShowPw(false);
  };

  const startEdit = (t: Teacher) => {
    setEditing(t);
    setForm({ full_name: t.full_name, email: t.email, phone: t.phone ?? "", password: "" });
    setOpen(true);
  };

  const save = async () => {
    if (!form.full_name.trim()) return toast.error("Full name required");
    if (!form.email.trim()) return toast.error("Email required");
    if (!editing && form.password.length < 8) return toast.error("Password must be at least 8 characters");
    setSaving(true);

    if (editing) {
      // Update profile
      const { error } = await supabase.from("profiles").update({
        full_name: form.full_name,
        phone: form.phone || null,
      }).eq("id", editing.id);
      if (error) { setSaving(false); return toast.error(error.message); }
      // Update password if provided
      if (form.password.length >= 8) {
        const { error: pwErr } = await supabase.auth.admin.updateUserById(editing.id, { password: form.password });
        if (pwErr) { setSaving(false); return toast.error("Profile saved but password update failed: " + pwErr.message); }
      }
      toast.success("Teacher updated");
    } else {
      // Create new teacher account via admin API
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: form.email,
        password: form.password,
        email_confirm: true,
        user_metadata: { full_name: form.full_name, phone: form.phone },
      });
      if (createErr || !created?.user) {
        setSaving(false);
        return toast.error(createErr?.message ?? "Failed to create teacher");
      }
      // Assign teacher role
      const { error: roleErr } = await supabase.from("user_roles").insert({
        user_id: created.user.id,
        role: "teacher",
      });
      if (roleErr) { setSaving(false); return toast.error("Teacher created but role assignment failed"); }
      toast.success("Teacher account created");
    }

    setSaving(false);
    setOpen(false);
    reset();
    load();
  };

  const del = async (t: Teacher) => {
    if (!confirm(`Delete teacher account for ${t.full_name}? This cannot be undone.`)) return;
    const { error } = await supabase.auth.admin.deleteUser(t.id);
    if (error) return toast.error(error.message);
    toast.success("Teacher account deleted");
    load();
  };

  const toggleStatus = async (t: Teacher) => {
    const next = t.status === "active" ? "suspended" : "active";
    await supabase.from("profiles").update({ status: next }).eq("id", t.id);
    load();
  };

  return (
    <div className="container max-w-7xl py-8 animate-fade-in space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
            <UserCog className="h-7 w-7" /> Teacher Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create and manage teacher accounts. Only admins can add or edit teachers.
          </p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-1" /> Add Teacher</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Teacher" : "Create Teacher Account"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input placeholder="Jane Mwangi" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <Label>Email Address</Label>
                <Input type="email" placeholder="teacher@newbirth.ac.ke" value={form.email} disabled={!!editing} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                {editing && <p className="text-xs text-muted-foreground mt-1">Email cannot be changed after creation.</p>}
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input placeholder="0712 345 678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <Label>{editing ? "New Password (leave blank to keep current)" : "Password"}</Label>
                <div className="relative">
                  <Input
                    type={showPw ? "text" : "password"}
                    placeholder={editing ? "Enter new password to change" : "Minimum 8 characters"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="pr-10"
                  />
                  <button type="button" onClick={() => setShowPw(v => !v)} className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground">
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Teacher will use this password to log in.</p>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={save} disabled={saving}>
                {saving ? "Saving…" : editing ? "Save Changes" : "Create Teacher"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search teachers…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{filtered.length} teacher{filtered.length !== 1 ? "s" : ""}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="hidden md:table-cell">Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5}><Skeleton className="h-6 w-full" /></TableCell>
                    </TableRow>
                  ))
                : filtered.length === 0
                ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <Inbox className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">No teachers found</p>
                    </TableCell>
                  </TableRow>
                )
                : filtered.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.full_name || "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{t.email}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{t.phone || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={t.status === "active" ? "default" : "secondary"}>
                        {t.status || "active"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="sm" variant="outline" onClick={() => toggleStatus(t)}>
                        {t.status === "active" ? "Suspend" : "Activate"}
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => startEdit(t)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => del(t)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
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
