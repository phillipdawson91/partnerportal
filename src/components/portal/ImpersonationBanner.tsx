import { Eye, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/auth/AuthProvider";
import { useNavigate } from "@tanstack/react-router";

export function ImpersonationBanner() {
  const { impersonation, setImpersonation } = useAuth();
  const navigate = useNavigate();
  if (!impersonation) return null;
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 bg-gradient-charcoal px-4 py-2.5 text-sm text-sidebar-foreground">
      <Eye className="h-4 w-4" aria-hidden />
      <span>
        Viewing as <strong>{impersonation.partnerName}</strong>. {impersonation.edit ? "Edit mode is on." : "Read-only."}
      </span>
      <div className="ml-auto flex gap-2">
        <Button size="sm" variant={impersonation.edit ? "secondary" : "default"}
          onClick={() => setImpersonation({ ...impersonation, edit: !impersonation.edit })}>
          <Pencil className="h-3.5 w-3.5" aria-hidden /> {impersonation.edit ? "Back to read-only" : "Edit"}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => { setImpersonation(null); void navigate({ to: "/admin" }); }}>
          <X className="h-3.5 w-3.5" aria-hidden /> Exit
        </Button>
      </div>
    </div>
  );
}
