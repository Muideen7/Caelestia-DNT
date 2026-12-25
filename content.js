// Syncs system dark/light mode ONLY for websites that natively support it.
// No custom colors or site CSS are injected.
(() => {
  'use strict';

  function resolveIsDark() {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function applyColorScheme() {
    const isDark = resolveIsDark();
    const host = window.location.hostname.toLowerCase();
    const root = document.documentElement;
    if (!root) return;

    // Remove any legacy custom-CSS style tag if present
    const legacy = document.getElementById('caelestia-dynamic-site-theme');
    if (legacy) legacy.remove();

    // 1. YouTube native dark/light attribute
    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      if (isDark) root.setAttribute('dark', '');
      else root.removeAttribute('dark');
      root.style.colorScheme = isDark ? 'dark' : 'light';
      return;
    }

    // 2. GitHub native color-mode attributes
    if (host === 'github.com' || host.endsWith('.github.com')) {
      root.setAttribute('data-color-mode', isDark ? 'dark' : 'light');
      if (isDark) {
        root.setAttribute('data-dark-theme', 'dark');
        root.removeAttribute('data-light-theme');
      } else {
        root.setAttribute('data-light-theme', 'light');
        root.removeAttribute('data-dark-theme');
      }
      root.style.colorScheme = isDark ? 'dark' : 'light';
      return;
    }

    // 3. Other sites: toggle ONLY if the page natively declares both light & dark color-scheme support
    const checkAndApply = () => {
      try {
        const declared = (getComputedStyle(root).colorScheme || '').toLowerCase();
        const metaScheme = document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')?.toLowerCase() || '';
        const supportsBoth =
          (declared.includes('light') && declared.includes('dark')) ||
          (metaScheme.includes('light') && metaScheme.includes('dark'));

        if (supportsBoth) {
          root.style.colorScheme = isDark ? 'dark' : 'light';
        }
      } catch (_) {}
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', checkAndApply, { once: true });
    } else {
      checkAndApply();
    }
  }

  let latestTheme = null;

  try {
    chrome.storage.local.get(['caelestia_theme'], (res) => {
      latestTheme = res?.caelestia_theme || null;
      applyColorScheme(latestTheme);
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.caelestia_theme?.newValue) {
        latestTheme = changes.caelestia_theme.newValue;
        applyColorScheme(latestTheme);
      }
    });
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        applyColorScheme(latestTheme);
      });
    }
  } catch (_) {}
})();
