import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Award, Download, Inbox } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Grade { id: string; school_year: string; term: string; subject_code: string; subject_title: string; grade: string; units: number; }

export default function MyGrades() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("grades").select("*").eq("student_id", user.id).order("school_year", { ascending: false });
      setRows((data as Grade[]) ?? []); setLoading(false);
    })();
  }, [user]);

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16); doc.text("Newbirth Institute — Academic Report", 14, 16);
    doc.setFontSize(11); doc.text(`Student: ${user?.email ?? ""}`, 14, 24);
    autoTable(doc, {
      startY: 30,
      head: [["Year", "Term", "Code", "Subject", "Grade", "Units"]],
      body: rows.map(r => [r.school_year, r.term, r.subject_code, r.subject_title, r.grade, String(r.units)]),
    });
    doc.save(`my-grades-${Date.now()}.pdf`);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2"><Award className="h-5 w-5" /> My Grades</CardTitle>
        {rows.length > 0 && <Button size="sm" variant="outline" onClick={exportPdf}><Download className="h-4 w-4 mr-1" /> Download PDF</Button>}
      </CardHeader>
      <CardContent className="p-0">
        {loading ? <div className="p-6 text-sm text-muted-foreground">Loading…</div>
          : rows.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground"><Inbox className="h-8 w-8 mx-auto mb-2" />No grades posted yet</div>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Year / Term</TableHead><TableHead>Subject</TableHead><TableHead>Grade</TableHead><TableHead className="hidden sm:table-cell">Units</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {rows.map(g => (
                  <TableRow key={g.id}>
                    <TableCell className="text-sm">{g.school_year} • {g.term}</TableCell>
                    <TableCell><div className="text-xs text-muted-foreground">{g.subject_code}</div>{g.subject_title}</TableCell>
                    <TableCell><span className="font-bold">{g.grade}</span></TableCell>
                    <TableCell className="hidden sm:table-cell">{g.units}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
      </CardContent>
    </Card>
  );
}
