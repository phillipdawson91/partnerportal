import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ListSkeleton } from "@/components/portal/states";
import { usePortal } from "@/components/portal/usePortal";
import { hubForTerritory } from "@/config/regions";
import { q } from "@/services/queries";

export const Route = createFileRoute("/_portal/regions/")({ component: MyRegion });

/** /regions: send each partner to their own territory's hub (staff land on the US hub). */
function MyRegion() {
  const { partnerId } = usePortal();
  const p = useQuery({ ...q.partner(partnerId ?? ""), enabled: !!partnerId });
  if (partnerId && p.isLoading) return <ListSkeleton rows={4} />;
  const hub = hubForTerritory(p.data?.territory ?? (partnerId ? null : "US"));
  return <Navigate to="/regions/$region" params={{ region: hub.slug }} replace />;
}
