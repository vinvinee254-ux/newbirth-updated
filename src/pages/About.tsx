import { Card } from "@/components/ui/card";
import { MapPin, Clock, Target, Eye, Heart } from "lucide-react";

export default function About() {
  return (
    <div className="animate-fade-in">
      <section className="bg-gradient-hero text-primary-foreground py-20">
        <div className="container">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">About Newbirth Institute</h1>
          <p className="text-lg text-primary-foreground/80 max-w-2xl italic font-display">"Where Quality Meets Excellence"</p>
        </div>
      </section>

      <section className="container py-16">
        <div className="grid md:grid-cols-2 gap-12 items-start">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-6">Who We Are</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Newbirth Institute of Technical and Computer Studies is a leading TVET college based in Nyahururu, Kenya. We exist to nurture skilled, confident, and employable graduates equipped to thrive in today's competitive job market.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Our curriculum blends classroom learning with intensive practical training in modern workshops and labs, ensuring every student leaves with both knowledge and hands-on experience.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Whether your dream is to become a chef, a software developer, an engineer, an entrepreneur, or a beauty professional — we have a program designed to get you there.
            </p>
          </div>

          <Card className="p-8 shadow-card bg-secondary/40 border-accent/30">
            <h3 className="font-display text-2xl font-bold text-primary mb-5">Visit Our Campus</h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <MapPin className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Location</div>
                  <div className="text-sm text-muted-foreground">Nyahururu, Nyeri Road, near Gwa Kung'u</div>
                </div>
              </div>
              <div className="flex gap-3">
                <Clock className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Operating Hours</div>
                  <div className="text-sm text-muted-foreground">Open 24/7 — visit us anytime</div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section className="bg-secondary/40 py-16">
        <div className="container grid md:grid-cols-3 gap-6">
          {[
            { icon: Target, title: "Our Mission", text: "To equip every student with practical, market-ready skills, character and innovation that empower them to transform their lives and communities." },
            { icon: Eye, title: "Our Vision", text: "To be the leading institution of technical excellence in East Africa — producing graduates who shape industries with quality and integrity." },
            { icon: Heart, title: "Our Values", text: "Excellence, integrity, hard work, innovation and care for every learner. We treat every student as part of the Newbirth family." },
          ].map((item) => (
            <Card key={item.title} className="p-8 shadow-card text-center">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-gold text-accent-foreground mb-4 shadow-gold">
                <item.icon className="h-7 w-7" />
              </div>
              <h3 className="font-display text-xl font-bold text-primary mb-3">{item.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{item.text}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
