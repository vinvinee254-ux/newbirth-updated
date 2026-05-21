import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { FileText, Download, Inbox, Users } from "lucide-react";
import { toast } from "sonner";

interface Doc {
  id: string;
  title: string;
  description: string | null;
  file_path: string;
  bucket: string;
  created_at: string;
  category?: string;
  scope: "personal" | "broadcast";
}

export default function MyDocuments() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [a, b] = await Promise.all([
        supabase.from("student_documents").select("*").eq("student_id", user.id).order("created_at", { ascending: false }),
        supabase.from("broadcast_documents").select("*").order("created_at", { ascending: false }),
      ]);
      const personal: Doc[] = (a.data ?? []).map((d: any) => ({ ...d, scope: "personal" }));
      const broadcast: Doc[] = (b.data ?? []).map((d: any) => ({ ...d, scope: "broadcast" }));
      setDocs([...personal, ...broadcast]);
      setLoading(false);
    };
    load();
  }, [user]);

  const download = async (d: Doc) => {
    const { data, error } = await supabase.storage.from(d.bucket).createSignedUrl(d.file_path, 60);
    if (error || !data) return toast.error("Could not generate download link");
    window.open(data.signedUrl, "_blank");
  };

  return (
    <Card className="p-6 shadow-card border-border/60">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="h-5 w-5 text-accent" />
        <h2 className="font-display text-xl font-bold text-primary">My Documents</h2>
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : docs.length === 0 ? (
        <div className="text-center py-10 border border-dashed rounded-lg">
          <Inbox className="h-7 w-7 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No documents shared with you yet.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {docs.map((d) => (
            <li key={`${d.scope}-${d.id}`} className="py-3 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-primary truncate">{d.title}</span>
                  {d.scope === "broadcast" && (
                    <Badge variant="outline" className="text-[10px] bg-primary/5 border-primary/30 text-primary gap-1">
                      <Users className="h-2.5 w-2.5" /> All students
                    </Badge>
                  )}
                  {d.category && <Badge variant="outline" className="text-[10px] capitalize">{d.category}</Badge>}
                </div>
                {d.description && <p className="text-xs text-muted-foreground line-clamp-1">{d.description}</p>}
              </div>
              <Button size="sm" variant="outline" onClick={() => download(d)}>
                <Download className="h-4 w-4 mr-1" /> Download
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
