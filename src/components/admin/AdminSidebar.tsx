import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, useSidebar,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard, Users, FileText, BookOpen, Megaphone, Bell, GraduationCap, FolderOpen,
  Award, Banknote, Clock, MessageSquare, Inbox, CalendarDays, Settings, UserCog,
} from "lucide-react";

const groups = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", url: "/admin", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Academics",
    items: [
      { title: "Courses", url: "/admin/courses", icon: BookOpen },
      { title: "Grades", url: "/admin/grades", icon: Award },
      { title: "Fees (KSh)", url: "/admin/fees", icon: Banknote },
      { title: "Timetables", url: "/admin/timetables", icon: Clock },
    ],
  },
  {
    label: "People",
    items: [
      { title: "Students", url: "/admin/students", icon: Users },
      { title: "Teachers", url: "/admin/teachers", icon: UserCog },
      { title: "Applications", url: "/admin/applications", icon: FileText },
      { title: "Messages", url: "/admin/messages", icon: MessageSquare },
      { title: "Inquiries", url: "/admin/inquiries", icon: Inbox },
    ],
  },
  {
    label: "Content",
    items: [
      { title: "Posts", url: "/admin/posts", icon: Megaphone },
      { title: "Events", url: "/admin/events", icon: CalendarDays },
      { title: "Files", url: "/admin/files", icon: FolderOpen },
      { title: "Notifications", url: "/admin/notifications", icon: Bell },
      { title: "Settings", url: "/admin/settings", icon: Settings },
    ],
  },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { pathname } = useLocation();
  const active = (url: string, end?: boolean) =>
    end ? pathname === url : pathname === url || pathname.startsWith(url + "/");

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-gold flex items-center justify-center shrink-0">
            <GraduationCap className="h-5 w-5 text-accent-foreground" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-display font-bold text-sidebar-foreground leading-tight truncate">Newbirth</div>
              <div className="text-[10px] uppercase tracking-wider text-sidebar-foreground/60">Admin Console</div>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={active(item.url, (item as any).end)} tooltip={item.title}>
                      <NavLink to={item.url} end={(item as any).end} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
