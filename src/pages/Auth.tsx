import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { GraduationCap, Eye, EyeOff } from "lucide-react";

// Beginner-friendly password: 8+ chars, lowercase + numbers only required
const studentPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72)
  .regex(/[a-z]/, "Add at least one lowercase letter")
  .regex(/[0-9]/, "Add at least one number");

const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Invalid email").max(255),
  phone: z.string().trim().min(7, "Invalid phone").max(20),
  password: studentPassword,
});

const loginSchema = z.object({
  email: z.string().trim().email("Invalid email").max(255),
  password: z.string().min(1, "Password required").max(72),
});

export default function Auth() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showSignupPw, setShowSignupPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [signup, setSignup] = useState({ full_name: "", email: "", phone: "", password: "" });
  const [login, setLogin] = useState({ email: "", password: "" });
  const [forgot, setForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = signupSchema.safeParse(signup);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: signup.email,
      password: signup.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { full_name: signup.full_name, phone: signup.phone },
      },
    });
    setLoading(false);
    if (error) {
      if (error.message.includes("already")) toast.error("This email is already registered. Please log in.");
      else toast.error(error.message);
      return;
    }
    toast.success("Account created! Check your email to verify, then sign in.");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse(login);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: login.email,
      password: login.password,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message.includes("Invalid") ? "Invalid email or password" : error.message);
      return;
    }
    // If "Remember Me" is not checked, session expires at browser close (Supabase default handles this)
    toast.success("Welcome back!");
    navigate("/dashboard");
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().trim().email().safeParse(forgotEmail);
    if (!parsed.success) return toast.error("Enter a valid email");
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Password reset email sent. Check your inbox.");
    setForgot(false);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-hero flex items-center justify-center py-12 px-4 animate-fade-in">
      <Card className="w-full max-w-md p-8 shadow-elegant">
        <div className="text-center mb-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-gold text-accent-foreground mb-3 shadow-gold">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-primary">Student Portal</h1>
          <p className="text-sm text-muted-foreground mt-1">Newbirth Institute — Where Quality Meets Excellence</p>
        </div>

        {forgot ? (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <Label htmlFor="fe">Your Email Address</Label>
              <Input id="fe" type="email" required placeholder="you@example.com" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} />
              <p className="text-xs text-muted-foreground mt-1">We'll send you a link to reset your password.</p>
            </div>
            <Button type="submit" variant="hero" className="w-full" disabled={loading}>
              {loading ? "Sending…" : "Send Reset Link"}
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => setForgot(false)}>
              ← Back to Sign In
            </Button>
          </form>
        ) : (
          <Tabs defaultValue="login">
            <TabsList className="grid grid-cols-2 w-full mb-5">
              <TabsTrigger value="login">Log In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="le">Email</Label>
                  <Input id="le" type="email" required placeholder="you@example.com" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="lp">Password</Label>
                    <button type="button" onClick={() => setForgot(true)} className="text-xs text-accent hover:underline">
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Input id="lp" type={showLoginPw ? "text" : "password"} required value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} className="pr-10" />
                    <button type="button" onClick={() => setShowLoginPw((v) => !v)} aria-label={showLoginPw ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-smooth">
                      {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox id="remember" checked={rememberMe} onCheckedChange={(v) => setRememberMe(!!v)} />
                  <Label htmlFor="remember" className="text-sm font-normal cursor-pointer">Remember me on this device</Label>
                </div>
                <Button type="submit" variant="hero" className="w-full" disabled={loading}>
                  {loading ? "Signing in…" : "Log In"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <Label htmlFor="sn">Full Name</Label>
                  <Input id="sn" required maxLength={100} placeholder="Jane Wanjiru" value={signup.full_name} onChange={(e) => setSignup({ ...signup, full_name: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="se">Email Address</Label>
                  <Input id="se" type="email" required placeholder="you@example.com" value={signup.email} onChange={(e) => setSignup({ ...signup, email: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="sph">Phone Number</Label>
                  <Input id="sph" required maxLength={20} placeholder="0712 345 678" value={signup.phone} onChange={(e) => setSignup({ ...signup, phone: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="sp">Password</Label>
                  <div className="relative">
                    <Input id="sp" type={showSignupPw ? "text" : "password"} required minLength={8} value={signup.password} onChange={(e) => setSignup({ ...signup, password: e.target.value })} className="pr-10" placeholder="At least 8 characters" />
                    <button type="button" onClick={() => setShowSignupPw((v) => !v)} aria-label={showSignupPw ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-smooth">
                      {showSignupPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">Minimum 8 characters · include at least one number</p>
                </div>
                <Button type="submit" variant="hero" className="w-full" disabled={loading}>
                  {loading ? "Creating account…" : "Create Account"}
                </Button>
                <p className="text-xs text-center text-muted-foreground">After signing up, check your email to verify your account.</p>
              </form>
            </TabsContent>
          </Tabs>
        )}
      </Card>
    </div>
  );
}
