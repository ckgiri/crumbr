import { describe, expect, it } from "vitest";
import { audit, classify, databaseSize, parseCookieHeader, parseSetCookie, toConsentbar, toMarkdown } from "../src/index";
import { DATABASE, DOMAINS } from "../src/db";

const NOW = Date.UTC(2026, 11, 1);
const days = (d: number) => Math.floor(NOW / 1000) + d * 86_400;

describe("classify", () => {
  it("knows common cookies by exact name", () => {
    expect(classify("_ga")).toMatchObject({ vendor: "Google Analytics", category: "analytics", duration: "2 years", known: true });
    expect(classify("_fbp")).toMatchObject({ vendor: "Meta (Facebook) Pixel", category: "marketing", known: true });
    expect(classify("__cf_bm")).toMatchObject({ vendor: "Cloudflare", category: "necessary" });
    expect(classify("PHPSESSID").category).toBe("necessary");
    expect(classify("consentbar")).toMatchObject({ vendor: "consentbar", category: "necessary" });
  });

  it("matches prefixes, preferring the longest", () => {
    expect(classify("_ga_ABC123")).toMatchObject({ vendor: "Google Analytics", purpose: "Keeps the session state" });
    expect(classify("_hjSession_123456")).toMatchObject({ vendor: "Hotjar", duration: "30 minutes" });
    expect(classify("_hjSessionUser_123456")).toMatchObject({ vendor: "Hotjar", duration: "1 year" });
    expect(classify("_hjFirstSeen")).toMatchObject({ vendor: "Hotjar", purpose: "Session recording and heatmaps" });
    expect(classify("wordpress_logged_in_abc").category).toBe("necessary");
    expect(classify("intercom-session-xyz").category).toBe("functional");
  });

  it("matches regular expressions", () => {
    expect(classify("__Secure-next-auth.session-token").vendor).toBe("Auth.js (NextAuth)");
    expect(classify("authjs.csrf-token").category).toBe("necessary");
    expect(classify("__utmz").vendor).toBe("Google Analytics (legacy)");
    expect(classify("mp_0123abcd_mixpanel").vendor).toBe("Mixpanel");
  });

  it("only matches generic names on their own domain", () => {
    expect(classify({ name: "fr", domain: ".facebook.com" }).vendor).toBe("Meta (Facebook)");
    expect(classify({ name: "IDE", domain: ".doubleclick.net" }).category).toBe("marketing");
    expect(classify({ name: "YSC", domain: ".youtube.com" }).vendor).toBe("YouTube");
    expect(classify("fr").known).toBe(false);
    expect(classify({ name: "IDE", domain: "example.com" }).known).toBe(false);
    expect(classify({ name: "fr", domain: "notfacebook.com" }).known).toBe(false);
  });

  it("recognises ad-tech and analytics domains when the name is unknown", () => {
    expect(classify({ name: "uid", domain: ".criteo.com" })).toMatchObject({ vendor: "Criteo", category: "marketing", matchedBy: "domain", known: true });
    expect(classify({ name: "TDID", domain: "adsrvr.org" })).toMatchObject({ vendor: "The Trade Desk", category: "marketing" });
    expect(classify({ name: "UID", domain: ".scorecardresearch.com" })).toMatchObject({ vendor: "Comscore", category: "analytics", purpose: "Audience measurement" });
    expect(classify({ name: "khaos", domain: "pixel.rubiconproject.com" }).vendor).toBe("Magnite");
    // A known name still wins over the domain
    expect(classify({ name: "li_gc", domain: ".linkedin.com" })).toMatchObject({ category: "necessary", matchedBy: "name" });
    expect(classify({ name: "_ga", domain: ".example.com" }).matchedBy).toBe("name");
    // Look-alike domains don't count
    expect(classify({ name: "uid", domain: "notcriteo.com" }).known).toBe(false);
    expect(classify({ name: "uid", domain: "criteo.com.evil.test" }).known).toBe(false);
  });

  it("does not match near misses", () => {
    expect(classify("_gaming").known).toBe(false);
    expect(classify("_ga_").known).toBe(false); // a prefix needs something after it
    expect(classify("ga").known).toBe(false);
    expect(classify("__utmx").known).toBe(false);
  });

  it("guesses unknown names without claiming to know them", () => {
    expect(classify("my_session")).toMatchObject({ known: false, category: "unknown", guess: "necessary" });
    expect(classify("site_lang")).toMatchObject({ known: false, guess: "functional" });
    expect(classify("abc123").guess).toBeUndefined();
  });

  it("keeps the type and domain", () => {
    expect(classify({ name: "AMP_abc", type: "localStorage" })).toMatchObject({ type: "localStorage", vendor: "Amplitude" });
    expect(classify({ name: "_ga", domain: ".example.com" }).domain).toBe(".example.com");
  });
});

