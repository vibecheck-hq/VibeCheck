type FbqFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  loaded?: boolean;
  version?: string;
};

declare global {
  interface Window {
    fbq?: FbqFunction;
    _fbq?: FbqFunction;
  }
}

let initializedPixelId: string | null = null;
let pageViewPixelId: string | null = null;

function configuredPixelId(): string {
  return import.meta.env.VITE_META_PIXEL_ID?.trim() ?? "";
}

function isTryChoiceDomain(): boolean {
  return window.location.hostname === "trychoice.uk" ||
    window.location.hostname === "www.trychoice.uk";
}

function ensureFbq(): FbqFunction {
  if (window.fbq) return window.fbq;

  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue?.push(args);
  }) as FbqFunction;
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = "2.0";
  window.fbq = fbq;
  window._fbq = fbq;

  if (!document.querySelector('script[src*="connect.facebook.net/en_US/fbevents.js"]')) {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }

  return fbq;
}

export function createMetaEventId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function initializeMetaPixel(): void {
  const pixelId = configuredPixelId();
  if (!pixelId || !isTryChoiceDomain()) return;

  const fbq = ensureFbq();
  if (initializedPixelId !== pixelId) {
    fbq("init", pixelId);
    initializedPixelId = pixelId;
  }
  if (pageViewPixelId !== pixelId) {
    fbq("track", "PageView");
    pageViewPixelId = pixelId;
  }
}

export function trackMetaEvent(
  eventName: "ViewContent" | "InitiateCheckout",
  parameters: Record<string, string | number | string[]>,
  eventId: string,
): void {
  initializeMetaPixel();
  if (!configuredPixelId() || !isTryChoiceDomain()) return;
  window.fbq?.("track", eventName, parameters, { eventID: eventId });
}
