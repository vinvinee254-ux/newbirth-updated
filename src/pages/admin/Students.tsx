import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { Search, Users, ChevronLeft, ChevronRight, Inbox, KeyRound } from "lucide-react";
import { toast } from "sonner";

interface Student {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  status: string;
  registration_date: string;
  enrollments?: number;
}

const PAGE = 10;

export default function Students() {
  const [rows, setRows] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [sort, setSort] = useState<"new" | "old" | "name">("new");
  const [page, setPage] = useState(0);

  const load = async () => {
    setLoading(true);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone, status, registration_date")
      .order("registration_date", { ascending: false });
    const { data: enrolls } = await supabase
      .from("student_enrollments")
      .select("student_id");
    const counts = new Map<string, number>();
    (enrolls ?? []).forEach((e: any) => counts.set(e.student_id, (counts.get(e.student_id) ?? 0) + 1));
    setRows(((profiles as Student[]) ?? []).map((s) => ({ ...s, enrollments: counts.get(s.id) ?? 0 })));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let r = rows;
    if (status !== "all") r = r.filter((s) => s.status === status);
    if (q.trim()) {
      const t = q.toLowerCase();
      r = r.filter((s) => s.full_name?.toLowerCase().includes(t) || s.email?.toLowerCase().includes(t));
    }
    if (sort === "new") r = [...r].sort((a, b) => +new Date(b.registration_date) - +new Date(a.registration_date));
    else if (sort === "old") r = [...r].sort((a, b) => +new Date(a.registration_date) - +new Date(b.registration_date));
    else r = [...r].sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email));
    return r;
  }, [rows, q, status, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const slice = filtered.slice(page * PAGE, page * PAGE + PAGE);
  useEffect(() => { setPage(0); }, [q, status, sort]);

  const toggleStatus = async (s: Student) => {
    const next = s.status === "active" ? "suspended" : "active";
    const { error } = await supabase.from("profiles").update({ status: next }).eq("id", s.id);
    if (error) return toast.error(error.message);
    toast.success(`Student ${next}`);
    load();
  };

  const sendReset = async (s: Student) => {
    const { error } = await supabase.auth.resetPasswordForEmail(s.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return toast.error(error.message);
    toast.success(`Password reset email sent to ${s.email}`);
  };

  return (
    <div className="container max-w-7xl py-8 space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
          <Users className="h-7 w-7" /> Students
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Manage student accounts, enrollments, and status.</p>
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <CardTitle className="text-base flex-1">{filtered.length} student{filtered.length !== 1 ? "s" : ""}</CardTitle>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search name or email…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8 h-9 w-56" />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as any)}>
              <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">Newest first</SelectItem>
                <SelectItem value="old">Oldest first</SelectItem>
                <SelectItem value="name">Name A–Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead className="hidden lg:table-cell">Phone</TableHead>
                  <TableHead className="hidden md:table-cell">Registered</TableHead>
                  <TableHead>Courses</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}><TableCell colSpan={7}><Skeleton className="h-6 w-full" /></TableCell></TableRow>
                )) : slice.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-12">
                    <Inbox className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No students found</p>
                  </TableCell></TableRow>
                ) : slice.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link to={`/admin/students/${s.id}`} className="font-medium hover:text-accent">
                        {s.full_name || "—"}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{s.email}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{s.phone || "—"}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{new Date(s.registration_date).toLocaleDateString()}</TableCell>
                    <TableCell><Badge variant="secondary">{s.enrollments ?? 0}</Badge></TableCell>
                    <TableCell>
                      <Badge variant={s.status === "active" ? "default" : "destructive"} className="capitalize">{s.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="sm" variant="ghost" onClick={() => sendReset(s)} title="Send password reset email">
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => toggleStatus(s)}>
                        {s.status === "active" ? "Suspend" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-end gap-2 p-3 border-t">
              <span className="text-xs text-muted-foreground">Page {page + 1} of {pages}</span>
              <Button size="icon" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
              <Button size="icon" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
