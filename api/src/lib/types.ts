// Mirrors src/types/portal.ts in the web app. Keep the two in step.
export type Erp = "Business Central" | "Finance & Operations";
export type Region = "UK" | "EU" | "US" | "Canada" | "Singapore";
export type ResourceType =
  | "Sales and product info" | "Sales plays" | "Customer stories" | "Interactive demos" | "Webinars"
  | "How-to guides" | "Pricing" | "Tools and calculators" | "Brand assets" | "Legal";
export type ResourceFormat = "pdf" | "deck" | "doc" | "sheet" | "video" | "image" | "demo" | "link" | "zip" | "other";

export interface Resource {
  id: string; title: string; type: ResourceType; erp: Erp[]; regions: Region[];
  thumbnailUrl: string; viewUrl: string; downloadUrl: string | null;
  description?: string | undefined; format?: ResourceFormat; updatedOn?: string; addedOn?: string;
  featured?: boolean; sizeBytes?: number | undefined; managed?: boolean;
}
export interface ResourceLink { url: string; embed: boolean }
export interface EnablementModule {
  id: string; step: number; title: string; summary: string; minutes: number;
  audience: "Everyone" | "Sales" | "Presales and consultants"; resources: Resource[];
}
