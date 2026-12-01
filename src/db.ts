import type { Category } from "./types.js";

/**
 * Well-known cookies and storage keys.
 *
 * Pattern: an exact name, a prefix ending in "*", or a /regular expression/.
 * domain: when set, the entry only matches cookies on that domain or its subdomains, because the name alone is too
 * generic (for example "fr" on facebook.com). Without a domain on the input, such entries never match.
 *
 * Only add cookies whose vendor documents them. Durations are the vendor's typical lifetime; leave them empty when unsure.
 */
export interface Entry {
  pattern: string;
  vendor: string;
  category: Category;
  purpose: string;
  duration?: string;
  domain?: string;
}

const E = (pattern: string, vendor: string, category: Category, purpose: string, duration = "", domain?: string): Entry => ({
  pattern,
  vendor,
  category,
  purpose,
  duration,
  domain,
});

/**
 * Third-party domains that belong to advertising and analytics companies. Any cookie set on one of these domains (or a
 * subdomain) belongs to that company, whatever its name, because these domains exist to serve ads or measure audiences.
 * Used only when the name isn't in DATABASE.
 */
export interface DomainEntry {
  domain: string;
  vendor: string;
  category: Category;
}

const D = (domain: string, vendor: string, category: Category): DomainEntry => ({ domain, vendor, category });

export const DOMAINS: readonly DomainEntry[] = [
  D("doubleclick.net", "Google (DoubleClick)", "marketing"),
  D("googlesyndication.com", "Google AdSense", "marketing"),
  D("googleadservices.com", "Google Ads", "marketing"),
  D("adnxs.com", "Microsoft Xandr", "marketing"),
  D("bing.com", "Microsoft Advertising", "marketing"),
  D("criteo.com", "Criteo", "marketing"),
  D("criteo.net", "Criteo", "marketing"),
  D("amazon-adsystem.com", "Amazon Ads", "marketing"),
  D("casalemedia.com", "Index Exchange", "marketing"),
  D("3lift.com", "TripleLift", "marketing"),
  D("rubiconproject.com", "Magnite", "marketing"),
  D("pubmatic.com", "PubMatic", "marketing"),
  D("openx.net", "OpenX", "marketing"),
  D("smartadserver.com", "Equativ", "marketing"),
  D("adsrvr.org", "The Trade Desk", "marketing"),
  D("adroll.com", "AdRoll", "marketing"),
  D("taboola.com", "Taboola", "marketing"),
  D("outbrain.com", "Outbrain", "marketing"),
  D("bidswitch.net", "BidSwitch", "marketing"),
  D("quantserve.com", "Quantcast", "marketing"),
  D("demdex.net", "Adobe Audience Manager", "marketing"),
  D("everesttech.net", "Adobe Advertising", "marketing"),
  D("rlcdn.com", "LiveRamp", "marketing"),
  D("mathtag.com", "MediaMath", "marketing"),
  D("tapad.com", "Tapad", "marketing"),
  D("sharethrough.com", "Sharethrough", "marketing"),
  D("contextweb.com", "PulsePoint", "marketing"),
  D("yieldmo.com", "Yieldmo", "marketing"),
  D("teads.tv", "Teads", "marketing"),
  D("id5-sync.com", "ID5", "marketing"),
  D("crwdcntrl.net", "Lotame", "marketing"),
  D("adform.net", "Adform", "marketing"),
  D("pippio.com", "LiveRamp", "marketing"),
  D("bidr.io", "Beeswax", "marketing"),
  D("simpli.fi", "Simpli.fi", "marketing"),
  D("tribalfusion.com", "Exponential", "marketing"),
  D("semasio.net", "Semasio", "marketing"),
  D("loopme.me", "LoopMe", "marketing"),
  D("sitescout.com", "Basis Technologies", "marketing"),
  D("yahoo.com", "Yahoo Advertising", "marketing"),
  D("facebook.com", "Meta (Facebook)", "marketing"),
  D("tiktok.com", "TikTok", "marketing"),
  D("ads-twitter.com", "X (Twitter) Ads", "marketing"),
  D("linkedin.com", "LinkedIn", "marketing"),
  D("scorecardresearch.com", "Comscore", "analytics"),
  D("hotjar.com", "Hotjar", "analytics"),
  D("clarity.ms", "Microsoft Clarity", "analytics"),
  D("google-analytics.com", "Google Analytics", "analytics"),
];

