import type { Audit } from "./audit.js";
import type { Category, CookieInfo } from "./types.js";

const TITLES: Record<Category, string> = {
  necessary: "Strictly necessary",
  functional: "Functional",
  analytics: "Analytics",
  marketing: "Marketing",
  unknown: "Not yet classified",
};

const INTRO: Record<Category, string> = {
  necessary: "Needed for the site to work, such as security, sign-in and load balancing. These don't need consent.",
  functional: "Remember choices and power features like chat.",
  analytics: "Help us understand how visitors use the site.",
  marketing: "Used to show and measure ads.",
  unknown: "We are still checking what these do.",
};

const ORDER: Category[] = ["necessary", "functional", "analytics", "marketing", "unknown"];
const cell = (s: string) => (s || "–").replace(/\|/g, "\\|").replace(/\n/g, " ");
const where = (c: CookieInfo) => (c.type === "cookie" ? "Cookie" : c.type === "localStorage" ? "Local storage" : "Session storage");

/** A cookie policy table in Markdown, grouped by category, ready for a privacy page. */
export function toMarkdown(report: Audit, options: { title?: string } = {}): string {
  const out: string[] = [`## ${options.title ?? "Cookies on this site"}`, ""];
  for (const cat of ORDER) {
    const list = report.byCategory[cat];
    if (!list.length) continue;
    out.push(`### ${TITLES[cat]}`, "", INTRO[cat], "", "| Name | Provider | Purpose | Duration | Type |", "|---|---|---|---|---|");
    for (const c of list) out.push(`| \`${cell(c.name)}\` | ${cell(c.vendor)} | ${cell(c.purpose)} | ${cell(c.duration)} | ${where(c)} |`);
    out.push("");
  }
  return out.join("\n");
}

/** One consentbar purpose. See https://www.npmjs.com/package/consentbar */
export interface ConsentbarPurpose {
  id: string;
  title: string;
  description: string;
  required?: boolean;
  dataItems?: string[];
}

const PURPOSE: Record<Exclude<Category, "unknown">, { id: string; title: string; text: string; required?: boolean }> = {
  necessary: { id: "essential", title: "Essential", text: "Keeps the site working and secure", required: true },
  functional: { id: "functional", title: "Functional", text: "Remembers your choices and powers features" },
  analytics: { id: "analytics", title: "Analytics", text: "Helps us understand how visitors use the site" },
  marketing: { id: "marketing", title: "Marketing", text: "Shows and measures ads" },
};

/**
 * Turn a scan into consentbar purposes: one per category found, with the vendors named in the description and the
 * cookies listed in `dataItems`. Review the wording before you publish it.
 *
 * ```js
 * createConsentBar({ purposes: toConsentbar(report).purposes, notice: { … } })
 * ```
 */
export function toConsentbar(report: Audit): { purposes: ConsentbarPurpose[]; unclassified: string[] } {
  const purposes: ConsentbarPurpose[] = [];
  for (const cat of ["necessary", "functional", "analytics", "marketing"] as const) {
    const list = report.byCategory[cat];
    if (!list.length && cat !== "necessary") continue;
    const p = PURPOSE[cat];
    const byVendor = new Map<string, string[]>();
    for (const c of list) byVendor.set(c.vendor || "Other", [...(byVendor.get(c.vendor || "Other") ?? []), c.name]);
    const vendors = [...byVendor.keys()];
    const purpose: ConsentbarPurpose = {
      id: p.id,
      title: p.title,
      description: vendors.length ? `${p.text}. Used by ${vendors.join(", ")}.` : `${p.text}.`,
    };
    if (p.required) purpose.required = true;
    if (list.length) purpose.dataItems = [...byVendor].map(([vendor, names]) => `${vendor}: ${names.join(", ")}`);
    purposes.push(purpose);
  }
  return { purposes, unclassified: report.byCategory.unknown.map((c) => c.name) };
}
