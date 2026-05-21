import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { FileText, Check, X, Search, Inbox, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

interface AppRow {
  id: string;
  status: string;
  applied_at: string;
  reviewed_at: string | null;
  student_id: string;
  course_id: string;
  student_name?: string;
  student_email?: string;
  course_title?: string;
}

const PAGE = 10;

export default function Applications() {
  const [rows, setRows] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("course_applications")
      .select("*")
      .order("applied_at", { ascending: false });
    const apps = (data as AppRow[]) ?? [];
    if (apps.length) {
      const sids = [...new Set(apps.map((a) => a.student_id))];
      const cids = [...new Set(apps.map((a) => a.course_id))];
      const [{ data: s }, { data: c }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, email").in("id", sids),
        supabase.from("courses").select("id, title").in("id", cids),
      ]);
      const sm = new Map((s ?? []).map((x: any) => [x.id, x]));
      const cm = new Map((c ?? []).map((x: any) => [x.id, x.title]));
      setRows(apps.map((a) => ({
        ...a,
        student_name: sm.get(a.student_id)?.full_name,
        student_email: sm.get(a.student_id)?.email,
        course_title: cm.get(a.course_id),
      })));
    } else setRows([]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let r = rows;
    if (status !== "all") r = r.filter((x) => x.status === status);
    if (q.trim()) {
      const t = q.toLowerCase();
      r = r.filter((x) => (x.student_name || "").toLowerCase().includes(t)
        || (x.student_email || "").toLowerCase().includes(t)
        || (x.course_title || "").toLowerCase().includes(t));
    }
    return r;
  }, [rows, q, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const slice = filtered.slice(page * PAGE, page * PAGE + PAGE);
  useEffect(() => { setPage(0); }, [q, status]);

  const review = async (id: string, next: "approved" | "rejected") => {
    const { error } = await supabase.from("course_applications").update({ status: next }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Application ${next}`);
    load();
  };

  const counts = useMemo(() => ({
    all: rows.length,
    pending: rows.filter((r) => r.status === "pending").length,
    approved: rows.filter((r) => r.status === "approved").length,
    rejected: rows.filter((r) => r.status === "rejected").length,
  }), [rows]);

  return (
    <div className="container max-w-7xl py-8 space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
          <FileText className="h-7 w-7" /> Course Applications
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Review and approve student course applications.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { k: "all", l: "Total", c: "bg-muted" },
          { k: "pending", l: "Pending", c: "bg-amber-500/10 text-amber-700" },
          { k: "approved", l: "Approved", c: "bg-emerald-500/10 text-emerald-700" },
          { k: "rejected", l: "Rejected", c: "bg-destructive/10 text-destructive" },
        ].map((s) => (
          <Card key={s.k} className="cursor-pointer hover:shadow-md transition" onClick={() => setStatus(s.k)}>
            <CardContent className="p-4">
              <div className={`text-2xl font-bold font-display rounded px-2 py-0.5 inline-block ${s.c}`}>{counts[s.k as keyof typeof counts]}</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mt-2">{s.l}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <CardTitle className="text-base flex-1">{filtered.length} application{filtered.length !== 1 ? "s" : ""}</CardTitle>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8 h-9 w-56" />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead className="hidden md:table-cell">Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell></TableRow>
                )) : slice.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-12">
                    <Inbox className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No applications found</p>
                  </TableCell></TableRow>
                ) : slice.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <Link to={`/admin/students/${a.student_id}`} className="font-medium hover:text-accent">
                        {a.student_name || "—"}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{a.student_email}</TableCell>
                    <TableCell className="text-sm">{a.course_title || "—"}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{new Date(a.applied_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge
                        variant={a.status === "approved" ? "default" : a.status === "rejected" ? "destructive" : "secondary"}
                        className="capitalize"
                      >{a.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {a.status === "pending" ? (
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="outline" onClick={() => review(a.id, "approved")} className="gap-1">
                            <Check className="h-3.5 w-3.5 text-emerald-600" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => review(a.id, "rejected")} className="gap-1">
                            <X className="h-3.5 w-3.5 text-destructive" /> Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Reviewed</span>
                      )}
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
