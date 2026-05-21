import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Layout from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import AdminLayout from "@/components/admin/AdminLayout";
import Home from "./pages/Home";
import About from "./pages/About";
import Courses from "./pages/Courses";
import Contact from "./pages/Contact";
import Apply from "./pages/Apply";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import Overview from "./pages/admin/Overview";
import Students from "./pages/admin/Students";
import StudentProfile from "./pages/admin/StudentProfile";
import Applications from "./pages/admin/Applications";
import PostsPage from "./pages/admin/PostsPage";
import CoursesPage from "./pages/admin/CoursesPage";
import Notifications from "./pages/admin/Notifications";
import Files from "./pages/admin/Files";
import GradesAdmin from "./pages/admin/Grades";
import FeesAdmin from "./pages/admin/Fees";
import TimetablesAdmin from "./pages/admin/Timetables";
import MessagesAdmin from "./pages/admin/Messages";
import InquiriesAdmin from "./pages/admin/Inquiries";
import EventsAdmin from "./pages/admin/Events";
import SettingsAdmin from "./pages/admin/Settings";
import Teachers from "./pages/admin/Teachers";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AdminRoute = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute adminOnly>
    <AdminLayout>{children}</AdminLayout>
  </ProtectedRoute>
);

// Smart redirect: admin → /admin, teacher → /teacher, student → /dashboard
function SmartDashboardRedirect() {
  const { role, loading } = useAuth();
  if (loading) return null;
  if (role === "admin") return <Navigate to="/admin" replace />;
  if (role === "teacher") return <Navigate to="/teacher" replace />;
  return <Navigate to="/dashboard" replace />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Auth */}
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Public */}
            <Route path="/" element={<Layout><Home /></Layout>} />
            <Route path="/about" element={<Layout><About /></Layout>} />
            <Route path="/courses" element={<Layout><Courses /></Layout>} />
            <Route path="/contact" element={<Layout><Contact /></Layout>} />
            <Route path="/apply" element={<Layout><Apply /></Layout>} />

            {/* Smart redirect */}
            <Route path="/portal" element={<ProtectedRoute><SmartDashboardRedirect /></ProtectedRoute>} />

            {/* Student Dashboard */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Layout><Dashboard /></Layout>
              </ProtectedRoute>
            } />

            {/* Teacher Dashboard */}
            <Route path="/teacher" element={
              <ProtectedRoute teacherOrAdmin>
                <TeacherDashboard />
              </ProtectedRoute>
            } />

            {/* Admin Routes */}
            <Route path="/admin" element={<AdminRoute><Overview /></AdminRoute>} />
            <Route path="/admin/students" element={<AdminRoute><Students /></AdminRoute>} />
            <Route path="/admin/students/:id" element={<AdminRoute><StudentProfile /></AdminRoute>} />
            <Route path="/admin/applications" element={<AdminRoute><Applications /></AdminRoute>} />
            <Route path="/admin/courses" element={<AdminRoute><CoursesPage /></AdminRoute>} />
            <Route path="/admin/posts" element={<AdminRoute><PostsPage /></AdminRoute>} />
            <Route path="/admin/files" element={<AdminRoute><Files /></AdminRoute>} />
            <Route path="/admin/grades" element={<AdminRoute><GradesAdmin /></AdminRoute>} />
            <Route path="/admin/fees" element={<AdminRoute><FeesAdmin /></AdminRoute>} />
            <Route path="/admin/timetables" element={<AdminRoute><TimetablesAdmin /></AdminRoute>} />
            <Route path="/admin/messages" element={<AdminRoute><MessagesAdmin /></AdminRoute>} />
            <Route path="/admin/inquiries" element={<AdminRoute><InquiriesAdmin /></AdminRoute>} />
            <Route path="/admin/events" element={<AdminRoute><EventsAdmin /></AdminRoute>} />
            <Route path="/admin/settings" element={<AdminRoute><SettingsAdmin /></AdminRoute>} />
            <Route path="/admin/notifications" element={<AdminRoute><Notifications /></AdminRoute>} />
            <Route path="/admin/teachers" element={<AdminRoute><Teachers /></AdminRoute>} />

            <Route path="*" element={<Layout><NotFound /></Layout>} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
