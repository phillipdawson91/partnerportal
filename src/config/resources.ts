import type { Erp, Region, ResourceFormat, ResourceType } from "@/types/portal";

/** Display order of resource categories. The API maps SharePoint folders onto these names. */
export const RESOURCE_TYPES: ResourceType[] = [
  "Sales and product info", "Sales plays", "Customer stories", "Interactive demos", "Webinars",
  "How-to guides", "Pricing", "Tools and calculators", "Brand assets", "Legal",
];
export const REGIONS: Region[] = ["UK", "EU", "US", "Canada", "Singapore"];
export const ERPS: Erp[] = ["Business Central", "Finance & Operations"];


export const FORMAT_LABEL: Record<ResourceFormat, string> = {
  pdf: "PDF", deck: "Slides", doc: "Document", sheet: "Spreadsheet", video: "Video", image: "Image",
  demo: "Interactive demo", link: "Web page", zip: "ZIP", other: "File",
};

/** A resource counts as new for this many days after it was added, and as updated after a change. */
export const NEW_FOR_DAYS = 30;