describe("database", () => {
  it("is consistent", () => {
    expect(databaseSize).toBe(DATABASE.length + DOMAINS.length);
    expect(DATABASE.length).toBeGreaterThan(90);
    expect(new Set(DOMAINS.map((d) => d.domain)).size).toBe(DOMAINS.length);
    const categories = new Set(["necessary", "functional", "analytics", "marketing"]);
    const seen = new Set<string>();
    for (const e of DATABASE) {
      expect(categories.has(e.category), e.pattern).toBe(true);
      expect(e.vendor.length, e.pattern).toBeGreaterThan(0);
      expect(e.purpose.length, e.pattern).toBeGreaterThan(0);
      if (e.pattern.startsWith("/")) expect(() => new RegExp(e.pattern.slice(1, -1))).not.toThrow();
      const key = e.pattern + "@" + (e.domain ?? "");
      expect(seen.has(key), `duplicate ${key}`).toBe(false);
      seen.add(key);
    }
  });
});

describe("parse", () => {
  it("parses Set-Cookie headers", () => {
    const c = parseSetCookie("_ga=GA1.1.1; Max-Age=63072000; Domain=.Example.com; Path=/; Secure; HttpOnly; SameSite=lax", NOW)!;
    expect(c).toMatchObject({ name: "_ga", value: "GA1.1.1", domain: ".example.com", path: "/", secure: true, httpOnly: true, sameSite: "Lax" });
    expect(c.expires).toBe(days(730));
    expect(parseSetCookie("sid=1; Expires=Wed, 01 Dec 2027 00:00:00 GMT")!.expires).toBe(Date.UTC(2027, 11, 1) / 1000);
    expect(parseSetCookie("sid=1")!).toMatchObject({ expires: -1, secure: false, httpOnly: false });
    expect(parseSetCookie("a=1; Expires=Wed, 01 Dec 2027 00:00:00 GMT; Max-Age=60", NOW)!.expires).toBe(days(0) + 60);
    expect(parseSetCookie("=nameless")).toBeNull();
    expect(parseSetCookie(42 as never)).toBeNull();
  });

  it("parses Cookie headers and document.cookie", () => {
    expect(parseCookieHeader("_ga=GA1.1; _fbp=fb.1; flag")).toEqual([
      { name: "_ga", value: "GA1.1", type: "cookie" },
      { name: "_fbp", value: "fb.1", type: "cookie" },
      { name: "flag", value: "", type: "cookie" },
    ]);
    expect(parseCookieHeader("")).toEqual([]);
  });
});

