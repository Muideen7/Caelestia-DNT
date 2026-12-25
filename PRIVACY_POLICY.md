# Privacy Policy for Caelestia-DNT

**Last Updated:** December 25, 2026

Caelestia-DNT is an open-source browser extension that provides a Material You New Tab page and synchronizes your system light/dark theme across supported websites. We respect your privacy: Caelestia-DNT does **not** use analytics, tracking pixels, advertisements, or remote telemetry, and we do **not** sell or share user data with third parties.

---

## 1. Data Stored Locally on Your Device

All personal settings and workspace data are stored locally in your browser via `localStorage` and `chrome.storage.local` and never leave your device:

- **Profile & Preferences:** Display name, selected theme source, Material 3 palette variant, startup mode (Zen / Dashboard), and fullscreen preference.
- **New Tab Widgets:** Quick-link shortcuts, Quick Tasks (to-do items), and Scratchpad notes.
- **Custom Wallpapers & Palettes:** Any wallpaper image you upload in Options and the color palette extracted from it in-browser.
- **Cached Display State:** Cached weather readout, daily quote, and theme tokens for instant New Tab rendering.

---

## 2. External Network Requests

To provide optional New Tab features, the extension makes direct requests from your browser to the following third-party services:

1. **Weather Widget (Opt-in via Browser Geolocation, `open-meteo.com` & `nominatim.openstreetmap.org`)**
   - Weather is **disabled by default** and no location or IP lookup is performed automatically.
   - Only if you explicitly opt in during onboarding (or click the weather pill) and grant the browser's native location permission (`navigator.geolocation`) does the extension read your approximate coordinates (rounded to ~1 km) to fetch current weather from `https://api.open-meteo.com/v1/forecast` and your city/town name from `https://nominatim.openstreetmap.org/reverse`.
   - No IP geolocation services, account identifiers, browsing history, or personal profile data are used or sent.

2. **Shortcut Icons (`google.com/s2/favicons`)**
   - To display site icons for your New Tab quick-link shortcuts, the extension loads favicon images from `https://www.google.com/s2/favicons` for the domain names of those shortcuts.

3. **Daily Quotes (`api.quotable.io` & `dummyjson.com`)**
   - To display a daily quote, the extension may request a random public quote from `https://api.quotable.io/random` or `https://dummyjson.com/quotes/random`, falling back to a built-in offline quote list if unavailable.

4. **Search Bar**
   - Submitting a search in the New Tab search bar navigates directly to the search engine you selected (Google, Brave Search, DuckDuckGo, YouTube, or Wikipedia).

---

## 3. Website Theme Synchronization (`content.js`)

On supported websites (`youtube.com`, `wikipedia.org`, `mozilla.org`, `stackoverflow.com`, `archlinux.org`, `google.com`), Caelestia-DNT checks your browser's local `prefers-color-scheme` setting and updates native page theme attributes (`dark`, `colorScheme`) so the site matches your system light/dark mode (skipping sites that are already dark or grey by default).

- The extension does **not** read, collect, modify, or transmit page content, form inputs, credentials, or browsing history.

---

## 4. Optional Local Desktop Sync (`127.0.0.1:39123` & Native Messaging)

For Linux desktop users who choose to run the optional companion bridge or native messaging host (`com.caelestia.dnt`), the extension communicates strictly over localhost (`http://127.0.0.1:39123`) or standard Chrome Native Messaging on your own machine to read your local wallpaper and Material 3 color palette. No data is transmitted over the internet.

---

## 5. Data Retention & Deletion

Because all user data is stored locally in your browser, you can delete it at any time by clearing the extension's storage, resetting preferences in Options, or uninstalling Caelestia-DNT.

---

## 6. Contact

If you have questions about this Privacy Policy, please open an issue on the project's GitHub repository.
