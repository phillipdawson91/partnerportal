import type { JobRole } from "@/types/portal";
/** The most people a partner firm can have on its team. */
export const TEAM_CAP = 10;
export const JOB_ROLES: JobRole[] = ["Partner lead", "Sales", "Presales", "Consultant", "Other"];
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
