import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Inbox, Mail, Phone, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface Inq { id: string; name: string; email: string; phone: string | null; subject: string | null; message: string; status: string; created_at: string; }

export default function InquiriesAdmin() {
  const [rows, setRows] = useState<Inq[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("contact_inquiries").select("*").order("created_at", { ascending: false });
    setRows((data as Inq[]) ?? []); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const markReplied = async (id: string) => {
    const { error } = await supabase.from("contact_inquiries").update({ status: "replied", replied_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Marked as replied"); load();
  };

  return (
    <div className="container max-w-5xl py-8 animate-fade-in space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2"><Inbox className="h-7 w-7" /> Contact Inquiries</h1>
        <p className="text-sm text-muted-foreground mt-1">Messages submitted through the public contact form.</p>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">{rows.length} inquiries</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {loading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)
            : rows.length === 0 ? <div className="text-center py-12 text-muted-foreground"><Inbox className="h-8 w-8 mx-auto mb-2" />No inquiries yet</div>
              : rows.map(r => (
                <div key={r.id} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="font-semibold">{r.name} {r.subject && <span className="text-muted-foreground font-normal">• {r.subject}</span>}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {r.email}</span>
                        {r.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {r.phone}</span>}
                        <span>{new Date(r.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={r.status === "replied" ? "default" : "secondary"}>{r.status}</Badge>
                      {r.status !== "replied" && <Button size="sm" variant="outline" onClick={() => markReplied(r.id)}><CheckCircle2 className="h-4 w-4 mr-1" /> Mark replied</Button>}
                    </div>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{r.message}</p>
                </div>
              ))}
        </CardContent>
      </Card>
    </div>
  );
}
