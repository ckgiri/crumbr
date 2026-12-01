<div align="center">

<h1>crumbr</h1>

<h3>Find every cookie your site sets, and the ones set before consent.</h3>

<p>
  <a href="https://www.npmjs.com/package/crumbr"><img src="https://img.shields.io/npm/v/crumbr?color=blue" alt="npm version"></a>
  <a href="https://github.com/ckgiri/crumbr/actions/workflows/ci.yml"><img src="https://github.com/ckgiri/crumbr/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/crumbr?activeTab=dependencies"><img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="zero dependencies"></a>
  <a href="https://www.npmjs.com/package/crumbr"><img src="https://img.shields.io/npm/types/crumbr" alt="TypeScript types included"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/crumbr" alt="MIT license"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/contributions-welcome-brightgreen" alt="contributions welcome"></a>
</p>

<p>
  <a href="#installation">Installation</a> ·
  <a href="#scan-a-site">Scan a site</a> ·
  <a href="#in-your-code">In your code</a> ·
  <a href="#what-it-checks">What it checks</a> ·
  <a href="#cookie-policy-table">Cookie policy</a> ·
  <a href="#with-consentbar">With consentbar</a> ·
  <a href="#in-ci">In CI</a> ·
  <a href="#api">API</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="#sponsors">Sponsors</a>
</p>

</div>

**crumbr** is a lightweight, zero-dependency cookie scanner and classifier. It opens your page like a first-time visitor, lists every cookie and storage item, tells you who set each one and why (necessary, functional, analytics or marketing), and flags the ones that were set **before the visitor gave consent**, the most common privacy violation behind cookie fines under GDPR, the ePrivacy rules, CCPA and India's DPDP Act. Then it writes your cookie policy table and your consent banner settings for you.

```bash
npx crumbr scan https://example.com
```

```
crumbr scan of https://example.com

6 items: 1 necessary, 0 functional, 2 analytics, 1 marketing, 2 unknown

NECESSARY
  PHPSESSID                    PHP                        example.com
ANALYTICS
  _ga                          Google Analytics           example.com
  _hjSessionUser_1             Hotjar                     localStorage
MARKETING
  _fbp                         Meta (Facebook) Pixel      example.com
UNKNOWN
  site_lang                    looks functional           example.com
  checkout_step                ?                          sessionStorage

ISSUES
  [x] "_ga" by Google Analytics is an analytics cookie that was set before the visitor gave consent. Load it only after consent.
  [x] "_fbp" by Meta (Facebook) Pixel is a marketing cookie that was set before the visitor gave consent. Load it only after consent.
  [x] "_hjSessionUser_1" by Hotjar is an analytics localStorage item that was set before the visitor gave consent. Load it only after consent.
  [!] "_ga" by Google Analytics lasts 400 days. EU regulators recommend at most 395 days (13 months) for tracking cookies.
  [!] "site_lang" isn't in crumbr's database (it looks functional). Check what sets it, and add it to your cookie list.
  [!] "checkout_step" isn't in crumbr's database. Check what sets it, and add it to your cookie list.

3 error(s), 3 warning(s).
```

## ✨ Features

