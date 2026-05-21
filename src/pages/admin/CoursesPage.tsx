import { CoursesAdmin } from "../Admin";
import { BookOpen } from "lucide-react";

export default function CoursesPage() {
  return (
    <div className="container max-w-6xl py-8 animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
          <BookOpen className="h-7 w-7" /> Courses & Departments
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Manage academic departments and courses offered.</p>
      </div>
      <CoursesAdmin />
    </div>
  );
}
