// Critical 0ms render path: apply cached theme, wallpaper, zen mode & quote BEFORE first paint
(function () {
  'use strict';
  try {
    const root = document.documentElement;

    // 1. Immediately apply Zen mode state so dashboard never flashes
    const isZen = localStorage.getItem('caelestia_zen') !== 'false';
    if (isZen) {
      root.classList.add('zen-mode');
    }

    // 2. Restore cached theme tokens (always follow system light/dark mode)
    const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolvedMode = sysDark ? 'dark' : 'light';
    root.setAttribute('data-theme', resolvedMode);

    const cachedStr = localStorage.getItem('caelestia_cached_theme');
    if (cachedStr) {
      const t = JSON.parse(cachedStr);
      if (t.transparency === false) root.setAttribute('data-transparency', 'false');
      if (t.variant) root.setAttribute('data-variant', t.variant);
      if (t.colours && (!t.mode || t.mode === resolvedMode)) {
        let css = '';
        for (const [k, v] of Object.entries(t.colours)) {
          if (typeof v !== 'string') continue;
          const hex = v.startsWith('#') ? v : '#' + v;
          const kebab = k.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
          css += `--md-sys-color-${kebab}:${hex};`;
        }
        root.style.cssText = css;
      }
    }
    const cachedVariant = localStorage.getItem('caelestia_theme_variant');
    if (cachedVariant && !root.hasAttribute('data-variant')) {
      root.setAttribute('data-variant', cachedVariant);
    }

    // 3. Set wallpaper immediately on DOM ready
    const cachedWp = localStorage.getItem('caelestia_cached_wallpaper');
    if (cachedWp) {
      document.addEventListener('DOMContentLoaded', function () {
        const wp = document.getElementById('wallpaperBg');
        if (wp && !wp.style.backgroundImage) {
          wp.style.backgroundImage = 'url("' + cachedWp + '")';
        }
      });
    }

    // 4. Restore cached quote
    const cachedQuote = localStorage.getItem('caelestia_cached_quote');
    if (cachedQuote) {
      document.addEventListener('DOMContentLoaded', function () {
        const qEl = document.getElementById('dailyQuote');
        if (qEl && !qEl.textContent.trim()) {
          qEl.textContent = cachedQuote;
          qEl.setAttribute('data-quote-loaded', 'true');
        }
      });
    }

    // 5. Ensure body element gets zen-mode class on DOM ready
    if (isZen) {
      document.addEventListener('DOMContentLoaded', function () {
        if (document.body) document.body.classList.add('zen-mode');
      });
    }
  } catch (e) {}
})();
