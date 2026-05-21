import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDepartments } from "@/hooks/useDepartments";

const schema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(7).max(20),
  department: z.string().min(1, "Select a department"),
  course: z.string().min(1, "Select a course"),
  message: z.string().trim().max(1000).optional(),
});

export default function Apply() {
  const { departments } = useDepartments();
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", department: "", course: "", message: "" });
  const dept = departments.find((d) => d.name === form.department);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    const text = `New Application — Newbirth Institute%0A%0AName: ${encodeURIComponent(form.full_name)}%0AEmail: ${encodeURIComponent(form.email)}%0APhone: ${encodeURIComponent(form.phone)}%0ADepartment: ${encodeURIComponent(form.department)}%0ACourse: ${encodeURIComponent(form.course)}%0A%0A${encodeURIComponent(form.message || "")}`;
    window.open(`https://wa.me/254738092727?text=${text}`, "_blank");
    toast.success("Application ready — WhatsApp opened to send.");
  };

  return (
    <div className="animate-fade-in">
      <section className="bg-gradient-hero text-primary-foreground py-16">
        <div className="container">
          <h1 className="text-4xl md:text-5xl font-bold mb-3">Apply for Admission</h1>
          <p className="text-primary-foreground/80 max-w-2xl">Take the first step. Fill the form below and our admissions team will get in touch.</p>
        </div>
      </section>

      <section className="container py-12 max-w-2xl">
        <Card className="p-7 shadow-elegant">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Full Name *</Label>
                <Input required maxLength={100} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <Label>Phone *</Label>
                <Input required maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Email *</Label>
              <Input type="email" required maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Department *</Label>
                <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v, course: "" })}>
                  <SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Course *</Label>
                <Select value={form.course} onValueChange={(v) => setForm({ ...form, course: v })} disabled={!dept}>
                  <SelectTrigger><SelectValue placeholder={dept ? "Choose…" : "Select department first"} /></SelectTrigger>
                  <SelectContent>
                    {dept?.courses.map((c) => <SelectItem key={c.id} value={c.title}>{c.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Message (optional)</Label>
              <Textarea rows={4} maxLength={1000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <Button type="submit" variant="hero" size="lg" className="w-full">Submit Application via WhatsApp</Button>
          </form>
        </Card>
      </section>
    </div>
  );
}
