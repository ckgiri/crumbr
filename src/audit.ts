import { classify } from "./classify.js";
import type { Category, CookieInfo, CookieInput, Issue } from "./types.js";

export interface AuditOptions {
  /** The page that was scanned, e.g. "https://example.com/". Used to spot third-party cookies and missing Secure flags. */
  site?: string;
  /**
   * Whether the visitor had consented when the cookies were collected. With "none" (the default, like a first visit),
   * analytics and marketing cookies are errors, because they must wait for consent.
   */
  consent?: "none" | "given";
  /** Longest acceptable lifetime for analytics and marketing cookies, in days. Default: 395 (13 months, the limit EU regulators such as France's CNIL recommend). */
  maxTrackingDays?: number;
  /** "Now" in milliseconds, for expiry checks. Default: Date.now(). */
  now?: number;
}

export interface Audit {
  /** Every cookie and storage item, classified, without duplicates. */
  cookies: CookieInfo[];
  byCategory: Record<Category, CookieInfo[]>;
  issues: Issue[];
  summary: Record<Category, number> & { total: number; errors: number; warnings: number };
  /** True when there are no errors. */
  ok: boolean;
}

const TRACKING: ReadonlySet<Category> = new Set(["analytics", "marketing"]);

function hostOf(site: string | undefined): { host: string; https: boolean } | undefined {
  if (!site) return undefined;
  try {
    const u = new URL(site);
    return { host: u.hostname.toLowerCase(), https: u.protocol === "https:" };
  } catch {
    return undefined;
  }
}

/** Same site, approximately: the cookie's domain is the page's host, a parent of it, or a subdomain of it. */
function firstParty(cookieDomain: string, host: string) {
  const d = cookieDomain.replace(/^\./, "").toLowerCase();
  return d === host || host.endsWith("." + d) || d.endsWith("." + host);
}

const label = (c: CookieInfo) => `"${c.name}"${c.vendor ? ` by ${c.vendor}` : ""}`;
const article = (word: string) => (/^[aeiou]/i.test(word) ? "an" : "a");

/**
 * Classify a set of cookies and storage items and list what needs attention.
 *
 * ```js
 * const report = audit(await context.cookies(), { site: "https://example.com" });
 * report.issues; // [{ code: "set-before-consent", severity: "error", cookie: "_ga", message: "…" }]
 * ```
 */
export function audit(items: Iterable<string | CookieInput> | null | undefined, options: AuditOptions = {}): Audit {
  const site = hostOf(options.site);
  const consent = options.consent ?? "none";
  const now = options.now ?? Date.now();
  const maxDays = options.maxTrackingDays ?? 395;

  const seen = new Set<string>();
  const cookies: CookieInfo[] = [];
  for (const item of items ?? []) {
    const info = classify(item);
    if (!info.name) continue;
    const key = `${info.type}|${info.name}|${(info.domain ?? "").replace(/^\./, "")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cookies.push(info);
  }

  const issues: Issue[] = [];
  const add = (c: CookieInfo, code: Issue["code"], severity: Issue["severity"], message: string) => issues.push({ code, severity, cookie: c.name, message });

  for (const c of cookies) {
    const input = c.input;
    if (consent === "none" && TRACKING.has(c.category)) {
      add(c, "set-before-consent", "error", `${label(c)} is ${article(c.category)} ${c.category} ${c.type === "cookie" ? "cookie" : c.type + " item"} that was set before the visitor gave consent. Load it only after consent.`);
    } else if (consent === "none" && c.category === "functional") {
      add(c, "set-before-consent", "warning", `${label(c)} is a functional ${c.type === "cookie" ? "cookie" : "item"} set before consent. Unless the visitor asked for this feature, it may need consent too.`);
    }
    if (!c.known) {
      add(c, "unknown", "warning", `${label(c)} isn't in crumbr's database${c.guess ? ` (it looks ${c.guess})` : ""}. Check what sets it, and add it to your cookie list.`);
    }
    if (c.type === "cookie" && TRACKING.has(c.category) && typeof input.expires === "number" && input.expires > 0) {
      const days = Math.round((input.expires * 1000 - now) / 86_400_000);
      if (days > maxDays) add(c, "long-lived", "warning", `${label(c)} lasts ${days} days. EU regulators recommend at most ${maxDays} days (13 months) for tracking cookies.`);
    }
    if (c.type === "cookie" && input.sameSite === "None" && input.secure === false) {
      add(c, "samesite-none-insecure", "error", `${label(c)} has SameSite=None without Secure, so browsers reject it.`);
    }
    if (c.type === "cookie" && site?.https && input.secure === false && c.category === "necessary") {
      add(c, "not-secure", "warning", `${label(c)} is missing the Secure flag on an HTTPS site, so it can leak over plain HTTP.`);
    }
    if (c.type === "cookie" && site && input.domain && !firstParty(input.domain, site.host)) {
      add(c, "third-party", "info", `${label(c)} is a third-party cookie from ${input.domain.replace(/^\./, "")}.`);
    }
  }

  const order: Record<Issue["severity"], number> = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);

  const byCategory: Record<Category, CookieInfo[]> = { necessary: [], functional: [], analytics: [], marketing: [], unknown: [] };
  for (const c of cookies) byCategory[c.category].push(c);
  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.filter((i) => i.severity === "warning").length;
  return {
    cookies,
    byCategory,
    issues,
    summary: {
      total: cookies.length,
      necessary: byCategory.necessary.length,
      functional: byCategory.functional.length,
      analytics: byCategory.analytics.length,
      marketing: byCategory.marketing.length,
      unknown: byCategory.unknown.length,
      errors,
      warnings,
    },
    ok: errors === 0,
  };
}
