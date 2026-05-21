import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, Megaphone, BookOpen, CalendarDays, Clock, Sparkles } from "lucide-react";

interface Post {
  id: string;
  title: string;
  content: string;
  category: string;
  image_url: string | null;
  featured: boolean;
  created_at: string;
}

const ICONS: Record<string, any> = { announcement: Megaphone, academic: BookOpen, event: CalendarDays };

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export default function LatestAnnouncements() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("posts").select("*").order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(3).then(({ data }) => {
      setPosts((data as Post[]) ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return null;
  if (posts.length === 0) return null;

  return (
    <section className="container py-16">
      <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
        <div>
          <p className="text-accent font-semibold text-sm uppercase tracking-widest mb-2">Latest Updates</p>
          <h2 className="text-3xl md:text-4xl font-bold text-primary">News & Announcements</h2>
        </div>
        <Button asChild variant="outline">
          <Link to="/auth">Student dashboard <ArrowRight className="ml-1 h-4 w-4" /></Link>
        </Button>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {posts.map((p) => {
          const Icon = ICONS[p.category] ?? Megaphone;
          return (
            <Card key={p.id} className="overflow-hidden shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-1 border-border/60">
              {p.image_url && (
                <div className="h-44 overflow-hidden">
                  <img src={p.image_url} alt={p.title} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition-smooth" />
                </div>
              )}
              <div className="p-6">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <Badge variant="outline" className="capitalize gap-1 bg-accent/10 text-accent border-accent/30">
                    <Icon className="h-3 w-3" /> {p.category}
                  </Badge>
                  {p.featured && (
                    <Badge className="bg-gradient-gold text-accent-foreground border-0">
                      <Sparkles className="h-3 w-3 mr-1" /> Featured
                    </Badge>
                  )}
                  <span className="text-xs text-muted-foreground inline-flex items-center gap-1 ml-auto">
                    <Clock className="h-3 w-3" /> {timeAgo(p.created_at)}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-primary mb-2 line-clamp-2">{p.title}</h3>
                <p className="text-sm text-foreground/75 line-clamp-3">{p.content}</p>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
