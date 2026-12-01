import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/portal/Logo";
import { useAuth } from "@/auth/AuthProvider";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import { REFER_URL } from "@/config/links";

/**
 * Shown to someone who signed in with Microsoft but whose firm is not linked to a
 * Yavrio partner yet. Self-service: they ask once, Yavrio approves in SharePoint.
 */
export function RequestAccess() {
  const { me, signOut, refreshMe } = useAuth();
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [note, setNote] = useState("");
  const send = useMutation({
    mutationFn: () => portalApi.requestAccess({ company: company.trim(), jobTitle: jobTitle.trim(), note: note.trim() }),
    onSuccess: () => void refreshMe(),
  });
  const requested = me?.access === "requested" || send.isSuccess;
  const domain = me?.email.split("@")[1] ?? "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-soft">
        <Logo className="mb-6 h-8 w-auto" />
        {requested ? (
          <div role="status">
            <CheckCircle2 className="mb-3 h-8 w-8 text-primary" aria-hidden />
            <h1 className="text-2xl font-semibold">Request received</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Thanks, {me?.name.split(" ")[0]}. We will check {domain ? <strong>{domain}</strong> : "your firm"} against our partner list and email you at {me?.email}, usually within one business day.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              Not a Yavrio partner yet? <a className="font-semibold text-primary hover:underline" href="https://www.yavr.io" target="_blank" rel="noreferrer">Find out about the partner programme</a>.
            </p>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
            <h1 className="text-2xl font-semibold">Request access</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              You are signed in as {me?.email}, but your firm is not linked to the partner portal yet. Tell us who you work for and we will set you up.
            </p>
            <div className="mt-5 space-y-3">
              <div className="space-y-1.5"><Label htmlFor="ra-company">Company</Label><Input id="ra-company" required maxLength={120} autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="ra-job">Job title</Label><Input id="ra-job" required maxLength={80} autoComplete="organization-title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="ra-note">Anything we should know? (optional)</Label><Textarea id="ra-note" maxLength={500} rows={3} placeholder="For example, who your Yavrio contact is." value={note} onChange={(e) => setNote(e.target.value)} /></div>
            </div>
            {send.error && <p role="alert" className="mt-3 text-sm text-destructive">{friendlyMessage(send.error)}</p>}
            <Button type="submit" className="mt-5 h-11 w-full" disabled={send.isPending}>Request access</Button>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Want to refer a customer right now? <a className="text-primary hover:underline" href={REFER_URL} target="_blank" rel="noreferrer">Use our Statement of Requirements</a>.
            </p>
          </form>
        )}
        <button type="button" onClick={() => void signOut()} className="mt-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <LogOut className="h-3.5 w-3.5" aria-hidden />Sign out
        </button>
      </div>
    </div>
  );
}
