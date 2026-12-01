import { useAuth } from "@/auth/AuthProvider";

/** Who we are acting as, and whether writes are allowed. */
export function usePortal() {
  const { me, impersonation } = useAuth();
  const partnerId = impersonation?.partnerId ?? me?.partnerId ?? null;
  const isStaff = me?.role === "yavrio_staff";
  const readOnly = isStaff && !!impersonation && !impersonation.edit;
  const canAdminTeam = isStaff ? !readOnly : me?.role === "partner_admin";
  return { me, partnerId, isStaff, readOnly, canAdminTeam, impersonation };
}
