import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Send, Paperclip, Inbox } from "lucide-react";
import { toast } from "sonner";

interface Msg { id: string; sender_id: string; recipient_id: string; body: string; attachment_path: string | null; attachment_name: string | null; created_at: string; read: boolean; }
interface Student { id: string; full_name: string; email: string; }

export default function MessagesAdmin() {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selected, setSelected] = useState<Student | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("profiles").select("id, full_name, email").order("full_name");
      setStudents((data as Student[]) ?? []);
    })();
  }, []);

  useEffect(() => {
    if (!selected || !user) return;
    (async () => {
      const { data } = await supabase.from("messages").select("*")
        .or(`and(sender_id.eq.${user.id},recipient_id.eq.${selected.id}),and(sender_id.eq.${selected.id},recipient_id.eq.${user.id})`)
        .order("created_at");
      setMsgs((data as Msg[]) ?? []);
      // mark unread as read
      await supabase.from("messages").update({ read: true }).eq("sender_id", selected.id).eq("recipient_id", user.id).eq("read", false);
    })();

    const channel = supabase.channel(`admin-msg-${selected.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload: any) => {
        const m = payload.new as Msg;
        if ((m.sender_id === selected.id && m.recipient_id === user.id) || (m.sender_id === user.id && m.recipient_id === selected.id)) {
          setMsgs(prev => [...prev, m]);
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selected, user]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [msgs]);

  const send = async () => {
    if (!user || !selected || (!text.trim() && !file)) return;
    setSending(true);
    let path: string | null = null; let name: string | null = null;
    if (file) {
      const p = `${user.id}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("message-attachments").upload(p, file);
      if (upErr) { toast.error(upErr.message); setSending(false); return; }
      path = p; name = file.name;
    }
    const { error } = await supabase.from("messages").insert({
      sender_id: user.id, recipient_id: selected.id, body: text.trim(), attachment_path: path, attachment_name: name,
    });
    if (error) toast.error(error.message);
    setText(""); setFile(null); setSending(false);
  };

  const openAttach = async (path: string) => {
    const { data } = await supabase.storage.from("message-attachments").createSignedUrl(path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  return (
    <div className="container max-w-7xl py-8 animate-fade-in space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-primary flex items-center gap-2"><MessageSquare className="h-7 w-7" /> Messages</h1>
        <p className="text-sm text-muted-foreground mt-1">Private conversations with students.</p>
      </div>
      <div className="grid md:grid-cols-[280px_1fr] gap-4 h-[600px]">
        <Card className="overflow-hidden">
          <div className="p-3 border-b font-medium">Students</div>
          <ScrollArea className="h-[calc(600px-49px)]">
            {students.map(s => (
              <button key={s.id} onClick={() => setSelected(s)} className={`w-full text-left p-3 border-b hover:bg-muted/50 ${selected?.id === s.id ? "bg-muted" : ""}`}>
                <div className="font-medium text-sm truncate">{s.full_name || "—"}</div>
                <div className="text-xs text-muted-foreground truncate">{s.email}</div>
              </button>
            ))}
          </ScrollArea>
        </Card>
        <Card className="flex flex-col overflow-hidden">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground"><div className="text-center"><Inbox className="h-8 w-8 mx-auto mb-2" />Select a student</div></div>
          ) : (
            <>
              <div className="p-3 border-b"><div className="font-medium">{selected.full_name}</div><div className="text-xs text-muted-foreground">{selected.email}</div></div>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
                {msgs.length === 0 && <div className="text-center text-sm text-muted-foreground py-12">No messages yet</div>}
                {msgs.map(m => {
                  const mine = m.sender_id === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[75%] rounded-lg px-3 py-2 ${mine ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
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
                <Input placeholder={file ? `Attached: ${file.name}` : "Type a message…"} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
                <Button onClick={send} disabled={sending}><Send className="h-4 w-4" /></Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
