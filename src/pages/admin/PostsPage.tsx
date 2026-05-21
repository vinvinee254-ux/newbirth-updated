import { PostsAdmin } from "../Admin";
import { Megaphone } from "lucide-react";

export default function PostsPage() {
  return (
    <div className="container max-w-6xl py-8 animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
          <Megaphone className="h-7 w-7" /> Posts & Announcements
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Publish updates that students see in their dashboard.</p>
      </div>
      <PostsAdmin />
    </div>
  );
}
