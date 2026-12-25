// Options & Preferences Logic for Caelestia-DNT

(() => {
  'use strict';

  // --- 1. Dynamic Theme Loading & Engine ---
  const engine = window.CaelestiaThemeEngine;

  function detectSystemMode() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function resolveColoursForSystemMode(colours, sourceMode, targetMode, variant) {
    if (!colours) return null;
    if (!sourceMode || sourceMode === targetMode) return colours;
    const seedHex = colours._dominantHex || colours.primary;
    if (seedHex && engine?.generateMaterialPalette) {
      return engine.generateMaterialPalette(seedHex, targetMode === 'dark', variant);
    }
    return null;
  }

  async function loadTheme() {
    const themeSource = localStorage.getItem('caelestia_theme_source') || 'caelestia-dynamic';
    const mode = detectSystemMode();
    const isDark = mode === 'dark';
    const savedVariant = (localStorage.getItem('caelestia_theme_variant') || 'tonal_spot').toLowerCase().replace(/[-\s]/g, '_');

    if (themeSource === 'preset') {
      const presetKey = localStorage.getItem('caelestia_theme_preset') || 'caelestia-violet';
      const preset = engine?.PRESETS?.[presetKey];
      if (preset) {
        const colours = resolveColoursForSystemMode(preset.colours, preset.mode || 'dark', mode, savedVariant) || preset.colours;
        document.documentElement.setAttribute('data-theme', mode);
        document.documentElement.setAttribute('data-transparency', 'true');
        engine.applyPaletteToRoot(colours);
      }
      return;
    }

    if (themeSource === 'wallpaper-upload') {
      const savedPaletteStr = localStorage.getItem('caelestia_custom_palette');
      if (savedPaletteStr) {
        try {
          const savedPalette = JSON.parse(savedPaletteStr);
          const seedHex = savedPalette._dominantHex || savedPalette.primary;
          const palette = (seedHex && engine?.generateMaterialPalette)
            ? engine.generateMaterialPalette(seedHex, isDark, savedVariant)
            : savedPalette;
          document.documentElement.setAttribute('data-theme', mode);
          document.documentElement.setAttribute('data-transparency', 'true');
          engine.applyPaletteToRoot(palette);
          return;
        } catch (e) {
          console.debug('Failed to parse custom palette:', e);
        }
      }
    }

    // Default: desktop dynamic from the generated Noctalia snapshot or the
    // legacy Caelestia scheme file.
    let theme = null;
    try {
      const bridgeResp = await fetch('http://127.0.0.1:39123/theme', { signal: AbortSignal.timeout(600) });
      if (bridgeResp.ok) {
        const bData = await bridgeResp.json();
        if (bData && bData.colours && Object.keys(bData.colours).length > 0) {
          theme = bData;
        }
      }
    } catch (_) {}

    if (!theme || !theme.colours) {
      for (const file of ['noctalia-theme.json', 'caelestia-theme.json']) {
        try {
          const resp = await fetch(`./${file}?t=${Date.now()}`, { cache: 'no-store' });
          if (resp.ok) {
            const fileTheme = await resp.json();
            if (fileTheme && fileTheme.colours) {
              theme = fileTheme;
              break;
            }
          }
        } catch (_) {}
      }
    }

    try {
      if (!theme) return;
      const root = document.documentElement;

      const variant = (theme.variant || savedVariant).toLowerCase().replace(/[-\s]/g, '_');
      root.setAttribute('data-theme', mode);
      root.setAttribute('data-transparency', theme.transparency === false ? 'false' : 'true');
      root.setAttribute('data-variant', variant);

      const variantSelectEl = document.getElementById('variantSelect');
      if (variantSelectEl) {
        variantSelectEl.value = variant;
      }
      localStorage.setItem('caelestia_theme_variant', variant);

      const resolvedColours = resolveColoursForSystemMode(theme.colours, theme.mode, mode, variant);
      if (resolvedColours) {
        for (const [key, rawVal] of Object.entries(resolvedColours)) {
          if (typeof rawVal !== 'string') continue;
          const hex = rawVal.startsWith('#') ? rawVal : `#${rawVal}`;
          root.style.setProperty(`--md-sys-color-${camelToKebab(key)}`, hex);
        }
      }
    } catch (e) {
      console.debug('Theme load error:', e);
    }
  }

  function camelToKebab(str) {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
  }

  loadTheme();

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      loadTheme();
    });
  }

  // --- 2. Element References ---
  const displayNameInput = document.getElementById('displayNameInput');
  const btnSaveName = document.getElementById('btnSaveName');
  const greetingPreview = document.getElementById('greetingPreview');
  const radioZen = document.getElementById('radioZen');
  const radioDashboard = document.getElementById('radioDashboard');
  const toggleHints = document.getElementById('toggleHints');
  const btnRestartTour = document.getElementById('btnRestartTour');
  const saveToast = document.getElementById('saveToast');

  let toastTimer = null;
  function showToast(msg = 'Settings saved successfully!') {
    if (!saveToast) return;
    saveToast.textContent = msg;
    saveToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      saveToast.classList.remove('show');
    }, 2400);
  }

  // --- 3. Profile & Display Name ---
  function updatePreview(name) {
    const clean = (name || '').trim() || 'FrontendGeek';
    if (greetingPreview) {
      greetingPreview.textContent = `Good Day, ${clean}`;
    }
  }

  const savedName = localStorage.getItem('caelestia_username') || 'FrontendGeek';
  if (displayNameInput) {
    displayNameInput.value = savedName;
    updatePreview(savedName);

    displayNameInput.addEventListener('input', () => {
      updatePreview(displayNameInput.value);
    });

    displayNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveDisplayName();
      }
    });
  }

  function saveDisplayName() {
    const clean = (displayNameInput?.value || '').trim() || 'FrontendGeek';
    localStorage.setItem('caelestia_username', clean);
    if (chrome?.storage?.local) {
      chrome.storage.local.set({ caelestia_username: clean });
    }
    updatePreview(clean);
    showToast('Display name saved!');
  }

  if (btnSaveName) {
    btnSaveName.addEventListener('click', saveDisplayName);
  }

  // --- 4. Theming & Wallpaper Controller ---
  const wallpaperUploadBox = document.getElementById('wallpaperUploadBox');
  const presetsSection = document.getElementById('presetsSection');
  const wallpaperFileInput = document.getElementById('wallpaperFileInput');
  const wallpaperDropZone = document.getElementById('wallpaperDropZone');
  const wallpaperPreviewBar = document.getElementById('wallpaperPreviewBar');
  const wallpaperThumb = document.getElementById('wallpaperThumb');
  const wallpaperFilename = document.getElementById('wallpaperFilename');
  const extractedSwatches = document.getElementById('extractedSwatches');
  const btnResetWallpaper = document.getElementById('btnResetWallpaper');
  const presetBtns = document.querySelectorAll('.preset-btn');

  function updateThemeSourceUI(source) {
    if (wallpaperUploadBox) {
      wallpaperUploadBox.style.display = source === 'wallpaper-upload' ? 'flex' : 'none';
    }
    if (presetsSection) {
      presetsSection.style.display = source === 'preset' ? 'flex' : 'none';
    }
  }

  // Restore saved theme source radio
  const savedThemeSource = localStorage.getItem('caelestia_theme_source') || 'caelestia-dynamic';
  const currentSourceRadio = document.querySelector(`input[name="themeSource"][value="${savedThemeSource}"]`);
  if (currentSourceRadio) currentSourceRadio.checked = true;
  updateThemeSourceUI(savedThemeSource);

  // Restore saved preset active state
  const savedPreset = localStorage.getItem('caelestia_theme_preset') || 'caelestia-violet';
  presetBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-preset') === savedPreset);
  });

  // Switch theme source
  document.querySelectorAll('input[name="themeSource"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const newSource = radio.value;
      localStorage.setItem('caelestia_theme_source', newSource);
      if (chrome?.storage?.local) {
        const payload = { caelestia_theme_source: newSource };

        if (newSource === 'preset') {
          const presetKey = localStorage.getItem('caelestia_theme_preset') || 'caelestia-violet';
          const preset = engine?.PRESETS?.[presetKey];
          if (preset) {
            payload.caelestia_theme = {
              name: preset.name,
              desktop: 'preset',
              mode: preset.mode || 'dark',
              transparency: true,
              colours: preset.colours
            };
          }
        }

        chrome.storage.local.set(payload, () => {
          if (newSource === 'caelestia-dynamic' && chrome.runtime?.sendMessage) {
            chrome.runtime.sendMessage({ action: 'refreshTheme' }, () => void chrome.runtime.lastError);
          }
        });
      }
      updateThemeSourceUI(newSource);
      loadTheme();

      let msg = 'Switched to desktop dynamic sync';
      if (newSource === 'wallpaper-upload') msg = 'Wallpaper Color Extractor active';
      if (newSource === 'preset') msg = 'Designer Presets active';
      showToast(msg);
    });
  });

  // Handle Preset selection
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetKey = btn.getAttribute('data-preset');
      presetBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      localStorage.setItem('caelestia_theme_source', 'preset');
      localStorage.setItem('caelestia_theme_preset', presetKey);
      const preset = engine?.PRESETS?.[presetKey];
      if (chrome?.storage?.local) {
        const payload = {
          caelestia_theme_source: 'preset',
          caelestia_theme_preset: presetKey
        };
        if (preset) {
          payload.caelestia_theme = {
            name: preset.name,
            desktop: 'preset',
            mode: preset.mode || 'dark',
            transparency: true,
            colours: preset.colours
          };
        }
        chrome.storage.local.set(payload);
      }

      const presetRadio = document.getElementById('themeSourcePreset');
      if (presetRadio) presetRadio.checked = true;
      updateThemeSourceUI('preset');

      if (preset) {
        const mode = detectSystemMode();
        const variant = (localStorage.getItem('caelestia_theme_variant') || 'tonal_spot').toLowerCase().replace(/[-\s]/g, '_');
        const colours = resolveColoursForSystemMode(preset.colours, preset.mode || 'dark', mode, variant) || preset.colours;
        document.documentElement.setAttribute('data-theme', mode);
        engine.applyPaletteToRoot(colours);
        showToast(`Theme set to ${preset.name}`);
      }
    });
  });

  // --- 4B. Material 3 Palette Variant Controller ---
  const variantSelect = document.getElementById('variantSelect');
  const savedVariant = localStorage.getItem('caelestia_theme_variant') || 'tonal_spot';
  if (variantSelect) {
    variantSelect.value = savedVariant;
    variantSelect.addEventListener('change', () => {
      const newVariant = variantSelect.value;
      localStorage.setItem('caelestia_theme_variant', newVariant);
      document.documentElement.setAttribute('data-variant', newVariant);

      const currentSource = localStorage.getItem('caelestia_theme_source') || 'caelestia-dynamic';
      if (currentSource === 'wallpaper-upload') {
        const savedWallpaper = localStorage.getItem('caelestia_custom_wallpaper_data');
        if (savedWallpaper && engine?.extractPaletteFromImage) {
          const img = new Image();
          img.onload = () => {
            const isDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : true;
            const palette = engine.extractPaletteFromImage(img, isDark, newVariant);
            localStorage.setItem('caelestia_custom_palette', JSON.stringify(palette));
            engine.applyPaletteToRoot(palette);
            renderSwatches(palette);
            if (chrome?.storage?.local) {
              chrome.storage.local.set({
                caelestia_theme: {
                  name: 'wallpaper-extracted',
                  desktop: 'wallpaper-upload',
                  mode: isDark ? 'dark' : 'light',
                  variant: newVariant,
                  transparency: true,
                  colours: palette,
                  _dominantHex: palette._dominantHex
                },
                caelestia_theme_variant: newVariant,
                caelestia_custom_palette: palette
              });
            }
          };
          img.src = savedWallpaper;
        }
      } else if (chrome?.storage?.local) {
        chrome.storage.local.set({ caelestia_theme_variant: newVariant });
      }

      const variantName = variantSelect.options[variantSelect.selectedIndex]?.text.split(' (')[0] || newVariant;
      showToast(`Material 3 variant: ${variantName}`);
    });
  }

  // Render extracted swatches in preview bar
  function renderSwatches(palette) {
    if (!extractedSwatches || !palette) return;
    extractedSwatches.replaceChildren();
    const sampleKeys = ['primary', 'secondary', 'tertiary', 'surfaceVariant', 'outline'];
    sampleKeys.forEach((k) => {
      if (palette[k]) {
        const dot = document.createElement('div');
        dot.className = 'color-swatch';
        dot.style.backgroundColor = palette[k];
        dot.title = `${k}: ${palette[k]}`;
        extractedSwatches.appendChild(dot);
      }
    });
  }

  // Restore wallpaper preview if saved
  const savedWallpaperData = localStorage.getItem('caelestia_custom_wallpaper_data');
  if (savedWallpaperData && wallpaperThumb && wallpaperPreviewBar) {
    wallpaperThumb.src = savedWallpaperData;
    wallpaperPreviewBar.style.display = 'flex';
    const savedPaletteStr = localStorage.getItem('caelestia_custom_palette');
    if (savedPaletteStr) {
      try {
        renderSwatches(JSON.parse(savedPaletteStr));
      } catch (e) {}
    }
  }

  // Downscale the uploaded wallpaper before storing it. Keeping a full-size
  // data URL in localStorage/chrome.storage easily blows past the quota.
  function makeWallpaperPreview(img, maxDimension = 1600) {
    const naturalWidth = img.naturalWidth || img.width || maxDimension;
    const naturalHeight = img.naturalHeight || img.height || maxDimension;
    const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  // Process selected wallpaper image
  function processWallpaperFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const sourceDataUrl = e.target.result;
      const img = new Image();
      img.onload = () => {
        // Extract palette with selected M3 variant matching current system theme
        const currentVariant = localStorage.getItem('caelestia_theme_variant') || 'tonal_spot';
        const mode = detectSystemMode();
        const isDark = mode === 'dark';
        const palette = engine.extractPaletteFromImage(img, isDark, currentVariant);
        let previewDataUrl = sourceDataUrl;
        try {
          previewDataUrl = makeWallpaperPreview(img);
        } catch (err) {
          console.warn('Could not build wallpaper preview, using source image:', err);
        }

        // Save palette & thumbnail
        localStorage.setItem('caelestia_theme_source', 'wallpaper-upload');
        localStorage.setItem('caelestia_theme_mode', mode);
        localStorage.setItem('caelestia_custom_palette', JSON.stringify(palette));
        try {
          localStorage.setItem('caelestia_custom_wallpaper_data', previewDataUrl);
          localStorage.setItem('caelestia_custom_wallpaper_name', file.name);
        } catch (storageErr) {
          console.warn('Image too large for local storage, palette saved:', storageErr);
        }

        if (chrome?.storage?.local) {
          chrome.storage.local.set({
            caelestia_theme: {
              name: 'wallpaper-extracted',
              desktop: 'wallpaper-upload',
              mode: mode,
              variant: currentVariant,
              transparency: true,
              colours: palette,
              _dominantHex: palette._dominantHex
            },
            caelestia_theme_source: 'wallpaper-upload',
            caelestia_custom_palette: palette,
            caelestia_custom_wallpaper_data: previewDataUrl,
            caelestia_custom_wallpaper_name: file.name
          }, () => void chrome.runtime.lastError);
        }

        // Apply immediately
        document.documentElement.setAttribute('data-theme', mode);
        document.documentElement.setAttribute('data-transparency', 'true');
        engine.applyPaletteToRoot(palette);

        // Update preview UI
        if (wallpaperThumb) wallpaperThumb.src = previewDataUrl;
        if (wallpaperFilename) wallpaperFilename.textContent = file.name;
        if (wallpaperPreviewBar) wallpaperPreviewBar.style.display = 'flex';
        renderSwatches(palette);

        const wpRadio = document.getElementById('themeSourceWallpaper');
        if (wpRadio) wpRadio.checked = true;
        updateThemeSourceUI('wallpaper-upload');

        showToast('Wallpaper colors extracted & applied!');
      };
      img.src = sourceDataUrl;
    };
    reader.readAsDataURL(file);
  }

  // File input change
  if (wallpaperFileInput) {
    wallpaperFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) processWallpaperFile(file);
    });
  }

  // Drag and drop onto dropzone
  if (wallpaperDropZone) {
    ['dragenter', 'dragover'].forEach((eventName) => {
      wallpaperDropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        wallpaperDropZone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach((eventName) => {
      wallpaperDropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        wallpaperDropZone.classList.remove('dragover');
      });
    });

    wallpaperDropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) processWallpaperFile(file);
    });
  }

  // Reset custom wallpaper / preset and return to the desktop-dynamic source.
  if (btnResetWallpaper) {
    btnResetWallpaper.addEventListener('click', () => {
      [
        'caelestia_custom_palette',
        'caelestia_custom_wallpaper_data',
        'caelestia_custom_wallpaper_name',
        'caelestia_theme_preset',
        'caelestia_theme_mode'
      ].forEach((key) => localStorage.removeItem(key));
      localStorage.setItem('caelestia_theme_source', 'caelestia-dynamic');

      if (wallpaperPreviewBar) wallpaperPreviewBar.style.display = 'none';
      if (extractedSwatches) extractedSwatches.replaceChildren();
      if (wallpaperFileInput) wallpaperFileInput.value = '';

      const dynamicRadio = document.getElementById('themeSourceDynamic');
      if (dynamicRadio) dynamicRadio.checked = true;
      updateThemeSourceUI('caelestia-dynamic');

      if (chrome?.storage?.local) {
        chrome.storage.local.set({ caelestia_theme_source: 'caelestia-dynamic' }, () => {
          chrome.storage.local.remove([
            'caelestia_theme',
            'caelestia_custom_palette',
            'caelestia_custom_wallpaper_data',
            'caelestia_custom_wallpaper_name',
            'caelestia_theme_preset'
          ], () => {
            if (chrome.runtime?.sendMessage) {
              chrome.runtime.sendMessage({ action: 'refreshTheme' }, () => void chrome.runtime.lastError);
            }
          });
        });
      }

      loadTheme();
      showToast('Reset to desktop dynamic theme');
    });
  }

  // --- 5. Startup & View Mode ---
  const isZenDefault = localStorage.getItem('caelestia_zen') !== 'false';
  if (radioZen && radioDashboard) {
    if (isZenDefault) {
      radioZen.checked = true;
    } else {
      radioDashboard.checked = true;
    }

    document.querySelectorAll('input[name="defaultView"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const isZen = radioZen.checked;
        localStorage.setItem('caelestia_zen', String(isZen));
        showToast(isZen ? 'Default startup set to Zen Mode' : 'Default startup set to Full Dashboard');
      });
    });
  }

  // --- 5B. Fullscreen & Tiling Window Manager Strategy ---
  const savedStrategy = localStorage.getItem('caelestia_fullscreen_strategy') || 'tiling-immersive';
  const strategyRadio = document.querySelector(`input[name="fullscreenStrategy"][value="${savedStrategy}"]`);
  if (strategyRadio) strategyRadio.checked = true;

  document.querySelectorAll('input[name="fullscreenStrategy"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const val = radio.value;
      localStorage.setItem('caelestia_fullscreen_strategy', val);
      if (chrome?.storage?.local) {
        chrome.storage.local.set({ caelestia_fullscreen_strategy: val });
      }
      showToast(`Fullscreen strategy: ${val === 'tiling-immersive' ? 'Tiling Immersive' : val}`);
    });
  });

  const toggleZenFullscreen = document.getElementById('toggleZenFullscreen');
  if (toggleZenFullscreen) {
    toggleZenFullscreen.checked = localStorage.getItem('caelestia_zen_fullscreen') !== 'false';
    toggleZenFullscreen.addEventListener('change', () => {
      const isChecked = toggleZenFullscreen.checked;
      localStorage.setItem('caelestia_zen_fullscreen', String(isChecked));
      if (chrome?.storage?.local) {
        chrome.storage.local.set({ caelestia_zen_fullscreen: isChecked });
      }
      showToast(isChecked ? 'Zen Mode fullscreen enabled' : 'Zen Mode fullscreen disabled');
    });
  }

  // --- 5C. Desktop Environment & Bridge Detection Banner ---
  const desktopStatusText = document.getElementById('desktopStatusText');
  async function checkDesktopStatus() {
    if (!desktopStatusText) return;
    try {
      let info = null;
      if (chrome?.runtime?.sendMessage) {
        info = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ action: 'getDesktopInfo' }, (res) => {
            resolve(res);
          });
        });
      }
      if (!info) {
        const resp = await fetch('http://127.0.0.1:39123/desktop-info', { signal: AbortSignal.timeout(600) });
        if (resp.ok) info = await resp.json();
      }

      if (info) {
        const de = (info.desktop || 'Linux').toUpperCase();
        const comp = info.compositor || 'Compositor';
        const tilingTag = info.is_tiling ? ' • Tiling' : '';
        const wpTag = info.wallpaper ? ' • Wallpaper Linked' : '';
        const variantTag = info.variant ? ` • Variant: ${info.variant.toUpperCase()}` : '';
        desktopStatusText.textContent = `Connected: ${de} (${comp}${tilingTag})${wpTag} • Mode: ${(info.mode || 'dark').toUpperCase()}${variantTag}`;

        if (info.variant && variantSelect) {
          const v = info.variant.toLowerCase().replace(/[-\s]/g, '_');
          variantSelect.value = v;
          localStorage.setItem('caelestia_theme_variant', v);
          document.documentElement.setAttribute('data-variant', v);
        }
      } else {
        desktopStatusText.textContent = 'Bridge Idle: Run ./caelestia-bridge.py or ./install-native-host.sh for live sync.';
      }
    } catch (_) {
      if (desktopStatusText) {
        desktopStatusText.textContent = 'Bridge Idle: Run ./caelestia-bridge.py or ./install-native-host.sh for live sync.';
      }
    }
  }
  checkDesktopStatus();

  // --- 6. Navigation Hints Bar ---
  const showHints = localStorage.getItem('caelestia_show_hints') !== 'false';
  if (toggleHints) {
    toggleHints.checked = showHints;
    toggleHints.addEventListener('change', () => {
      localStorage.setItem('caelestia_show_hints', String(toggleHints.checked));
      showToast(toggleHints.checked ? 'Hints bar enabled' : 'Hints bar hidden');
    });
  }

  // --- 7. Search Engine ---
  const currentEngine = localStorage.getItem('caelestia_engine') || 'google';
  const engineRadio = document.querySelector(`input[name="searchEngine"][value="${currentEngine}"]`);
  if (engineRadio) engineRadio.checked = true;

  document.querySelectorAll('input[name="searchEngine"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      localStorage.setItem('caelestia_engine', radio.value);
      showToast(`Default search set to ${radio.value.toUpperCase()}`);
    });
  });

  // --- 8. Replay Onboarding Tour ---
  if (btnRestartTour) {
    btnRestartTour.addEventListener('click', () => {
      localStorage.removeItem('caelestia_onboarded');
      window.location.href = 'newtab.html#onboarding';
    });
  }
})();