describe("audit", () => {
  const site = "https://www.example.com/";
  const items = [
    { name: "__cf_bm", domain: ".example.com", secure: true, expires: days(0) },
    { name: "PHPSESSID", domain: "www.example.com", secure: false },
    { name: "_ga", domain: ".example.com", expires: days(730), secure: false },
    { name: "_fbp", domain: ".example.com", expires: days(90) },
    { name: "IDE", domain: ".doubleclick.net", secure: true, sameSite: "None" as const, expires: days(390) },
    { name: "intercom-id-abc", domain: ".example.com" },
    { name: "mystery", domain: ".example.com" },
    { name: "tracker", domain: ".ads.test", sameSite: "None" as const, secure: false },
    { name: "AMP_abc", type: "localStorage" as const },
    { name: "_ga", domain: "example.com" }, // duplicate of the _ga above (leading dot differs)
  ];
  const report = audit(items, { site, now: NOW });

  it("classifies and groups everything once", () => {
    expect(report.summary).toMatchObject({ total: 9, necessary: 2, functional: 1, analytics: 2, marketing: 2, unknown: 2 });
    expect(report.byCategory.analytics.map((c) => c.name)).toEqual(["_ga", "AMP_abc"]);
  });

  it("flags tracking set before consent as errors, functional as warnings", () => {
    const before = report.issues.filter((i) => i.code === "set-before-consent");
    expect(before.filter((i) => i.severity === "error").map((i) => i.cookie)).toEqual(["_ga", "_fbp", "IDE", "AMP_abc"]);
    expect(before.filter((i) => i.severity === "warning").map((i) => i.cookie)).toEqual(["intercom-id-abc"]);
    expect(report.ok).toBe(false);
  });

  it("flags unknown, long-lived, insecure and third-party cookies", () => {
    const by = (code: string) => report.issues.filter((i) => i.code === code).map((i) => i.cookie);
    expect(by("unknown")).toEqual(["mystery", "tracker"]);
    expect(by("long-lived")).toEqual(["_ga"]); // 730 days > 395; IDE's 390 days is within the limit
    expect(by("samesite-none-insecure")).toEqual(["tracker"]);
    expect(by("not-secure")).toEqual(["PHPSESSID"]);
    expect(by("third-party")).toEqual(["IDE", "tracker"]);
  });

  it("lists errors first and explains each issue", () => {
    expect(report.issues[0]!.severity).toBe("error");
    expect(report.issues.at(-1)!.severity).toBe("info");
    expect(report.issues.find((i) => i.cookie === "_ga" && i.code === "long-lived")!.message).toMatch(/730 days.*395 days/);
  });

  it("allows tracking after consent", () => {
    const after = audit([{ name: "_ga", domain: ".example.com" }, "_fbp"], { site, consent: "given", now: NOW });
    expect(after.ok).toBe(true);
    expect(after.issues).toEqual([]);
  });

  it("accepts plain names, empty input and odd values", () => {
    expect(audit(["_ga", "", "_gid"]).summary.total).toBe(2);
    expect(audit(null).summary.total).toBe(0);
    expect(audit([]).ok).toBe(true);
    expect(audit(["_ga"], { site: "not a url" }).issues.map((i) => i.code)).toEqual(["set-before-consent"]);
  });
});

describe("reports", () => {
  const report = audit(
    [
      { name: "__cf_bm", domain: ".example.com" },
      { name: "_ga", domain: ".example.com" },
      { name: "_gid", domain: ".example.com" },
      { name: "_fbp", domain: ".example.com" },
      { name: "weird|name", domain: ".example.com" },
    ],
    { site: "https://example.com", now: NOW },
  );

  it("writes a Markdown cookie table", () => {
    const md = toMarkdown(report);
    expect(md).toContain("## Cookies on this site");
    expect(md).toContain("### Strictly necessary");
    expect(md).toContain("| `_ga` | Google Analytics | Tells visitors apart | 2 years | Cookie |");
    expect(md).toContain("### Not yet classified");
    expect(md).toContain("`weird\\|name`");
    expect(md.indexOf("Strictly necessary")).toBeLessThan(md.indexOf("### Analytics"));
    expect(toMarkdown(report, { title: "Our cookies" })).toContain("## Our cookies");
  });

  it("builds consentbar purposes", () => {
    const { purposes, unclassified } = toConsentbar(report);
    expect(purposes.map((p) => p.id)).toEqual(["essential", "analytics", "marketing"]);
    expect(purposes[0]).toMatchObject({ id: "essential", required: true, dataItems: ["Cloudflare: __cf_bm"] });
    expect(purposes[1]).toEqual({
      id: "analytics",
      title: "Analytics",
      description: "Helps us understand how visitors use the site. Used by Google Analytics.",
      dataItems: ["Google Analytics: _ga, _gid"],
    });
    expect(unclassified).toEqual(["weird|name"]);
  });

  it("always includes an essential purpose", () => {
    expect(toConsentbar(audit([])).purposes).toEqual([{ id: "essential", title: "Essential", description: "Keeps the site working and secure.", required: true }]);
  });
});
