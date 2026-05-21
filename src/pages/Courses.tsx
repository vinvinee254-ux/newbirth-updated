import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useDepartments } from "@/hooks/useDepartments";
import { ICONS } from "@/lib/courses";

export default function Courses() {
  const { departments, loading } = useDepartments();

  return (
    <div className="animate-fade-in">
      <section className="bg-gradient-hero text-primary-foreground py-20">
        <div className="container">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">Courses & Departments</h1>
          <p className="text-lg text-primary-foreground/80 max-w-2xl">
            Choose from industry-aligned courses across our vibrant schools.
          </p>
        </div>
      </section>

      <section className="container py-16">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-accent" /></div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            {departments.map((d) => {
              const Icon = ICONS[d.icon_key] ?? ICONS.BookOpen;
              return (
                <Card key={d.id} className="p-7 shadow-card hover:shadow-elegant transition-smooth">
                  <div className="flex items-center gap-4 mb-5 pb-5 border-b border-border">
                    <div className={`inline-flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${d.color} text-white shadow-md`}>
                      <Icon className="h-7 w-7" />
                    </div>
                    <h2 className="font-display text-2xl font-bold text-primary">{d.name}</h2>
                  </div>
                  <ul className="space-y-2.5">
                    {d.courses.map((c) => (
                      <li key={c.id} className="flex items-start gap-2.5 text-sm">
                        <Check className="h-4 w-4 text-accent mt-0.5 shrink-0" /> <span>{c.title}</span>
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant="outline" size="sm" className="mt-6">
                    <Link to="/apply">Apply for this department</Link>
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
