// Syncs system dark/light mode ONLY for websites that natively support it.
// No custom colors or site CSS are injected.
(() => {
  'use strict';

  function resolveIsDark() {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function isDarkOrGreyBackground() {
    try {
      const targets = [document.body, document.documentElement].filter(Boolean);
      for (const el of targets) {
        const bg = getComputedStyle(el).backgroundColor;
        const match = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!match) continue;
        const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
        if (alpha < 0.1) continue;
        const r = parseInt(match[1], 10) / 255;
        const g = parseInt(match[2], 10) / 255;
        const b = parseInt(match[3], 10) / 255;
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        // Skip sites whose default background is already dark or grey
        if (luminance < 0.45) return true;
        return false;
      }
    } catch (_) {}
    return false;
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

    // 2. Other sites: toggle ONLY if the page natively declares both light & dark
    // color-scheme support AND is not already dark/grey by default
    const checkAndApply = () => {
      try {
        if (isDarkOrGreyBackground()) return;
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
