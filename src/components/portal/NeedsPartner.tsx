import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./states";
import { usePortal } from "./usePortal";

/** Staff without a chosen partner see a prompt instead of partner pages. */
export function NeedsPartner({ children }: { children: (partnerId: string) => ReactNode }) {
  const { partnerId } = usePortal();
  if (!partnerId) return (
    <EmptyState title="Choose a partner to view" body="Pick a partner in Admin and choose View as partner."
      action={<Button asChild><Link to="/admin">Go to Admin</Link></Button>} />
  );
  return <>{children(partnerId)}</>;
}
