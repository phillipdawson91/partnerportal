import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import { q } from "@/services/queries";
import { usePortal } from "./usePortal";
import { ListSkeleton } from "./states";
import { cn } from "@/lib/utils";
import { MessageAlerts } from "./MessageAlerts";

/** Messages go to the partner owner of record in the CRM. */
export function ChatWidget() {
  const { partnerId, readOnly } = usePortal();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const qc = useQueryClient();
  const partner = useQuery({ ...q.partner(partnerId ?? ""), enabled: !!partnerId });
  const msgs = useQuery({ ...q.messages(partnerId ?? ""), enabled: !!partnerId && open });
  const end = useRef<HTMLDivElement>(null);
  // Tapping a message alert lands on ?chat=open: open the conversation and tidy the address.
  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.searchParams.get("chat") === "open") {
      setOpen(true); u.searchParams.delete("chat");
      window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    }
  }, []);
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [msgs.data?.length]);
  const send = useMutation({
    mutationFn: (t: string) => portalApi.sendMessage(t),
    onSuccess: () => { setText(""); void qc.invalidateQueries({ queryKey: ["messages", partnerId] }); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  if (!partnerId) return null;
  const managerName = partner.data?.manager.name ?? "your partner manager";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 md:bottom-5 md:right-5 h-12 rounded-full px-5 shadow-lg" aria-label={`Message ${managerName}`}>
          <MessageCircle className="h-5 w-5" aria-hidden /> <span className="hidden sm:inline">Message us</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Message {managerName}</SheetTitle>
          <SheetDescription>Your message goes straight to your partner manager, who replies here.</SheetDescription>
        </SheetHeader>
        <MessageAlerts who={managerName} />
        <div className="flex-1 space-y-3 overflow-y-auto py-4" aria-live="polite">
          {msgs.isLoading ? <ListSkeleton rows={3} /> : msgs.data?.length ? msgs.data.map((m) => (
            <div key={m.id} className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm", m.from === "partner" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
              <p className="text-xs font-semibold opacity-80">{m.author}</p>
              <p>{m.text}</p>
            </div>
          )) : <p className="text-sm text-muted-foreground">No messages yet. Say hello.</p>}
          <div ref={end} />
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate(text.trim()); }}>
          <label htmlFor="chat-text" className="sr-only">Your message</label>
          <Textarea id="chat-text" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message"
            disabled={readOnly} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
          <Button type="submit" size="icon" aria-label="Send" disabled={!text.trim() || send.isPending || readOnly}><Send className="h-4 w-4" /></Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
