import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageSquare, Send, Paperclip } from "lucide-react";
import { toast } from "sonner";

interface Msg { id: string; sender_id: string; recipient_id: string; body: string; attachment_path: string | null; attachment_name: string | null; created_at: string; }

export default function MyMessages() {
  const { user } = useAuth();
  const [adminId, setAdminId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("user_roles").select("user_id").eq("role", "admin").limit(1).maybeSingle();
      if (data) setAdminId(data.user_id);
    })();
  }, []);

  useEffect(() => {
    if (!user || !adminId) return;
    (async () => {
      const { data } = await supabase.from("messages").select("*")
        .or(`and(sender_id.eq.${user.id},recipient_id.eq.${adminId}),and(sender_id.eq.${adminId},recipient_id.eq.${user.id})`)
        .order("created_at");
      setMsgs((data as Msg[]) ?? []);
      await supabase.from("messages").update({ read: true }).eq("sender_id", adminId).eq("recipient_id", user.id).eq("read", false);
    })();

    const channel = supabase.channel(`stu-msg-${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload: any) => {
        const m = payload.new as Msg;
        if ((m.sender_id === user.id && m.recipient_id === adminId) || (m.sender_id === adminId && m.recipient_id === user.id)) {
          setMsgs(prev => [...prev, m]);
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, adminId]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [msgs]);

  const send = async () => {
    if (!user || !adminId || (!text.trim() && !file)) return;
    setSending(true);
    let path: string | null = null; let name: string | null = null;
    if (file) {
      const p = `${user.id}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("message-attachments").upload(p, file);
      if (upErr) { toast.error(upErr.message); setSending(false); return; }
      path = p; name = file.name;
    }
    const { error } = await supabase.from("messages").insert({
      sender_id: user.id, recipient_id: adminId, body: text.trim(), attachment_path: path, attachment_name: name,
    });
    if (error) toast.error(error.message);
    setText(""); setFile(null); setSending(false);
  };

  const openAttach = async (p: string) => {
    const { data } = await supabase.storage.from("message-attachments").createSignedUrl(p, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  return (
    <Card className="flex flex-col h-[500px]">
      <CardHeader><CardTitle className="flex items-center gap-2"><MessageSquare className="h-5 w-5" /> Chat with Admin</CardTitle></CardHeader>
      <CardContent className="flex-1 flex flex-col p-0">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
          {msgs.length === 0 && <div className="text-center text-sm text-muted-foreground py-12">No messages yet. Say hi!</div>}
          {msgs.map(m => {
            const mine = m.sender_id === user?.id;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-lg px-3 py-2 ${mine ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  {m.body && <div className="text-sm whitespace-pre-wrap">{m.body}</div>}
                  {m.attachment_path && <button className="text-xs underline mt-1" onClick={() => openAttach(m.attachment_path!)}>📎 {m.attachment_name}</button>}
                  <div className="text-[10px] opacity-70 mt-1">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="border-t p-3 flex gap-2 items-center">
          <label className="cursor-pointer">
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <Paperclip className="h-5 w-5 text-muted-foreground hover:text-foreground" />
          </label>
          <Input placeholder={file ? `Attached: ${file.name}` : "Type a message…"} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} disabled={!adminId} />
          <Button onClick={send} disabled={sending || !adminId}><Send className="h-4 w-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}