export const DATABASE: readonly Entry[] = [
  // ---------------------------------------------------------------- necessary: security, sessions, load balancing
  E("__cf_bm", "Cloudflare", "necessary", "Bot protection: tells people from automated traffic", "30 minutes"),
  E("cf_clearance", "Cloudflare", "necessary", "Shows the visitor passed a Cloudflare security check"),
  E("_cfuvid", "Cloudflare", "necessary", "Rate limiting for visitors who share an IP address", "session"),
  E("__stripe_mid", "Stripe", "necessary", "Fraud prevention for payments", "1 year"),
  E("__stripe_sid", "Stripe", "necessary", "Fraud prevention for payments", "30 minutes"),
  E("_GRECAPTCHA", "Google reCAPTCHA", "necessary", "Spam and bot protection", "6 months"),
  E("AWSALB", "AWS", "necessary", "Load balancing: keeps a visitor on the same server", "7 days"),
  E("AWSALBCORS", "AWS", "necessary", "Load balancing: keeps a visitor on the same server", "7 days"),
  E("PHPSESSID", "PHP", "necessary", "Keeps the visitor's session", "session"),
  E("JSESSIONID", "Java", "necessary", "Keeps the visitor's session", "session"),
  E("ASP.NET_SessionId", "ASP.NET", "necessary", "Keeps the visitor's session", "session"),
  E("connect.sid", "Express", "necessary", "Keeps the visitor's session"),
  E("laravel_session", "Laravel", "necessary", "Keeps the visitor's session"),
  E("XSRF-TOKEN", "Web framework", "necessary", "Protects forms against cross-site request forgery"),
  E("csrftoken", "Django", "necessary", "Protects forms against cross-site request forgery", "1 year"),
  E("sessionid", "Django", "necessary", "Keeps the visitor's session", "2 weeks"),
  E("/^(__Secure-|__Host-)?(next-auth|authjs)\\.(session-token|csrf-token|callback-url|pkce\\.code_verifier|state|nonce)(\\.\\d+)?$/", "Auth.js (NextAuth)", "necessary", "Sign-in and session security"),
  E("wordpress_logged_in_*", "WordPress", "necessary", "Keeps the user signed in", "session"),
  E("wordpress_sec_*", "WordPress", "necessary", "Keeps the user signed in securely", "session"),
  E("wordpress_test_cookie", "WordPress", "necessary", "Checks that the browser accepts cookies", "session"),
  E("secure_customer_sig", "Shopify", "necessary", "Customer sign-in", "1 year"),
  E("__hs_opt_out", "HubSpot", "necessary", "Remembers that the visitor opted out of tracking", "6 months"),
  E("__hs_cookie_cat_pref", "HubSpot", "necessary", "Stores the visitor's cookie choices", "6 months"),

  // ---------------------------------------------------------------- necessary: consent tools (storing the choice itself)
  E("consentbar", "consentbar", "necessary", "Stores the visitor's consent choices", "1 year"),
  E("CookieConsent", "Cookiebot", "necessary", "Stores the visitor's consent choices", "1 year"),
  E("OptanonConsent", "OneTrust", "necessary", "Stores the visitor's consent choices", "1 year"),
  E("OptanonAlertBoxClosed", "OneTrust", "necessary", "Remembers that the consent banner was closed", "1 year"),
  E("cc_cookie", "CookieConsent (vanilla-cookieconsent)", "necessary", "Stores the visitor's consent choices", "6 months"),
  E("cookieyes-consent", "CookieYes", "necessary", "Stores the visitor's consent choices", "1 year"),
  E("_tracking_consent", "Shopify", "necessary", "Stores the visitor's consent choices", "1 year"),
  E("li_gc", "LinkedIn", "necessary", "Stores the visitor's consent to LinkedIn cookies", "6 months", "linkedin.com"),

  // ---------------------------------------------------------------- functional
  E("wp-settings-*", "WordPress", "functional", "Saves the user's admin screen settings", "1 year"),
  E("intercom-id-*", "Intercom", "functional", "Recognises returning visitors in the chat widget"),
  E("intercom-session-*", "Intercom", "functional", "Keeps the chat session"),
  E("intercom-device-id-*", "Intercom", "functional", "Recognises the device in the chat widget"),
  E("__zlcmid", "Zendesk", "functional", "Keeps the chat widget's conversation ID", "1 year"),
  E("crisp-client/*", "Crisp", "functional", "Keeps the chat session"),

  // ---------------------------------------------------------------- analytics
  E("_ga", "Google Analytics", "analytics", "Tells visitors apart", "2 years"),
  E("_ga_*", "Google Analytics", "analytics", "Keeps the session state", "2 years"),
  E("_gid", "Google Analytics", "analytics", "Tells visitors apart", "24 hours"),
  E("_gat", "Google Analytics", "analytics", "Limits the request rate", "1 minute"),
  E("_gat_*", "Google Analytics", "analytics", "Limits the request rate", "1 minute"),
  E("/^__utm[abcztv]$/", "Google Analytics (legacy)", "analytics", "Visitor and session tracking"),
  E("_hjSessionUser_*", "Hotjar", "analytics", "Tells visitors apart", "1 year"),
  E("_hjSession_*", "Hotjar", "analytics", "Keeps the current session", "30 minutes"),
  E("_hj*", "Hotjar", "analytics", "Session recording and heatmaps"),
  E("_clck", "Microsoft Clarity", "analytics", "Tells visitors apart", "1 year"),
  E("_clsk", "Microsoft Clarity", "analytics", "Connects page views into one session", "1 day"),
  E("CLID", "Microsoft Clarity", "analytics", "Tells visitors apart", "1 year", "clarity.ms"),
  E("_pk_id.*", "Matomo", "analytics", "Tells visitors apart", "13 months"),
  E("_pk_ses.*", "Matomo", "analytics", "Keeps the current session", "30 minutes"),
  E("/^mp_.*_mixpanel$/", "Mixpanel", "analytics", "Product analytics: tells visitors apart", "1 year"),
  E("ajs_anonymous_id", "Segment", "analytics", "Tells visitors apart"),
  E("ajs_user_id", "Segment", "analytics", "Identifies the signed-in user"),
  E("ajs_group_id", "Segment", "analytics", "Identifies the user's group or company"),
  E("AMP_*", "Amplitude", "analytics", "Product analytics: tells visitors apart"),
  E("amplitude_id*", "Amplitude", "analytics", "Product analytics: tells visitors apart"),
  E("__hstc", "HubSpot", "analytics", "Tracks visitors", "6 months"),
  E("hubspotutk", "HubSpot", "analytics", "Tells visitors apart", "6 months"),
  E("__hssc", "HubSpot", "analytics", "Counts page views in a session", "30 minutes"),
  E("__hssrc", "HubSpot", "analytics", "Detects a new session", "session"),
  E("_shopify_y", "Shopify", "analytics", "Shop analytics: tells visitors apart", "1 year"),
  E("_shopify_s", "Shopify", "analytics", "Shop analytics: keeps the session", "30 minutes"),
  E("vuid", "Vimeo", "analytics", "Counts video views in Vimeo embeds", "2 years"),

  // ---------------------------------------------------------------- marketing
  E("_gcl_au", "Google Ads", "marketing", "Conversion tracking for ads", "90 days"),
  E("_gcl_aw", "Google Ads", "marketing", "Stores the last ad click", "90 days"),
  E("_gcl_dc", "Google Ads", "marketing", "Stores the last ad click", "90 days"),
  E("_gcl_gb", "Google Ads", "marketing", "Stores the last ad click", "90 days"),
  E("__gads", "Google AdSense", "marketing", "Ad delivery and measurement", "13 months"),
  E("__gpi", "Google AdSense", "marketing", "Ad delivery and measurement", "13 months"),
  E("IDE", "Google (DoubleClick)", "marketing", "Ad personalisation and measurement", "13 months", "doubleclick.net"),
  E("test_cookie", "Google (DoubleClick)", "marketing", "Checks that cookies are allowed for ads", "15 minutes", "doubleclick.net"),
  E("NID", "Google", "marketing", "Google preferences and ad personalisation", "6 months", "google.com"),
  E("_fbp", "Meta (Facebook) Pixel", "marketing", "Tracks visits for ads", "90 days"),
  E("_fbc", "Meta (Facebook) Pixel", "marketing", "Stores the last Facebook ad click", "90 days"),
  E("fr", "Meta (Facebook)", "marketing", "Ad delivery and measurement", "90 days", "facebook.com"),
  E("li_sugr", "LinkedIn", "marketing", "Identifies browsers for ads", "90 days", "linkedin.com"),
  E("bcookie", "LinkedIn", "marketing", "Identifies browsers for ads and embeds", "1 year", "linkedin.com"),
  E("lidc", "LinkedIn", "marketing", "Routing for LinkedIn ads and embeds", "1 day", "linkedin.com"),
  E("UserMatchHistory", "LinkedIn", "marketing", "Ad matching", "30 days", "linkedin.com"),
  E("AnalyticsSyncHistory", "LinkedIn", "marketing", "Syncs ad data", "30 days", "linkedin.com"),
  E("li_fat_id", "LinkedIn", "marketing", "Conversion tracking for ads", "30 days"),
  E("_ttp", "TikTok Pixel", "marketing", "Tracks visits for ads", "13 months"),
  E("_tt_enable_cookie", "TikTok Pixel", "marketing", "Checks that cookies are allowed for ads", "13 months"),
  E("_uetsid", "Microsoft Advertising", "marketing", "Tracks visits for ads", "1 day"),
  E("_uetvid", "Microsoft Advertising", "marketing", "Tracks visitors for ads", "13 months"),
  E("MUID", "Microsoft", "marketing", "Identifies browsers across Microsoft sites and ads", "13 months"),
  E("_pin_unauth", "Pinterest", "marketing", "Tracks visits for ads", "1 year"),
  E("_pinterest_ct_ua", "Pinterest", "marketing", "Conversion tracking for ads", "1 year"),
  E("personalization_id", "X (Twitter)", "marketing", "Ad personalisation", "13 months", "x.com"),
  E("personalization_id", "X (Twitter)", "marketing", "Ad personalisation", "13 months", "twitter.com"),
  E("muc_ads", "X (Twitter)", "marketing", "Ad measurement", "13 months", "x.com"),
  E("muc_ads", "X (Twitter)", "marketing", "Ad measurement", "13 months", "twitter.com"),
  E("_scid", "Snap Pixel", "marketing", "Tracks visits for ads", "13 months"),
  E("_rdt_uuid", "Reddit Pixel", "marketing", "Tracks visits for ads", "90 days"),
  E("cto_bundle", "Criteo", "marketing", "Ad retargeting", "13 months"),
  E("_pubcid", "Prebid SharedID", "marketing", "A shared ID used by ad exchanges"),
  E("_pubcid_exp", "Prebid SharedID", "marketing", "Expiry of the shared ad ID"),
  E("_GESPSK-*", "Google (secure signals)", "marketing", "Passes ad signals to Google ad requests"),
  E("aps:*", "Amazon Publisher Services", "marketing", "Ad auction data"),
  E("YSC", "YouTube", "marketing", "Counts views in YouTube embeds", "session", "youtube.com"),
  E("VISITOR_INFO1_LIVE", "YouTube", "marketing", "Estimates bandwidth and tracks embed views", "6 months", "youtube.com"),
];
