# Changelog

## 1.0.0

First release.

- `crumbr scan <url>`: opens the page as a first-time visitor with Playwright and lists every cookie, `localStorage` and `sessionStorage` item. Readable, JSON, Markdown and consentbar output; exits with code 1 on errors for CI.
- `crumbr classify <name>`: looks up cookie names without a browser.
- `classify()`: 150 entries for well-known cookies and ad-tech or analytics domains.
- `audit()`: flags tracking set before consent, tracking cookies longer than 13 months, insecure flags, unknown and third-party cookies.
- `toMarkdown()` for a cookie policy table, and `toConsentbar()` for consentbar purposes.
- `parseSetCookie()` and `parseCookieHeader()`.
