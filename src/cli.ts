#!/usr/bin/env node
import { audit, type Audit } from "./audit.js";
import { classify } from "./classify.js";
import { toConsentbar, toMarkdown } from "./report.js";
import type { CookieInput } from "./types.js";

const HELP = `crumbr: find every cookie your site sets

Usage
  crumbr scan <url> [options]     Open the page in a browser, list its cookies and storage, and flag problems
  crumbr classify <name>...       Look up cookie names, e.g. crumbr classify _ga _fbp

Scan options
  --json            Print the full report as JSON
  --markdown        Print a cookie policy table in Markdown
  --consentbar      Print consentbar purposes as JSON
  --wait <ms>       Extra time to wait after the page loads (default 3000)
  --channel <name>  Use an installed browser, e.g. chrome or msedge
  --fail-on <level> Exit with code 1 on "error" (default), "warning" or "none"
  --domain <name>   For classify: the cookie's domain, for generic names like "fr"

The scan needs Playwright: npm install -D playwright && npx playwright install chromium
(or playwright-core with --channel chrome to use the Chrome you already have).`;

function args(argv: string[]) {
  const flags: Record<string, string | boolean> = {};
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (["wait", "channel", "fail-on", "domain"].includes(key) && next !== undefined) {
        flags[key] = next;
        i++;
      } else flags[key] = true;
    } else rest.push(a);
  }
  return { flags, rest };
}

async function loadBrowser(): Promise<any> {
  for (const name of ["playwright", "playwright-core"]) {
    try {
      const mod: any = await import(name);
      return mod.chromium ?? mod.default?.chromium;
    } catch {
      /* try the next one */
    }
  }
  return undefined;
}

export async function scanPage(url: string, options: { wait?: number; channel?: string } = {}): Promise<CookieInput[]> {
  const chromium = await loadBrowser();
  if (!chromium) throw new Error("crumbr scan needs Playwright.\n  npm install -D playwright && npx playwright install chromium\n  (or install playwright-core and pass --channel chrome)");
  const browser = await chromium.launch({ headless: true, ...(options.channel ? { channel: options.channel } : {}) });
  try {
    // A fresh context is a first visit: no stored consent, no earlier cookies.
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "load", timeout: 45_000 });
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => undefined);
    await page.waitForTimeout(options.wait ?? 3000);
    const cookies: CookieInput[] = (await context.cookies()).map((c: any) => ({ ...c, type: "cookie" }));
    const storage: { local: string[]; session: string[] } = await page
      .evaluate(() => {
        const keys = (s: Storage) => Array.from({ length: s.length }, (_, i) => s.key(i) ?? "").filter(Boolean);
        try {
          return { local: keys(localStorage), session: keys(sessionStorage) };
        } catch {
          return { local: [], session: [] };
        }
      })
      .catch(() => ({ local: [], session: [] }));
    for (const name of storage.local) cookies.push({ name, type: "localStorage" });
    for (const name of storage.session) cookies.push({ name, type: "sessionStorage" });
    return cookies;
  } finally {
    await browser.close();
  }
}

const SYMBOL = { error: "x", warning: "!", info: "i" } as const;

export function formatText(report: Audit, url: string): string {
  const s = report.summary;
  const lines = [
    `crumbr scan of ${url}`,
    "",
    `${s.total} items: ${s.necessary} necessary, ${s.functional} functional, ${s.analytics} analytics, ${s.marketing} marketing, ${s.unknown} unknown`,
    "",
  ];
  for (const cat of ["necessary", "functional", "analytics", "marketing", "unknown"] as const) {
    const list = report.byCategory[cat];
    if (!list.length) continue;
    lines.push(`${cat.toUpperCase()}`);
    for (const c of list) {
      const where = c.type === "cookie" ? (c.domain ? c.domain.replace(/^\./, "") : "") : c.type;
      lines.push(`  ${c.name.padEnd(28)} ${(c.vendor || (c.guess ? `looks ${c.guess}` : "?")).padEnd(26)} ${where}`);
    }
    lines.push("");
  }
  if (report.issues.length) {
    lines.push("ISSUES");
    for (const i of report.issues) lines.push(`  [${SYMBOL[i.severity]}] ${i.message}`);
    lines.push("");
  }
  lines.push(report.ok ? "No errors." : `${s.errors} error(s), ${s.warnings} warning(s).`);
  return lines.join("\n");
}

async function main(argv: string[]) {
  const { flags, rest } = args(argv);
  const [command, ...params] = rest;
  if (!command || flags.help || flags.h) {
    console.log(HELP);
    return 0;
  }

  if (command === "classify") {
    if (!params.length) {
      console.error("Give one or more cookie names, e.g. crumbr classify _ga _fbp");
      return 2;
    }
    const domain = typeof flags.domain === "string" ? flags.domain : undefined;
    for (const name of params) {
      const c = classify({ name, domain });
      console.log(c.known ? `${name}: ${c.category} · ${c.vendor} · ${c.purpose}${c.duration ? ` · ${c.duration}` : ""}` : `${name}: unknown${c.guess ? ` (looks ${c.guess})` : ""}`);
    }
    return 0;
  }

  if (command === "scan") {
    const url = params[0];
    if (!url || !/^https?:\/\//i.test(url)) {
      console.error("Give a full URL, e.g. crumbr scan https://example.com");
      return 2;
    }
    const wait = typeof flags.wait === "string" ? Number(flags.wait) : undefined;
    const items = await scanPage(url, { wait: Number.isFinite(wait) ? wait : undefined, channel: typeof flags.channel === "string" ? flags.channel : undefined });
    const report = audit(items, { site: url });
    if (flags.json) console.log(JSON.stringify({ url, ...report, cookies: report.cookies.map(({ input, ...c }) => c), byCategory: undefined }, null, 2));
    else if (flags.markdown) console.log(toMarkdown(report));
    else if (flags.consentbar) console.log(JSON.stringify(toConsentbar(report), null, 2));
    else console.log(formatText(report, url));
    const failOn = typeof flags["fail-on"] === "string" ? flags["fail-on"] : "error";
    if (failOn === "error" && !report.ok) return 1;
    if (failOn === "warning" && (report.summary.errors || report.summary.warnings)) return 1;
    return 0;
  }

  console.error(`Unknown command "${command}".\n\n${HELP}`);
  return 2;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  },
);
