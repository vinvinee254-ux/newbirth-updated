import { ChefHat, Monitor, Briefcase, Wrench, Scissors, Sparkles, HeartHandshake, BookOpen, GraduationCap, Award, Users, Palette, Camera, Music, Heart, Star, type LucideIcon } from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  ChefHat, Monitor, Briefcase, Wrench, Scissors, Sparkles, HeartHandshake,
  BookOpen, GraduationCap, Award, Users, Palette, Camera, Music, Heart, Star,
};

export const ICON_OPTIONS = Object.keys(ICONS);

export const COLOR_OPTIONS = [
  "from-amber-500 to-orange-500",
  "from-cyan-500 to-sky-600",
  "from-pink-500 to-rose-500",
  "from-blue-500 to-indigo-600",
  "from-purple-500 to-fuchsia-500",
  "from-emerald-500 to-teal-600",
  "from-slate-500 to-slate-700",
  "from-red-500 to-rose-600",
  "from-yellow-500 to-amber-600",
  "from-green-500 to-emerald-600",
];

export interface Department {
  id: string;
  name: string;
  icon_key: string;
  color: string;
  sort_order: number;
}

export interface Course {
  id: string;
  department_id: string;
  title: string;
  sort_order: number;
}

export interface DepartmentWithCourses extends Department {
  courses: Course[];
}
