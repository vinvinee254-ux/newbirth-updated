import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Phone, MessageCircle, Mail, MapPin, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const schema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email: z.string().trim().email("Invalid email").max(255),
  phone: z.string().trim().min(7, "Invalid phone").max(20),
  message: z.string().trim().min(5, "Message too short").max(1000),
});

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("contact_inquiries").insert({
      name: form.name, email: form.email, phone: form.phone, message: form.message, subject: "Website contact form",
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Message sent! We'll get back to you shortly.");
    setForm({ name: "", email: "", phone: "", message: "" });
  };

  return (
    <div className="animate-fade-in">
      <section className="bg-gradient-hero text-primary-foreground py-20">
        <div className="container">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">Contact Us</h1>
          <p className="text-lg text-primary-foreground/80 max-w-2xl">We're here 24/7 to answer your questions and welcome you to the Newbirth family.</p>
        </div>
      </section>

      <section className="container py-16 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-4">
          {[
            { icon: Phone, title: "Call us", value: "0727 156 404", href: "tel:0727156404" },
            { icon: MessageCircle, title: "WhatsApp", value: "+254 738 092 727", href: "https://wa.me/254738092727" },
            { icon: Mail, title: "Email", value: "newbirthinstitute@gmail.com", href: "mailto:newbirthinstitute@gmail.com" },
            { icon: MapPin, title: "Location", value: "Nyahururu, Nyeri Road, near Gwa Kung'u", href: "#map" },
            { icon: Clock, title: "Hours", value: "Open 24 / 7", href: "#" },
          ].map((c) => (
            <a key={c.title} href={c.href} className="block">
              <Card className="p-5 hover:shadow-elegant transition-smooth flex items-start gap-4">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-gold text-accent-foreground shrink-0">
                  <c.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-primary">{c.title}</div>
                  <div className="text-sm text-muted-foreground break-all">{c.value}</div>
                </div>
              </Card>
            </a>
          ))}
        </div>

        <Card className="lg:col-span-2 p-8 shadow-card">
          <h2 className="font-display text-2xl font-bold text-primary mb-6">Send us a message</h2>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} required />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={20} required />
              </div>
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} maxLength={255} required />
            </div>
            <div>
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={1000} required />
            </div>
            <Button type="submit" variant="hero" size="lg" disabled={loading}>
              {loading ? "Sending…" : "Send Message"}
            </Button>
          </form>
        </Card>
      </section>

      <section id="map" className="container pb-20">
        <Card className="overflow-hidden shadow-elegant">
          <iframe
            title="Newbirth Institute Location"
            src="https://www.google.com/maps?q=Nyahururu,Nyeri+Road&output=embed"
            width="100%"
            height="420"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </Card>
      </section>
    </div>
  );
}
