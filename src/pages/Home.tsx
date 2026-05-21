import { Link } from "react-router-dom";
import { ArrowRight, Phone, Mail, MessageCircle, GraduationCap, Award, Users, BookOpen, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDepartments } from "@/hooks/useDepartments";
import LatestAnnouncements from "@/components/home/LatestAnnouncements";
import { ICONS } from "@/lib/courses";
import hero from "@/assets/newbirth-campus.jpg";
import graduation from "@/assets/graduation-2025.jpg";

const stats = [
  { icon: Users, value: "1,200+", label: "Students Enrolled" },
  { icon: BookOpen, value: "40+", label: "Courses Offered" },
  { icon: Award, value: "15+", label: "Years of Excellence" },
  { icon: GraduationCap, value: "95%", label: "Graduation Rate" },
];

const testimonials = [
  { name: "Mary Wanjiru", course: "Hospitality", text: "Newbirth gave me skills and confidence. I now run my own catering business in Nairobi." },
  { name: "James Kamau", course: "ICT", text: "The hands-on training and supportive lecturers made my dream of becoming an IT professional come true." },
  { name: "Grace Njeri", course: "Beauty Therapy", text: "From day one I felt at home. The practical sessions are world-class. Highly recommended!" },
];

export default function Home() {
  const { departments } = useDepartments();
  return (
    <div className="animate-fade-in">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={hero} alt="Newbirth Institute students" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-hero opacity-90" />
        </div>
        <div className="relative container py-24 md:py-36 flex justify-center text-center">
          <div className="max-w-3xl text-primary-foreground animate-slide-up flex flex-col items-center">
            <span className="inline-block px-5 py-2 rounded-full bg-accent/20 border border-accent/30 text-accent text-sm md:text-base font-semibold uppercase tracking-widest mb-6">
              Welcome to Newbirth Institute
            </span>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold leading-[1.05] mb-6">
              Build Your Future with <span className="text-gold">Skills That Matter</span>
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/85 italic mb-2 font-display">
              "Where Quality Meets Excellence"
            </p>
            <p className="text-base md:text-lg text-primary-foreground/80 mb-10 max-w-2xl mx-auto">
              Newbirth Institute of Technical and Computer Studies offers industry-aligned, hands-on training across hospitality, technology, business, engineering, beauty and more — right here in Nyahururu.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Button asChild variant="hero" size="lg">
                <Link to="/apply">Apply Now <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="bg-transparent text-primary-foreground border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground">
                <Link to="/courses">View Courses</Link>
              </Button>
            </div>

            {/* Quick contact */}
            <div className="mt-10 flex flex-wrap gap-4 justify-center">
              <a href="tel:0727156404" className="flex items-center gap-2 text-sm text-primary-foreground/85 hover:text-accent transition-smooth">
                <Phone className="h-4 w-4" /> 0727 156 404
              </a>
              <a href="https://wa.me/254738092727" className="flex items-center gap-2 text-sm text-primary-foreground/85 hover:text-accent transition-smooth">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
              <a href="mailto:newbirthinstitute@gmail.com" className="flex items-center gap-2 text-sm text-primary-foreground/85 hover:text-accent transition-smooth">
                <Mail className="h-4 w-4" /> Email us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="container -mt-12 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <Card key={s.label} className="p-6 text-center shadow-card border-border/60">
              <s.icon className="h-7 w-7 mx-auto text-accent mb-2" />
              <div className="font-display text-2xl md:text-3xl font-bold text-primary">{s.value}</div>
              <div className="text-xs md:text-sm text-muted-foreground mt-1">{s.label}</div>
            </Card>
          ))}
        </div>
      </section>

      {/* INTRO */}
      <section className="container py-20">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-primary mb-6">A College Built for Real-World Success</h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            We believe every student deserves more than a certificate — they deserve a craft, a confidence, and a clear path to employment or entrepreneurship. Our experienced lecturers, modern workshops, and industry partnerships make Newbirth Institute the destination of choice for technical and computer studies in the region.
          </p>
        </div>
      </section>

      {/* DEPARTMENTS */}
      <section className="container pb-20">
        <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <p className="text-accent font-semibold text-sm uppercase tracking-widest mb-2">Our Schools</p>
            <h2 className="text-3xl md:text-4xl font-bold text-primary">Explore Our Departments</h2>
          </div>
          <Button asChild variant="outline">
            <Link to="/courses">View all courses <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.slice(0, 6).map((d) => {
            const Icon = ICONS[d.icon_key] ?? ICONS.BookOpen;
            return (
              <Card key={d.id} className="group p-7 shadow-card hover:shadow-elegant transition-smooth border-border/60 hover:-translate-y-1">
                <div className={`inline-flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${d.color} text-white mb-5 shadow-md group-hover:scale-110 transition-smooth`}>
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="font-display text-xl font-bold text-primary mb-2">{d.name}</h3>
                <p className="text-sm text-muted-foreground mb-4">{d.courses.length}+ courses available</p>
                <Link to="/courses" className="text-sm font-semibold text-accent hover:underline inline-flex items-center gap-1">
                  Explore <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      {/* LATEST ANNOUNCEMENTS */}
      <LatestAnnouncements />

      {/* TESTIMONIALS */}
      <section className="bg-secondary/50 py-20">
        <div className="container">
          <div className="text-center mb-12">
            <p className="text-accent font-semibold text-sm uppercase tracking-widest mb-2">Testimonials</p>
            <h2 className="text-3xl md:text-4xl font-bold text-primary">What Our Graduates Say</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <Card key={t.name} className="p-7 shadow-card">
                <div className="flex gap-1 mb-3 text-accent">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                </div>
                <p className="text-foreground/85 italic leading-relaxed mb-5">"{t.text}"</p>
                <div className="font-semibold text-primary">{t.name}</div>
                <div className="text-xs text-muted-foreground">{t.course} Graduate</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* GRADUATION HIGHLIGHT */}
      <section className="container py-16">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="overflow-hidden rounded-2xl shadow-elegant">
            <img
              src={graduation}
              alt="Newbirth Institute graduation ceremony — student receiving an award"
              className="w-full h-full object-cover hover:scale-105 transition-smooth"
              loading="lazy"
            />
          </div>
          <div>
            <p className="text-accent font-semibold text-sm uppercase tracking-widest mb-2">Celebrating Excellence</p>
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">Graduation 2025</h2>
            <p className="text-muted-foreground text-lg leading-relaxed mb-6">
              Another proud moment at Newbirth Institute as we honored our most disciplined and well-behaved students. Every graduation is a testament to the hard work of our students and the dedication of our staff.
            </p>
            <Button asChild variant="gold" size="lg">
              <Link to="/about">Learn more about us <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-20">
        <div className="rounded-2xl bg-gradient-hero p-10 md:p-16 text-center text-primary-foreground shadow-elegant">
          <h2 className="text-3xl md:text-5xl font-bold mb-4">Ready to begin your journey?</h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto mb-8">
            Enrollment is open. Take the first step toward a meaningful career today.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button asChild variant="hero" size="lg"><Link to="/apply">Apply Now</Link></Button>
            <Button asChild variant="outline" size="lg" className="bg-transparent text-primary-foreground border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground">
              <Link to="/contact">Contact Admissions</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
