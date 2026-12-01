import type { Region } from "@/types/portal";
import type { Market } from "./pricing";

/** Regional hubs: one page per partner territory, at /regions/<slug>. */
export interface RegionHub {
  slug: "us" | "canada" | "uk" | "eu";
  region: Region;
  name: string;
  /** "in the United States", for headings. */
  inName: string;
  /** "the United States", for "made for ..." text. */
  theName: string;
  /** Locale used to format money, so US partners see $59 and Canadian partners CA$79. */
  locale: string;
  currency: "USD" | "CAD" | "GBP" | "EUR";
  /** Pricing market in src/config/pricing.ts, when list prices exist for the region. */
  market: Market | null;
}

export const REGION_HUBS: RegionHub[] = [
  { slug: "us", region: "US", name: "United States", inName: "in the United States", theName: "the United States", locale: "en-US", currency: "USD", market: "US" },
  { slug: "canada", region: "Canada", name: "Canada", inName: "in Canada", theName: "Canada", locale: "en-US", currency: "CAD", market: "CA" },
  { slug: "uk", region: "UK", name: "United Kingdom", inName: "in the United Kingdom", theName: "the United Kingdom", locale: "en-GB", currency: "GBP", market: "UK" },
  { slug: "eu", region: "EU", name: "Europe", inName: "in Europe", theName: "Europe", locale: "en-IE", currency: "EUR", market: null },
];

export const hubBySlug = (slug: string) => REGION_HUBS.find((h) => h.slug === slug.toLowerCase()) ?? null;
/** A partner's home hub from their territory. Singapore and unknown territories use the UK hub. */
export const hubForTerritory = (t: Region | null | undefined) => REGION_HUBS.find((h) => h.region === t) ?? REGION_HUBS[2]!;

/** Flag artwork in /public/flags (flag-icons, MIT). Real images, because Windows does not draw emoji flags. */
export const REGION_FLAG: Record<Region, string> = { UK: "/flags/gb.svg", EU: "/flags/eu.svg", US: "/flags/us.svg", Canada: "/flags/ca.svg", Singapore: "/flags/sg.svg" };
