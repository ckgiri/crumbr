/** What a cookie is for. "necessary" cookies don't need consent; analytics and marketing do. */
export type Category = "necessary" | "functional" | "analytics" | "marketing" | "unknown";

/** Where the item lives in the browser. */
export type StorageType = "cookie" | "localStorage" | "sessionStorage";

/** A cookie or storage item to classify. Playwright's `context.cookies()` objects fit this shape as they are. */
export interface CookieInput {
  name: string;
  value?: string;
  /** The cookie's domain, e.g. ".example.com" or "www.youtube.com". */
  domain?: string;
  path?: string;
  /** Expiry as Unix time in seconds; -1 or missing for a session cookie. */
  expires?: number;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "Strict" | "Lax" | "None";
  /** Default: "cookie". */
  type?: StorageType;
}

export interface CookieInfo {
  name: string;
  domain?: string;
  type: StorageType;
  category: Category;
  /** Who sets it, e.g. "Google Analytics". Empty when unknown. */
  vendor: string;
  /** What it's for, in plain English. Empty when unknown. */
  purpose: string;
  /** The vendor's documented lifetime, e.g. "2 years". Empty when not documented here. */
  duration: string;
  /** True when the cookie is in crumbr's database. */
  known: boolean;
  /** How it was recognised: by its name, or by the ad-tech or analytics domain that set it. */
  matchedBy?: "name" | "domain";
  /** For unknown cookies: a best guess from the name, never used for issues. */
  guess?: Category;
  /** The original input. */
  input: CookieInput;
}

export type Severity = "error" | "warning" | "info";

export type IssueCode = "set-before-consent" | "unknown" | "long-lived" | "samesite-none-insecure" | "not-secure" | "third-party";

export interface Issue {
  code: IssueCode;
  severity: Severity;
  cookie: string;
  message: string;
}
