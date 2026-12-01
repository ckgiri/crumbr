import type { CookieInput } from "./types.js";

/**
 * Parse one `Set-Cookie` response header.
 *
 * ```js
 * parseSetCookie("_ga=GA1.1.1; Max-Age=63072000; Domain=.example.com; Path=/; Secure; SameSite=Lax")
 * // { name: "_ga", value: "GA1.1.1", domain: ".example.com", path: "/", expires: <now + 2 years>, secure: true, sameSite: "Lax", … }
 * ```
 * Returns null for a header without a cookie name.
 */
export function parseSetCookie(header: string, now = Date.now()): CookieInput | null {
  if (typeof header !== "string") return null;
  const [pair = "", ...attrs] = header.split(";");
  const eq = pair.indexOf("=");
  const name = (eq < 0 ? pair : pair.slice(0, eq)).trim();
  if (!name) return null;
  const cookie: CookieInput = { name, value: eq < 0 ? "" : pair.slice(eq + 1).trim(), expires: -1, secure: false, httpOnly: false, type: "cookie" };
  let maxAge: number | undefined;
  for (const attr of attrs) {
    const i = attr.indexOf("=");
    const key = (i < 0 ? attr : attr.slice(0, i)).trim().toLowerCase();
    const val = i < 0 ? "" : attr.slice(i + 1).trim();
    if (key === "domain" && val) cookie.domain = val.toLowerCase();
    else if (key === "path") cookie.path = val;
    else if (key === "secure") cookie.secure = true;
    else if (key === "httponly") cookie.httpOnly = true;
    else if (key === "samesite") {
      const v = val.toLowerCase();
      if (v === "strict" || v === "lax" || v === "none") cookie.sameSite = (v[0]!.toUpperCase() + v.slice(1)) as CookieInput["sameSite"];
    } else if (key === "max-age" && /^-?\d+$/.test(val)) maxAge = Number(val);
    else if (key === "expires") {
      const t = Date.parse(val);
      if (!Number.isNaN(t)) cookie.expires = Math.floor(t / 1000);
    }
  }
  // Max-Age wins over Expires, as in browsers.
  if (maxAge !== undefined) cookie.expires = Math.floor(now / 1000) + maxAge;
  return cookie;
}

/**
 * Parse a `Cookie` request header or `document.cookie` ("a=1; b=2") into cookies.
 * These carry no domain or expiry, so generic names that need a domain (like "fr") stay unclassified.
 */
export function parseCookieHeader(header: string): CookieInput[] {
  if (typeof header !== "string" || !header.trim()) return [];
  const out: CookieInput[] = [];
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    const name = (eq < 0 ? part : part.slice(0, eq)).trim();
    if (name) out.push({ name, value: eq < 0 ? "" : part.slice(eq + 1).trim(), type: "cookie" });
  }
  return out;
}
