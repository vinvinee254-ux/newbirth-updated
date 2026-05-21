import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { GraduationCap, Award, Clock, CalendarDays, MessageSquare, FolderOpen, Megaphone } from "lucide-react";
import GradesAdmin from "./admin/Grades";
import TimetablesAdmin from "./admin/Timetables";
import EventsAdmin from "./admin/Events";
import MessagesAdmin from "./admin/Messages";
import Files from "./admin/Files";
import PostsPage from "./admin/PostsPage";

export default function TeacherDashboard() {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card shadow-sm">
        <div className="container max-w-7xl flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-gold flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-accent-foreground" />
            </div>
            <div>
              <div className="font-display font-bold text-primary leading-tight">Newbirth Institute</div>
              <div className="text-xs text-muted-foreground">Teacher Portal</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden md:block">{user?.email}</span>
            <button onClick={signOut} className="text-sm text-destructive hover:underline">Sign Out</button>
          </div>
        </div>
      </div>

      <div className="container max-w-7xl py-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold text-primary">Teacher Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage grades, timetables, messages, events and class content.</p>
        </div>

        <Tabs defaultValue="grades">
          <TabsList className="flex flex-wrap gap-1 h-auto mb-6">
            <TabsTrigger value="grades" className="flex items-center gap-1.5"><Award className="h-4 w-4" /> Grades</TabsTrigger>
            <TabsTrigger value="timetables" className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Timetables</TabsTrigger>
            <TabsTrigger value="messages" className="flex items-center gap-1.5"><MessageSquare className="h-4 w-4" /> Messages</TabsTrigger>
            <TabsTrigger value="files" className="flex items-center gap-1.5"><FolderOpen className="h-4 w-4" /> Files</TabsTrigger>
            <TabsTrigger value="events" className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> Events</TabsTrigger>
            <TabsTrigger value="posts" className="flex items-center gap-1.5"><Megaphone className="h-4 w-4" /> Posts</TabsTrigger>
          </TabsList>

          <TabsContent value="grades"><GradesAdmin /></TabsContent>
          <TabsContent value="timetables"><TimetablesAdmin /></TabsContent>
          <TabsContent value="messages"><MessagesAdmin /></TabsContent>
          <TabsContent value="files"><Files /></TabsContent>
          <TabsContent value="events"><EventsAdmin /></TabsContent>
          <TabsContent value="posts"><PostsPage /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
