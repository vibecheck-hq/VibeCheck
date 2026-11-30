(function () {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Install App';
  button.setAttribute('aria-label', 'Install VibeCheck');
  button.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:9999;border:0;border-radius:999px;padding:12px 18px;background:#00f5d4;color:#071111;font:600 14px system-ui,sans-serif;box-shadow:0 6px 24px #0005;cursor:pointer';

  let installPrompt = window.__deferredInstallPrompt || null;
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installPrompt = event;
    window.__deferredInstallPrompt = event;
  });
  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    window.__deferredInstallPrompt = null;
    button.textContent = 'Installed';
    button.disabled = true;
    button.style.cursor = 'default';
    button.style.opacity = '0.7';
  });
  button.addEventListener('click', async function () {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      window.__deferredInstallPrompt = null;
      return;
    }
    const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isAppleMobile) {
      alert('To install VibeCheck on your iPhone or iPad: tap Share, then “Add to Home Screen”.');
    } else {
      alert('To install VibeCheck, use your browser menu and choose “Install app” or “Add to Home screen”.');
    }
  });
  document.body.appendChild(button);
})();
