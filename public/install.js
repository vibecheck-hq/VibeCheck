(() => {
  const ua = navigator.userAgent || "";
  const isInAppWebView =
    /Instagram|FBAN|FBAV|FB_IAB|TikTok|BytedanceWebview|musical_ly|Snapchat|LinkedInApp|Line\/|Twitter|MicroMessenger|\bwv\b/i.test(
      ua,
    );
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  // Never show PWA install chrome inside social in-app WebViews or installed PWAs
  if (isInAppWebView || isStandalone) {
    return;
  }

  let deferredPrompt = null;
  let btn = null;

  function removeButton() {
    if (btn && btn.parentNode) {
      btn.parentNode.removeChild(btn);
      btn = null;
    }
  }

  function renderInstallButton() {
    if (btn || !deferredPrompt) return;
    btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Install App";
    btn.setAttribute("aria-label", "Install VibeCheck App");
    Object.assign(btn.style, {
      position: "fixed",
      right: "16px",
      bottom: "calc(16px + env(safe-area-inset-bottom, 0px))",
      zIndex: "40",
      padding: "10px 14px",
      borderRadius: "9999px",
      border: "1px solid rgba(45, 212, 191, 0.35)",
      background: "rgba(15, 23, 42, 0.92)",
      color: "#5eead4",
      fontSize: "13px",
      fontWeight: "600",
      fontFamily: "Inter, system-ui, sans-serif",
      boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
      cursor: "pointer",
      backdropFilter: "blur(10px)",
    });

    btn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch {
        // Ignore dismissed prompt errors
      }
      deferredPrompt = null;
      removeButton();
    });

    document.body.appendChild(btn);
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    renderInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    removeButton();
  });
})();
