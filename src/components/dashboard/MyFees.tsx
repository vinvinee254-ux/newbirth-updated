import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Banknote, Download, Inbox } from "lucide-react";

interface Fee { id: string; course_id: string | null; student_id: string | null; term: string; school_year: string; amount: number; currency: string; description: string | null; document_path: string | null; }

export default function MyFees() {
  const [rows, setRows] = useState<Fee[]>([]);
  const [courseMap, setCourseMap] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: fees }, { data: courses }] = await Promise.all([
        supabase.from("fee_structures").select("*").order("school_year", { ascending: false }),
        supabase.from("courses").select("id, title"),
      ]);
      setRows((fees as Fee[]) ?? []);
      setCourseMap(new Map((courses ?? []).map((c: any) => [c.id, c.title])));
      setLoading(false);
    })();
  }, []);

  const download = async (path: string) => {
    const { data } = await supabase.storage.from("fee-documents").createSignedUrl(path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Banknote className="h-5 w-5" /> My Fees</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {loading ? <div className="text-sm text-muted-foreground">Loading…</div>
          : rows.length === 0 ? <div className="text-center py-8 text-muted-foreground"><Inbox className="h-8 w-8 mx-auto mb-2" />No fee structures available</div>
            : rows.map(f => (
              <div key={f.id} className="border rounded-lg p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold truncate">
                    {f.student_id ? "Personal fee" : (courseMap.get(f.course_id || "") || "Course")}
                  </div>
                  <div className="text-xs text-muted-foreground">{f.school_year} • {f.term}</div>
                  {f.description && <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{f.description}</div>}
                </div>
                <div className="text-right">
                  <div className="font-bold whitespace-nowrap">KSh {Number(f.amount).toLocaleString()}</div>
                  {f.document_path && <Button size="sm" variant="outline" className="mt-1" onClick={() => download(f.document_path!)}><Download className="h-3 w-3 mr-1" /> PDF</Button>}
                </div>
              </div>
            ))}
      </CardContent>
    </Card>
  );
}
