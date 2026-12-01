import { DATABASE, DOMAINS, type Entry } from "./db.js";
import type { Category, CookieInfo, CookieInput } from "./types.js";

type Matcher = { entry: Entry; test: (name: string) => boolean; rank: number };

// Exact names beat regular expressions, which beat prefixes; longer prefixes beat shorter ones ("_hjSession_*" before "_hj*").
const matchers: Matcher[] = DATABASE.map((entry): Matcher => {
  const p = entry.pattern;
  if (p.length > 2 && p.startsWith("/") && p.endsWith("/")) {
    const re = new RegExp(p.slice(1, -1));
    return { entry, test: (n) => re.test(n), rank: 2_000 };
  }
  if (p.endsWith("*")) {
    const prefix = p.slice(0, -1);
    return { entry, test: (n) => n.startsWith(prefix) && n.length > prefix.length, rank: 1_000 + prefix.length };
  }
  return { entry, test: (n) => n === p, rank: 3_000 };
}).sort((a, b) => b.rank - a.rank);

const exact = new Map<string, Matcher[]>();
for (const m of matchers) if (m.rank === 3_000) exact.set(m.entry.pattern, [...(exact.get(m.entry.pattern) ?? []), m]);

const onDomain = (cookieDomain: string | undefined, entryDomain: string | undefined) => {
  if (!entryDomain) return true;
  if (!cookieDomain) return false;
  const d = cookieDomain.replace(/^\./, "").toLowerCase();
  return d === entryDomain || d.endsWith("." + entryDomain);
};

/** A best guess for names that aren't in the database. Shown as a hint only; never used to raise issues. */
function guess(name: string): Category {
  const n = name.toLowerCase();
  if (/consent|cookie_?pref|gdpr|ccpa|opt_?out/.test(n)) return "necessary";
  if (/(^|[_.-])(sess(ion)?|sid|csrf|xsrf|auth|token|lb|route)([_.-]|$)|session/.test(n)) return "necessary";
  if (/(^|[_.-])(lang|locale|currency|theme|tz|timezone)([_.-]|$)/.test(n)) return "functional";
  return "unknown";
}

/**
 * Classify one cookie or storage item by its name (and domain, for generic names).
 *
 * ```js
 * classify("_ga")            // { vendor: "Google Analytics", category: "analytics", duration: "2 years", known: true, … }
 * classify({ name: "fr", domain: ".facebook.com" }) // Meta, marketing
 * ```
 */
export function classify(cookie: string | CookieInput): CookieInfo {
  const input: CookieInput = typeof cookie === "string" ? { name: cookie } : cookie;
  const name = String(input?.name ?? "");
  const type = input?.type ?? "cookie";
  const candidates = exact.get(name) ?? matchers;
  const hit = candidates.find((m) => m.test(name) && onDomain(input?.domain, m.entry.domain)) ?? (candidates !== matchers ? matchers.find((m) => m.rank < 3_000 && m.test(name) && onDomain(input?.domain, m.entry.domain)) : undefined);
  if (hit) {
    const e = hit.entry;
    return { name, domain: input.domain, type, category: e.category, vendor: e.vendor, purpose: e.purpose, duration: e.duration ?? "", known: true, matchedBy: "name", input };
  }
  // A cookie on an ad-tech or analytics company's own domain belongs to that company, whatever its name.
  const owner = input?.domain ? DOMAINS.find((d) => onDomain(input.domain, d.domain)) : undefined;
  if (owner) {
    const purpose = owner.category === "analytics" ? "Audience measurement" : "Advertising and cross-site tracking";
    return { name, domain: input.domain, type, category: owner.category, vendor: owner.vendor, purpose, duration: "", known: true, matchedBy: "domain", input };
  }
  const g = guess(name);
  return { name, domain: input.domain, type, category: "unknown", vendor: "", purpose: "", duration: "", known: false, ...(g !== "unknown" ? { guess: g } : {}), input };
}

/** How many cookie and domain entries the built-in database has. */
export const databaseSize = DATABASE.length + DOMAINS.length;
