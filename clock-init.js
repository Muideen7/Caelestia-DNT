// Pre-paint clock and greeting initialization
(function () {
  'use strict';
  const now = new Date();
  const c = document.getElementById('clockTime');
  if (c) c.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const d = document.getElementById('dateText');
  if (d) d.textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const h = now.getHours();
  const s = h >= 5 && h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : h < 22 ? 'Good Evening' : 'Good Night';
  const g = document.getElementById('greetingSalutation');
  if (g) g.textContent = s;
  const u = localStorage.getItem('caelestia_username') || 'FrontendGeek';
  const gu = document.getElementById('greetingUsername');
  if (gu) gu.textContent = u;
})();
