import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Settings as SettingsIcon, KeyRound, Mail, Phone, MapPin, Globe, Save, MessageCircle } from "lucide-react";
import { toast } from "sonner";

const DEFAULTS = {
  contact_info: { email: "", phone: "", address: "", whatsapp: "", map_embed: "" },
  social_links: { facebook: "", twitter: "", instagram: "", linkedin: "", youtube: "" },
};

export default function SettingsAdmin() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<Record<string, any>>(DEFAULTS);
  const [saving, setSaving] = useState<string | null>(null);

  // Admin account change
  const [newEmail, setNewEmail] = useState("");
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("site_settings").select("key, value");
      const next: Record<string, any> = { ...DEFAULTS };
      (data ?? []).forEach((r: any) => {
        next[r.key] = { ...DEFAULTS[r.key as keyof typeof DEFAULTS], ...r.value };
      });
      setSettings(next);
    })();
  }, []);

  const saveKey = async (key: string) => {
    setSaving(key);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key, value: settings[key], updated_by: user?.id });
    setSaving(null);
    if (error) return toast.error(error.message);
    toast.success("Saved successfully");
  };

  const updField = (key: string, field: string, val: string) =>
    setSettings((s) => ({ ...s, [key]: { ...s[key], [field]: val } }));

  const changeEmail = async () => {
    if (!newEmail.includes("@")) return toast.error("Enter a valid email");
    const { error } = await supabase.auth.updateUser({ email: newEmail });
    if (error) return toast.error(error.message);
    toast.success("Confirmation sent to new email address");
    setNewEmail("");
  };

  const changePassword = async () => {
    if (newPwd.length < 8) return toast.error("Password must be at least 8 characters");
    if (newPwd !== confirmPwd) return toast.error("Passwords do not match");
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    if (error) return toast.error(error.message);
    toast.success("Password updated successfully");
    setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
  };

  return (
    <div className="container max-w-4xl py-8 animate-fade-in space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2">
          <SettingsIcon className="h-7 w-7" /> Site Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage contact details, social links, and your admin account.
        </p>
      </div>

      {/* Admin Account */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Mail className="h-5 w-5" /> Admin Account</CardTitle>
          <CardDescription>Change your login email or password</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Current email: <span className="font-medium text-foreground">{user?.email}</span></p>
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="New email address"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="max-w-sm"
              />
              <Button variant="outline" onClick={changeEmail} disabled={!newEmail}>
                <Mail className="h-4 w-4 mr-1" /> Update Email
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <p className="text-sm font-medium">Change Password</p>
            <div className="grid gap-3 max-w-sm">
              <div>
                <Label>New Password</Label>
                <Input type="password" placeholder="Minimum 8 characters" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
              </div>
              <div>
                <Label>Confirm New Password</Label>
                <Input type="password" placeholder="Repeat new password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
              </div>
              <Button variant="outline" onClick={changePassword} disabled={!newPwd || !confirmPwd}>
                <KeyRound className="h-4 w-4 mr-1" /> Update Password
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Phone className="h-5 w-5" /> Contact Information</CardTitle>
          <CardDescription>Displayed on the website contact page and footer</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Email Address</Label>
              <Input
                placeholder="info@newbirth.ac.ke"
                value={settings.contact_info.email}
                onChange={(e) => updField("contact_info", "email", e.target.value)}
              />
            </div>
            <div>
              <Label>Phone Number</Label>
              <Input
                placeholder="+254 712 345 678"
                value={settings.contact_info.phone}
                onChange={(e) => updField("contact_info", "phone", e.target.value)}
              />
            </div>
            <div>
              <Label>WhatsApp Number</Label>
              <Input
                placeholder="+254 712 345 678"
                value={settings.contact_info.whatsapp}
                onChange={(e) => updField("contact_info", "whatsapp", e.target.value)}
              />
            </div>
            <div>
              <Label>Physical Address</Label>
              <Input
                placeholder="Nyahururu, Kenya"
                value={settings.contact_info.address}
                onChange={(e) => updField("contact_info", "address", e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Label>Google Maps Embed URL</Label>
              <Input
                placeholder="https://maps.google.com/..."
                value={settings.contact_info.map_embed}
                onChange={(e) => updField("contact_info", "map_embed", e.target.value)}
              />
            </div>
          </div>
          <Button onClick={() => saveKey("contact_info")} disabled={saving === "contact_info"}>
            <Save className="h-4 w-4 mr-1" /> {saving === "contact_info" ? "Saving…" : "Save Contact Info"}
          </Button>
        </CardContent>
      </Card>

      {/* Social Media */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5" /> Social Media Links</CardTitle>
          <CardDescription>Links shown in the website footer</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: "facebook", label: "Facebook URL" },
              { key: "twitter", label: "Twitter / X URL" },
              { key: "instagram", label: "Instagram URL" },
              { key: "linkedin", label: "LinkedIn URL" },
              { key: "youtube", label: "YouTube URL" },
            ].map(({ key, label }) => (
              <div key={key}>
                <Label>{label}</Label>
                <Input
                  placeholder={`https://`}
                  value={settings.social_links[key] ?? ""}
                  onChange={(e) => updField("social_links", key, e.target.value)}
                />
              </div>
            ))}
          </div>
          <Button onClick={() => saveKey("social_links")} disabled={saving === "social_links"}>
            <Save className="h-4 w-4 mr-1" /> {saving === "social_links" ? "Saving…" : "Save Social Links"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
