(function () {
  const userAgent = navigator.userAgent || "";
  const isSocialWebView =
    /Instagram|FBAN|FBAV|TikTok|BytedanceWebview|musical_ly/i.test(userAgent);

  if (!isSocialWebView) return;

  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
  const isAndroid = /Android/i.test(userAgent);
  const banner = document.createElement("aside");
  banner.setAttribute("aria-label", "In-app browser notice");
  banner.style.cssText =
    "position:sticky;top:0;z-index:1000;padding:9px 12px;background:rgba(10,15,29,.97);border-bottom:1px solid rgba(45,212,191,.35);backdrop-filter:blur(12px);color:#e2e8f0;font:500 12px/1.4 Inter,system-ui,sans-serif";

  const content = document.createElement("div");
  content.style.cssText =
    "max-width:36rem;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:7px";

  const message = document.createElement("span");
  message.style.cssText = "flex:1 1 100%;color:#cbd5e1";
  message.textContent =
    "Instagram/TikTok in-app browsers can block Apple Pay, Google Pay, and saved active passes.";
  content.appendChild(message);

  if (isAndroid) {
    const openInChrome = document.createElement("a");
    const intentUrl =
      `intent://${window.location.host}${window.location.pathname}` +
      `#Intent;scheme=${window.location.protocol.slice(0, -1)};` +
      "package=com.android.chrome;end";
    openInChrome.href = intentUrl;
    openInChrome.textContent = "Open in Chrome";
    openInChrome.setAttribute("aria-label", "Open this link in Chrome");
    openInChrome.style.cssText =
      "border-radius:8px;background:#2dd4bf;padding:6px 10px;color:#0b0f10;font-weight:700;text-decoration:none";
    content.appendChild(openInChrome);
  }

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.textContent = "Copy Link";
  copyButton.style.cssText =
    "border:1px solid rgba(45,212,191,.45);border-radius:8px;background:rgba(45,212,191,.1);padding:5px 9px;color:#99f6e4;font:inherit;font-weight:700";
  content.appendChild(copyButton);

  const hint = document.createElement("span");
  hint.textContent = "Tap ⋯ -> Open in browser";
  hint.style.cssText = "color:#94a3b8;white-space:nowrap";
  content.appendChild(hint);

  const status = document.createElement("span");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.style.cssText = "color:#5eead4";
  content.appendChild(status);

  const nudge = document.createElement("div");
  nudge.hidden = true;
  nudge.style.cssText =
    "flex:1 1 100%;display:none;flex-wrap:wrap;align-items:center;gap:7px;padding-top:3px;color:#a5f3fc";
  const nudgeText = document.createElement("span");
  nudgeText.textContent =
    "Checkout wallets and saved passes may not work in this browser.";
  nudge.appendChild(nudgeText);

  const continueButton = document.createElement("button");
  continueButton.type = "button";
  continueButton.textContent = "Continue here anyway";
  continueButton.style.cssText =
    "border:1px solid rgba(6,182,212,.5);border-radius:8px;background:rgba(6,182,212,.12);padding:5px 9px;color:#a5f3fc;font:inherit;font-weight:700";
  nudge.appendChild(continueButton);
  content.appendChild(nudge);

  banner.appendChild(content);
  document.body.insertBefore(banner, document.body.firstChild);

  copyButton.addEventListener("click", async function () {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(canonicalUrl);
      } else {
        const input = document.createElement("textarea");
        input.value = canonicalUrl;
        input.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("Clipboard unavailable");
      }
      status.textContent = "Link copied";
    } catch {
      status.textContent = "Could not copy link";
    }
  });

  let checkoutButton = null;
  let continueCheckoutOnce = false;
  continueButton.addEventListener("click", function () {
    if (!checkoutButton) return;
    continueCheckoutOnce = true;
    nudge.hidden = true;
    nudge.style.display = "none";
    checkoutButton.click();
  });

  document.addEventListener(
    "click",
    function (event) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("button");
      if (!button) return;

      const label = (button.innerText || button.textContent || "")
        .replace(/\s+/g, " ")
        .trim();
      if (!/^Continue with £/.test(label)) return;

      if (continueCheckoutOnce) {
        continueCheckoutOnce = false;
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      checkoutButton = button;
      nudge.hidden = false;
      nudge.style.display = "flex";
    },
    true,
  );
})();
