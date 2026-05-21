import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import logo from "@/assets/newbirth-logo.jpg";

const links = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/courses", label: "Courses" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="Newbirth Institute logo" className="h-10 w-10 rounded-full object-cover ring-2 ring-accent" />
          <div className="leading-tight">
            <div className="font-display text-lg font-bold text-primary">Newbirth Institute</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Quality • Excellence</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `px-4 py-2 rounded-md text-sm font-medium transition-smooth ${
                  isActive ? "text-primary bg-accent/10" : "text-foreground hover:text-primary hover:bg-muted"
                }`
              }
              end={l.to === "/"}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <Button variant="outline" size="sm" onClick={() => navigate(role === "admin" ? "/admin" : "/dashboard")}>
                <LayoutDashboard className="h-4 w-4 mr-1" />
                {role === "admin" ? "Admin" : "Dashboard"}
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-1" /> Logout
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => navigate("/auth")}>Student Login</Button>
              <Button variant="hero" size="sm" onClick={() => navigate("/apply")}>Apply Now</Button>
            </>
          )}
        </div>

        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-border bg-background">
          <div className="container py-3 flex flex-col gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-md text-sm font-medium ${isActive ? "bg-accent/10 text-primary" : "text-foreground"}`
                }
                end={l.to === "/"}
              >
                {l.label}
              </NavLink>
            ))}
            <div className="flex gap-2 pt-2">
              {user ? (
                <>
                  <Button variant="outline" className="flex-1" onClick={() => { setOpen(false); navigate(role === "admin" ? "/admin" : "/dashboard"); }}>
                    {role === "admin" ? "Admin" : "Dashboard"}
                  </Button>
                  <Button variant="ghost" onClick={handleLogout}><LogOut className="h-4 w-4" /></Button>
                </>
              ) : (
                <>
                  <Button variant="outline" className="flex-1" onClick={() => { setOpen(false); navigate("/auth"); }}>Login</Button>
                  <Button variant="hero" className="flex-1" onClick={() => { setOpen(false); navigate("/apply"); }}>Apply</Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