- 🔎 **Real scan**: opens the page in a real browser as a first-time visitor and collects cookies (including `HttpOnly` and third-party ones), `localStorage` and `sessionStorage`
- 🏷️ **Classifies**: 150 entries covering the cookies and ad-tech domains of Google, Meta, Microsoft, LinkedIn, TikTok, Hotjar, HubSpot, Stripe, Cloudflare, Shopify, WordPress, consent tools and 40+ ad networks
- 🚨 **Set before consent**: analytics and marketing items present on a first visit are errors; functional ones are warnings
- ⏳ **Too long-lived**: tracking cookies that outlast 13 months, the limit EU regulators such as France's CNIL recommend
- 🔐 **Insecure flags**: `SameSite=None` without `Secure`, and session cookies without `Secure` on HTTPS
- 🌐 **Third-party**: cookies from other domains, named by company
- 📄 **Cookie policy table**: Markdown, grouped by category, ready for your privacy page
- 🧩 **Consent banner settings**: ready-made purposes for [consentbar](https://www.npmjs.com/package/consentbar), with every vendor named
- 🤖 **CI-ready**: exits with code 1 when a scan finds errors, so a new tracker can't slip into production unnoticed
- 📦 **Zero dependencies**: the classifier is 6 KB minified and gzipped and runs anywhere, including browsers and edge runtimes. Only the `scan` command uses Playwright, which you install yourself

## Installation

```bash
npm install -D crumbr
```

The `scan` command drives a real browser with Playwright. Install one of:

```bash
npm install -D playwright && npx playwright install chromium   # downloads Chromium
npm install -D playwright-core                                 # uses your installed Chrome: add --channel chrome
```

The classifier, `audit()` and the reports need nothing else.

## Scan a site

```bash
npx crumbr scan https://example.com                     # readable report
npx crumbr scan https://example.com --markdown          # cookie policy table
npx crumbr scan https://example.com --consentbar        # consentbar purposes as JSON
npx crumbr scan https://example.com --json              # everything, for tools
npx crumbr scan https://example.com --channel chrome    # use your installed Chrome
npx crumbr scan https://example.com --wait 8000         # wait longer for slow tags
```

Every scan starts with a fresh browser profile: no stored consent and no earlier cookies, exactly like a first visit. Sites often load different scripts by country, so scan from (or through a VPN in) the countries you serve.

Look up names without a browser:

```bash
npx crumbr classify _ga _clck _fbp
# _ga: analytics · Google Analytics · Tells visitors apart · 2 years
# _clck: analytics · Microsoft Clarity · Tells visitors apart · 1 year
# _fbp: marketing · Meta (Facebook) Pixel · Tracks visits for ads · 90 days
```

## In your code

```js
import { classify, audit, toMarkdown, toConsentbar } from "crumbr";

classify("_ga");
// { name: "_ga", vendor: "Google Analytics", category: "analytics", purpose: "Tells visitors apart",
//   duration: "2 years", known: true, matchedBy: "name", type: "cookie", … }

classify({ name: "uid", domain: ".criteo.com" });
// { vendor: "Criteo", category: "marketing", purpose: "Advertising and cross-site tracking", matchedBy: "domain", … }

const report = audit(cookies, { site: "https://example.com" });
report.ok;       // false when anything tracks before consent
report.issues;   // [{ code: "set-before-consent", severity: "error", cookie: "_ga", message: "…" }, …]
report.summary;  // { total: 6, necessary: 1, functional: 0, analytics: 2, marketing: 1, unknown: 2, errors: 3, warnings: 3 }
```

`audit()` takes cookie names, Playwright's `context.cookies()` objects as they are, or parsed headers:

```js
import { parseSetCookie, parseCookieHeader } from "crumbr";

parseSetCookie("_ga=GA1.1.1; Max-Age=63072000; Domain=.example.com; Secure; SameSite=Lax");
parseCookieHeader(document.cookie); // in the browser: only cookies that aren't HttpOnly
```

### Your own Playwright tests

```js
import { audit } from "crumbr";

test("no tracking before consent", async ({ page, context }) => {
  await page.goto("/");
  const report = audit(await context.cookies(), { site: page.url() });
  expect(report.issues.filter((i) => i.severity === "error")).toEqual([]);
});
```

## What it checks

| Code | Severity | When |
|---|---|---|
| `set-before-consent` | error | An analytics or marketing cookie or storage item exists before consent |
| `set-before-consent` | warning | A functional item exists before consent (fine only if the visitor asked for that feature) |
| `samesite-none-insecure` | error | `SameSite=None` without `Secure`: browsers reject the cookie |
| `long-lived` | warning | A tracking cookie lasts longer than 13 months (change it with `maxTrackingDays`) |
| `not-secure` | warning | A necessary cookie lacks `Secure` on an HTTPS site |
| `unknown` | warning | Not in the database: check what sets it |
| `third-party` | info | Set by another domain |

Pass `consent: "given"` to audit a page after the visitor has accepted; then only the other checks apply.

**How classification works.** A cookie is matched by its exact name (`_ga`), a name prefix (`_ga_*`, `_hjSession_*`) or a pattern (`__utm[abcztv]`). Very generic names, such as `fr` or `IDE`, match only on their company's own domain. If the name is unknown but the cookie lives on a known advertising or analytics domain (for example criteo.com or adsrvr.org), it's assigned to that company. Anything else is "unknown", with a hint such as "looks necessary" that is never used to raise or clear an issue.

## Cookie policy table

```bash
npx crumbr scan https://example.com --markdown > cookies.md
```

```markdown
### Analytics

Help us understand how visitors use the site.

| Name | Provider | Purpose | Duration | Type |
|---|---|---|---|---|
| `_ga` | Google Analytics | Tells visitors apart | 2 years | Cookie |
| `_hjSessionUser_1` | Hotjar | Tells visitors apart | 1 year | Local storage |
```

Durations are each vendor's documented typical lifetime. Review the table before you publish it.

## With consentbar

crumbr writes the `purposes` for [consentbar](https://www.npmjs.com/package/consentbar), a consent banner for India's DPDP Act and GDPR, so you don't have to list your cookies by hand:

```bash
npx crumbr scan https://example.com --consentbar
```

```json
{
  "purposes": [
    { "id": "essential", "title": "Essential", "description": "Keeps the site working and secure. Used by PHP.", "required": true, "dataItems": ["PHP: PHPSESSID"] },
    { "id": "analytics", "title": "Analytics", "description": "Helps us understand how visitors use the site. Used by Google Analytics, Hotjar.", "dataItems": ["Google Analytics: _ga", "Hotjar: _hjSessionUser_1"] },
    { "id": "marketing", "title": "Marketing", "description": "Shows and measures ads. Used by Meta (Facebook) Pixel.", "dataItems": ["Meta (Facebook) Pixel: _fbp"] }
  ],
  "unclassified": ["site_lang", "checkout_step"]
}
```

```js
import { createConsentBar } from "consentbar";
import scan from "./purposes.json"; // saved from: npx crumbr scan https://example.com --consentbar > purposes.json

createConsentBar({ purposes: scan.purposes, notice: { fiduciaryName: "Example Pvt Ltd", privacyPolicyUrl: "/privacy", contactEmail: "privacy@example.com" } });
```

Then load your analytics and ad scripts only after consent (consentbar's `data-consent` scripts, or [crumbjar](https://www.npmjs.com/package/crumbjar) for cookies you set yourself), and scan again: the errors should be gone. React and Next.js apps can use [react-consent-bar](https://www.npmjs.com/package/react-consent-bar) and [next-consent-bar](https://www.npmjs.com/package/next-consent-bar).

## In CI

`crumbr scan` exits with code 1 when it finds errors, so a new tracker added by a tag manager or a dependency fails the build:

```yaml
- run: npm install -D crumbr playwright && npx playwright install --with-deps chromium
- run: npx crumbr scan https://staging.example.com
```

Use `--fail-on warning` to be stricter, or `--fail-on none` to only report.

## API

| Export | What it does |
|---|---|
| `classify(cookie)` | Classifies one name, cookie object or storage item |
| `audit(items, options?)` | Classifies a list and returns `{ cookies, byCategory, issues, summary, ok }` |
| `toMarkdown(report, options?)` | A cookie policy table in Markdown |
| `toConsentbar(report)` | `{ purposes, unclassified }` for consentbar |
| `parseSetCookie(header)` / `parseCookieHeader(header)` | Turn headers or `document.cookie` into cookies |
| `databaseSize` | How many cookie and domain entries crumbr knows |

`audit()` options: `site` (the scanned URL), `consent` (`"none"` by default, or `"given"`), `maxTrackingDays` (default 395) and `now`.

## Notes

- crumbr helps you find problems; it isn't legal advice. Whether a cookie needs consent depends on your laws and how you use it.
- A scan sees what loads on one page, in one country, at one moment. Scan your key pages, and scan again after adding tags.
- The database grows with contributions. Unknown cookies are the best thing to send.

## Contributing

**crumbr is open source and contributions are welcome.** The most useful one: **add a cookie** you've seen in a scan.

- Add the cookie or domain to [src/db.ts](src/db.ts), with a link to the vendor's own cookie documentation in your pull request.
- Report a cookie that's classified wrongly.
- Add an export format for another consent banner.

```bash
git clone https://github.com/ckgiri/crumbr.git
cd crumbr
npm install
npm test
```

[CONTRIBUTING.md](CONTRIBUTING.md) covers setup, the project layout and the rules that keep crumbr reliable. Questions and ideas are welcome in [Discussions](https://github.com/ckgiri/crumbr/discussions), and everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Sponsors

**Free and open source, MIT-licensed.** If this project saves you or your team time, sponsoring is the best way to give back. It funds maintenance, security fixes and new features across all my open-source packages, so they stay reliable, independent and free for everyone.

<p>
  <a href="https://github.com/sponsors/ckgiri"><img src="https://img.shields.io/badge/Sponsor-ckgiri-ea4aaa?logo=githubsponsors&logoColor=white" alt="Sponsor ckgiri on GitHub"></a>
</p>

| Sponsor as | You get |
|---|---|
| **A company** | Your logo here, with a link to your site, and early answers on issues that affect you |
| **An individual** | Your name here, and my thanks |

Thank you to everyone who supports this work. Your logo or name could be the first one here: [become a sponsor](https://github.com/sponsors/ckgiri).

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © CK Giri
