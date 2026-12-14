export const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL || "https://qnnnnvlissdqdwmkgrao.supabase.co"
).replace(/\/+$/, "");

export const CREATE_CHECKOUT_URL = `${SUPABASE_URL}/functions/v1/create-checkout`;

export const GBP_PACKS = [
  {
    id: "five_pack_499",
    name: "5-Pack",
    price: "£4.99",
    pricePence: 499,
    decodes: 5,
    description: "5 full decodes",
    badge: "Most Popular",
  },
  {
    id: "dating_season_pass_799",
    name: "Dating Season Pass",
    price: "£7.99",
    pricePence: 799,
    decodes: 20,
    description: "20 Decodes",
    badge: "20 Decodes",
  },
  {
    id: "single_decode_199",
    name: "Single Decode",
    price: "£1.99",
    pricePence: 199,
    decodes: 1,
    description: "1 full decode",
    badge: "Downsell",
  },
] as const;

export type GbpPackId = (typeof GBP_PACKS)[number]["id"];

export const DEFAULT_GBP_PACK = GBP_PACKS[0];
export const PASS_PRICE_DISPLAY = DEFAULT_GBP_PACK.price;
export const PASS_TOTAL_DECODES = DEFAULT_GBP_PACK.decodes;
export const COMPLAINTS_EMAIL = "vibecheckgenz01@gmail.com";

export const UK_DATING_SAMPLES = [
  {
    label: "The rain check",
    text: "Work's been mad this week, but we should deffo sort that drink soon x",
  },
  {
    label: "The soft let-down",
    text: "You're lovely, I'm just not sure I'm ready for anything serious atm",
  },
  {
    label: "The vague follow-up",
    text: "Had a really nice time last night — let's see how the week goes?",
  },
] as const;

export const CHOICE_HUB_URL = "https://vibecheck-hq.github.io/Choice/";

export const SIBLING_APPS = [
  { name: "Choice Hub", url: CHOICE_HUB_URL, tag: "All 4 apps" },
  {
    name: "WatchCue",
    url: "https://vibecheck-hq.github.io/WatchCue/",
    tag: "UK TV/Film",
  },
  {
    name: "FeelCue",
    url: "https://vibecheck-hq.github.io/FeelCue/",
    tag: "Spotify Mood",
  },
  {
    name: "Tipo",
    url: "https://vibecheck-hq.github.io/Tipo/",
    tag: "4s Mind Games",
  },
] as const;

export interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
}

const UTM_STORAGE_KEY = "vibecheck_utm_v1";

export function isInAppWebView(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Instagram|FBAN|FBAV|FB_IAB|TikTok|BytedanceWebview|musical_ly|Snapchat|LinkedInApp|Line\/|Twitter|MicroMessenger|\bwv\b/i.test(
    navigator.userAgent || "",
  );
}

export function safeStorageGet(
  kind: "local" | "session",
  key: string,
): string | null {
  try {
    const store = kind === "local" ? window.localStorage : window.sessionStorage;
    return store.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(
  kind: "local" | "session",
  key: string,
  value: string,
): void {
  try {
    const store = kind === "local" ? window.localStorage : window.sessionStorage;
    store.setItem(key, value);
  } catch {
    // Ignore storage quota or WebView restrictions
  }
}

export function safeStorageRemove(
  kind: "local" | "session",
  key: string,
): void {
  try {
    const store = kind === "local" ? window.localStorage : window.sessionStorage;
    store.removeItem(key);
  } catch {
    // Ignore WebView storage restrictions
  }
}

export function captureUtmParams(): UtmParams {
  const existing = getStoredUtmParams();
  if (typeof window === "undefined") return existing;

  const params = new URLSearchParams(window.location.search);
  const incoming: UtmParams = {};
  const keys: Array<keyof UtmParams> = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
  ];

  let found = false;
  for (const key of keys) {
    const val = params.get(key)?.trim();
    if (val) {
      incoming[key] = val.slice(0, 80);
      found = true;
    }
  }

  if (found) {
    const merged = { ...existing, ...incoming };
    safeStorageSet("session", UTM_STORAGE_KEY, JSON.stringify(merged));
    return merged;
  }
  return existing;
}

export function getStoredUtmParams(): UtmParams {
  const raw = safeStorageGet("session", UTM_STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as UtmParams;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function buildCrossAppUrl(baseUrl: string): string {
  const utm = getStoredUtmParams();
  try {
    const url = new URL(baseUrl);
    if (utm.utm_source) url.searchParams.set("utm_source", utm.utm_source);
    if (utm.utm_medium) url.searchParams.set("utm_medium", utm.utm_medium);
    if (utm.utm_campaign) url.searchParams.set("utm_campaign", utm.utm_campaign);
    if (!url.searchParams.has("utm_source")) {
      url.searchParams.set("utm_source", "vibecheck");
      url.searchParams.set("utm_medium", "cross_app");
    }
    return url.toString();
  } catch {
    return baseUrl;
  }
}

export function getCurrentReturnOrigin(): string {
  if (typeof window === "undefined") {
    return "https://vibecheck-hq.github.io/VibeCheck";
  }
  const basePath = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return `${window.location.origin}${basePath}`;
}
