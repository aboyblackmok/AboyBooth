(() => {
  'use strict';

  // -----------------------------
  // Configuration Data
  // -----------------------------
  const THEME_STORAGE_KEY = 'aboyphotobooth-theme';

  const FILTERS = [
    { id: 'normal', name: 'Normal', css: 'none', swatch: 'linear-gradient(135deg, #ffd166, #06d6a0)' },
    { id: 'bw', name: 'Noir', css: 'grayscale(100%) contrast(1.18)', swatch: 'linear-gradient(135deg, #1b1b1b, #d8d8d8)' },
    { id: 'vintage', name: 'Vintage', css: 'sepia(0.55) contrast(1.06) brightness(0.98) saturate(0.9)', swatch: 'linear-gradient(135deg, #c69c6d, #6f4e37)' },
    { id: 'warm', name: 'Sunset', css: 'sepia(0.22) saturate(1.38) brightness(1.04) hue-rotate(-8deg)', swatch: 'linear-gradient(135deg, #ff7b54, #ffd56f)' },
    { id: 'cool', name: 'Cool', css: 'contrast(1.08) brightness(1.03) saturate(0.92) hue-rotate(12deg)', swatch: 'linear-gradient(135deg, #4ea8de, #c2e7ff)' },
    { id: 'dreamy', name: 'Pink', css: 'brightness(1.07) contrast(0.96) saturate(1.18) sepia(0.14) hue-rotate(-22deg)', swatch: 'linear-gradient(135deg, #ffafcc, #fde2e4)' },
  ];

  const LAYOUTS = [
    { id: 'strip4', name: 'Strip 4', fullName: 'Strip 4 Foto', slots: 4, cols: 1, rows: 4, cellW: 520, cellH: 390, pad: 34, gap: 22, footer: 112 },
    { id: 'strip3', name: 'Strip 3', fullName: 'Strip 3 Foto', slots: 3, cols: 1, rows: 3, cellW: 540, cellH: 405, pad: 36, gap: 24, footer: 116 },
    { id: 'grid4', name: 'Grid 2×2', fullName: 'Grid 2×2', slots: 4, cols: 2, rows: 2, cellW: 460, cellH: 345, pad: 36, gap: 22, footer: 110 },
    { id: 'single', name: 'Polaroid', fullName: 'Polaroid', slots: 1, cols: 1, rows: 1, cellW: 640, cellH: 520, pad: 42, gap: 0, footer: 140 },
  ];

  const FRAMES = [
    { id: 'white', name: 'Putih Klasik', bg: '#ffffff', text: '#201e1b', sub: '#7a746a', slotBg: '#ece7df', swatch: '#ffffff' },
    { id: 'cream', name: 'Krem Retro', bg: '#f6efe2', text: '#352b22', sub: '#877664', slotBg: '#e4d8c3', swatch: '#f6efe2' },
    { id: 'dark', name: 'Hitam Studio', bg: '#1b1a18', text: '#f7f3ec', sub: '#a69f93', slotBg: '#2e2c28', swatch: '#1b1a18' },
    { id: 'pink', name: 'Blush Pink', bg: '#f9d9e2', text: '#4a2330', sub: '#945b6c', slotBg: '#efc0ce', swatch: '#f9d9e2' },
    { id: 'sage', name: 'Sage Green', bg: '#d5e2d4', text: '#203324', sub: '#5c7560', slotBg: '#bdd0bb', swatch: '#d5e2d4' },
    { id: 'sky', name: 'Biru Langit', bg: '#d8e8f8', text: '#1d3247', sub: '#55728f', slotBg: '#bed6ee', swatch: '#d8e8f8' },
    {
      id: 'sunset',
      name: 'Gradasi Pastel',
      bg: 'gradient',
      gradient: ['#ffe3dc', '#fff1d0', '#e1f0ff'],
      text: '#2e2726',
      sub: '#7b6b68',
      slotBg: 'rgba(255,255,255,0.6)',
      swatch: 'linear-gradient(135deg, #ffe3dc, #fff1d0, #d8ecff)',
    },
  ];

  const STICKER_OPTIONS = ['✨', '💖', '⭐', '🎀', '🌼', '🦋', '🕶️', '🔥', '👑', '🍒'];

  // -----------------------------
  // State
  // -----------------------------
  const state = {
    theme: 'light',
    timerSeconds: 3,
    stream: null,
    facingMode: 'user',
    mirrored: true,
    soundEnabled: true,
    isCapturing: false,
    filterId: 'normal',
    layoutId: 'strip4',
    frameId: 'white',
    caption: 'MOMEN SERU',
    showDate: true,
    photos: [], // Array of Image elements or null per slot
    slotRects: [],
    stickers: [], // [{ id, symbol, x, y, scale, rotation }] normalized x,y (0..1)
    selectedStickerId: null,
    stickerDrag: null, // { mode: 'move' | 'resize', id, startX, startY, origX, origY, origDist, origScale, moved }
    nextStickerId: 1,
    gallery: [],
    stripVersion: 0,
    lastQrVersion: -1,
    lastQrUrl: '',
    lastQrInfo: '',
    audioCtx: null,
    cameraReady: false,
    toastTimer: null,
  };

  const liquidControls = {};

  // -----------------------------
  // DOM References
  // -----------------------------
  const el = {
    video: document.getElementById('video'),
    captureCanvas: document.getElementById('captureCanvas'),
    stripCanvas: document.getElementById('stripCanvas'),
    cameraStatus: document.getElementById('cameraStatus'),
    statusText: document.getElementById('statusText'),
    shotCounter: document.getElementById('shotCounter'),
    countdownOverlay: document.getElementById('countdownOverlay'),
    countdownNumber: document.getElementById('countdownNumber'),
    countdownLabel: document.getElementById('countdownLabel'),
    flashOverlay: document.getElementById('flashOverlay'),
    cameraFallback: document.getElementById('cameraFallback'),
    fallbackTitle: document.getElementById('fallbackTitle'),
    fallbackDesc: document.getElementById('fallbackDesc'),
    themeTrack: document.getElementById('themeTrack'),
    timerTrack: document.getElementById('timerTrack'),
    filterTrack: document.getElementById('filterTrack'),
    layoutTrack: document.getElementById('layoutTrack'),
    activeFilterName: document.getElementById('activeFilterName'),
    activeLayoutName: document.getElementById('activeLayoutName'),
    btnSound: document.getElementById('btnSound'),
    soundIcon: document.getElementById('soundIcon'),
    btnMirror: document.getElementById('btnMirror'),
    btnSwitchCam: document.getElementById('btnSwitchCam'),
    btnRetryCam: document.getElementById('btnRetryCam'),
    btnFallbackUpload: document.getElementById('btnFallbackUpload'),
    btnCapture: document.getElementById('btnCapture'),
    shutterText: document.getElementById('shutterText'),
    btnUpload: document.getElementById('btnUpload'),
    fileInput: document.getElementById('fileInput'),
    frameColorList: document.getElementById('frameColorList'),
    stickerPalette: document.getElementById('stickerPalette'),
    stickerHint: document.getElementById('stickerHint'),
    stickerInspector: document.getElementById('stickerInspector'),
    btnStickerZoomOut: document.getElementById('btnStickerZoomOut'),
    btnStickerZoomIn: document.getElementById('btnStickerZoomIn'),
    stickerZoomSlider: document.getElementById('stickerZoomSlider'),
    stickerZoomValue: document.getElementById('stickerZoomValue'),
    stickerRotateSlider: document.getElementById('stickerRotateSlider'),
    btnDeleteSticker: document.getElementById('btnDeleteSticker'),
    btnClearStickers: document.getElementById('btnClearStickers'),
    captionInput: document.getElementById('captionInput'),
    showDateCheckbox: document.getElementById('showDateCheckbox'),
    stripTip: document.getElementById('stripTip'),
    btnDownload: document.getElementById('btnDownload'),
    btnQr: document.getElementById('btnQr'),
    btnCopy: document.getElementById('btnCopy'),
    btnReset: document.getElementById('btnReset'),
    qrModal: document.getElementById('qrModal'),
    btnCloseQr: document.getElementById('btnCloseQr'),
    qrExpireSelect: document.getElementById('qrExpireSelect'),
    btnGenerateQr: document.getElementById('btnGenerateQr'),
    qrLoading: document.getElementById('qrLoading'),
    qrError: document.getElementById('qrError'),
    qrResult: document.getElementById('qrResult'),
    qrCodeBox: document.getElementById('qrCodeBox'),
    qrExpireInfo: document.getElementById('qrExpireInfo'),
    qrLinkInput: document.getElementById('qrLinkInput'),
    btnCopyQrLink: document.getElementById('btnCopyQrLink'),
    btnDownloadQr: document.getElementById('btnDownloadQr'),
    qrOpenLink: document.getElementById('qrOpenLink'),
    customQrInput: document.getElementById('customQrInput'),
    btnCustomQr: document.getElementById('btnCustomQr'),
    gallerySection: document.getElementById('gallerySection'),
    galleryList: document.getElementById('galleryList'),
    btnClearGallery: document.getElementById('btnClearGallery'),
    toast: document.getElementById('toast'),
  };

  const getLayout = () => LAYOUTS.find((l) => l.id === state.layoutId) || LAYOUTS[0];
  const getFilter = () => FILTERS.find((f) => f.id === state.filterId) || FILTERS[0];
  const getFrame = () => FRAMES.find((f) => f.id === state.frameId) || FRAMES[0];
  const getSelectedSticker = () => state.stickers.find((s) => s.id === state.selectedStickerId) || null;

  // -----------------------------
  // Liquid Glass Draggable Indicator
  // -----------------------------
  function createLiquidSegment(trackEl, { onChange } = {}) {
    if (!trackEl) return null;

    const thumb = trackEl.querySelector('.lg-thumb');
    const ghost = trackEl.querySelector('.lg-ghost');
    const items = Array.from(trackEl.querySelectorAll('.lg-item'));
    if (!thumb || !items.length) return null;

    let currentIndex = Math.max(0, items.findIndex((i) => i.classList.contains('active')));
    let isDragging = false;
    let pointerId = null;
    let startClientX = 0;
    let dragThumbX = 0;
    let lastClientX = 0;
    let lastTime = 0;
    let velocity = 0;
    let moveTimer = null;
    let didDrag = false;
    let currentX = 4;

    const getMetrics = () => {
      const trackRect = trackEl.getBoundingClientRect();
      const pad = 4;
      const rects = items.map((item) => {
        const r = item.getBoundingClientRect();
        return {
          left: r.left - trackRect.left + trackEl.scrollLeft,
          width: r.width,
          center: r.left - trackRect.left + trackEl.scrollLeft + r.width / 2,
        };
      });
      const firstLeft = rects.length ? rects[0].left : pad;
      const lastRight = rects.length
        ? rects[rects.length - 1].left + rects[rects.length - 1].width
        : trackEl.scrollWidth - pad;
      return {
        rects,
        pad,
        trackLeft: trackRect.left,
        minLeft: firstLeft,
        maxRight: lastRight,
      };
    };

    const setLensVars = ({ x, w, trailX = x, sx = 1, sy = 1, skew = 0, motionBlur = 0, lensBlur = 0, glareX = 32 }) => {
      trackEl.style.setProperty('--lg-x', `${x.toFixed(2)}px`);
      trackEl.style.setProperty('--lg-w', `${w.toFixed(2)}px`);
      trackEl.style.setProperty('--lg-trail-x', `${trailX.toFixed(2)}px`);
      trackEl.style.setProperty('--lg-sx', sx.toFixed(3));
      trackEl.style.setProperty('--lg-sy', sy.toFixed(3));
      trackEl.style.setProperty('--lg-trail-sx', (1 + Math.abs(sx - 1) * 1.45).toFixed(3));
      trackEl.style.setProperty('--lg-trail-sy', Math.max(0.92, sy - 0.03).toFixed(3));
      trackEl.style.setProperty('--lg-skew', `${skew.toFixed(2)}deg`);
      trackEl.style.setProperty('--lg-motion-blur', `${motionBlur.toFixed(2)}px`);
      trackEl.style.setProperty('--lg-lens-blur', `${lensBlur.toFixed(2)}px`);
      trackEl.style.setProperty('--lg-glare-x', `${glareX.toFixed(1)}%`);
      currentX = x;
    };

    const updateActiveClasses = (idx) => {
      items.forEach((btn, i) => {
        const active = i === idx;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    };

    const snapTo = (idx, { animate = true, triggerChange = false } = {}) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx));
      const prevIdx = currentIndex;
      const metrics = getMetrics();
      const target = metrics.rects[clamped];
      if (!target) return;

      const delta = target.left - currentX;
      currentIndex = clamped;
      updateActiveClasses(clamped);

      if (animate && Math.abs(delta) > 4) {
        const dir = Math.sign(delta);
        const speedNorm = Math.min(1, Math.abs(delta) / 260);
        trackEl.classList.add('is-moving');

        // Apply motion blur wake along direction of travel
        setLensVars({
          x: target.left,
          w: target.width,
          trailX: target.left - dir * (18 + speedNorm * 32),
          sx: 1 + speedNorm * 0.14,
          sy: 1.07,
          skew: dir * -speedNorm * 9,
          motionBlur: 6 + speedNorm * 10,
          lensBlur: 0.7 + speedNorm * 1.1,
          glareX: dir > 0 ? 72 : 28,
        });

        clearTimeout(moveTimer);
        moveTimer = setTimeout(() => {
          setLensVars({
            x: target.left,
            w: target.width,
            trailX: target.left,
            sx: 1,
            sy: 1,
            skew: 0,
            motionBlur: 0,
            lensBlur: 0,
            glareX: 34,
          });
          setTimeout(() => trackEl.classList.remove('is-moving'), 180);
        }, 120);
      } else {
        setLensVars({ x: target.left, w: target.width, trailX: target.left });
      }

      if (triggerChange && clamped !== prevIdx && onChange) {
        onChange(items[clamped].dataset.value, clamped);
      }

      // Ensure active item stays visible when track scrolls horizontally on mobile
      if (trackEl.scrollWidth > trackEl.clientWidth + 2) {
        const viewLeft = trackEl.scrollLeft;
        const viewRight = viewLeft + trackEl.clientWidth;
        const itemLeft = target.left - metrics.pad;
        const itemRight = target.left + target.width + metrics.pad;
        if (itemLeft < viewLeft) {
          trackEl.scrollTo({ left: itemLeft, behavior: animate ? 'smooth' : 'auto' });
        } else if (itemRight > viewRight) {
          trackEl.scrollTo({ left: itemRight - trackEl.clientWidth, behavior: animate ? 'smooth' : 'auto' });
        }
      }
    };

    const setValue = (val, { animate = false } = {}) => {
      const idx = items.findIndex((i) => i.dataset.value === String(val));
      if (idx !== -1) snapTo(idx, { animate, triggerChange: false });
    };

    const nearestIndex = (centerX) => {
      const metrics = getMetrics();
      let bestIdx = 0;
      let bestDist = Infinity;
      metrics.rects.forEach((r, idx) => {
        const d = Math.abs(centerX - r.center);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      return bestIdx;
    };

    // Pointer-based drag & click
    trackEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      didDrag = false;
      pointerId = e.pointerId;
      trackEl.setPointerCapture(pointerId);

      const metrics = getMetrics();
      const pointerX = e.clientX - metrics.trackLeft + trackEl.scrollLeft;
      const activeRect = metrics.rects[currentIndex];
      startClientX = e.clientX;
      lastClientX = e.clientX;
      lastTime = performance.now();
      velocity = 0;

      // Clamp strictly within the first and last option items (never into empty space)
      dragThumbX = Math.max(
        metrics.minLeft,
        Math.min(metrics.maxRight - activeRect.width, activeRect.left)
      );

      // Highlight drag feel immediately if grabbing thumb or dragging
      const insideActive = pointerX >= activeRect.left && pointerX <= activeRect.left + activeRect.width;
      if (insideActive) {
        trackEl.classList.add('is-dragging');
        setLensVars({
          x: dragThumbX,
          w: activeRect.width,
          trailX: dragThumbX,
          sx: 1.06,
          sy: 1.1,
          motionBlur: 3,
          lensBlur: 0.35,
          glareX: 50,
        });
      }
    });

    trackEl.addEventListener('pointermove', (e) => {
      if (!isDragging || e.pointerId !== pointerId) return;

      const now = performance.now();
      const dt = Math.max(8, now - lastTime);
      const dx = e.clientX - lastClientX;
      const totalMove = Math.abs(e.clientX - startClientX);
      if (totalMove > 5) {
        didDrag = true;
        trackEl.classList.add('is-dragging');
      }

      if (didDrag) {
        const rawVx = dx / dt; // px/ms
        velocity = velocity * 0.4 + rawVx * 0.6;
        const speed = Math.min(2.2, Math.abs(velocity));

        const metrics = getMetrics();
        const activeRect = metrics.rects[currentIndex];
        const pointerX = e.clientX - metrics.trackLeft + trackEl.scrollLeft;
        const targetW = activeRect.width;
        const rawX = pointerX - targetW / 2;
        dragThumbX = Math.max(metrics.minLeft, Math.min(metrics.maxRight - targetW, rawX));

        const dir = Math.sign(velocity);
        const trailOffset = -dir * Math.min(46, speed * 30);
        const sx = 1.05 + speed * 0.14;
        const sy = 1.1 - Math.min(0.08, speed * 0.035);
        const skew = -dir * Math.min(13, speed * 9);
        const motionBlur = 3 + speed * 9;
        const lensBlur = Math.min(2.1, speed * 0.9);
        const glareX = Math.max(12, Math.min(88, 50 + velocity * 32));

        setLensVars({
          x: dragThumbX,
          w: targetW,
          trailX: dragThumbX + trailOffset,
          sx,
          sy,
          skew,
          motionBlur,
          lensBlur,
          glareX,
        });

        // Live highlight the hovered segment as glass passes over it
        const hovered = nearestIndex(dragThumbX + targetW / 2);
        updateActiveClasses(hovered);
      }

      lastClientX = e.clientX;
      lastTime = now;
    });

    const endDrag = (e) => {
      if (!isDragging || (pointerId !== null && e.pointerId !== pointerId)) return;
      isDragging = false;
      trackEl.classList.remove('is-dragging');

      const metrics = getMetrics();
      const pointerX = e.clientX - metrics.trackLeft + trackEl.scrollLeft;
      const targetIdx = didDrag
        ? nearestIndex(dragThumbX + metrics.rects[currentIndex].width / 2)
        : nearestIndex(pointerX);

      // Release with smooth spring + brief motion blur settle
      snapTo(targetIdx, { animate: true, triggerChange: true });

      if (pointerId !== null && trackEl.hasPointerCapture(pointerId)) {
        trackEl.releasePointerCapture(pointerId);
      }
      pointerId = null;
    };

    trackEl.addEventListener('pointerup', endDrag);
    trackEl.addEventListener('pointercancel', endDrag);

    // Keyboard accessibility
    items.forEach((btn, idx) => {
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = (idx + 1) % items.length;
          snapTo(next, { animate: true, triggerChange: true });
          items[next].focus();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = (idx - 1 + items.length) % items.length;
          snapTo(prev, { animate: true, triggerChange: true });
          items[prev].focus();
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          snapTo(idx, { animate: true, triggerChange: true });
        }
      });
    });

    // Initial placement
    requestAnimationFrame(() => snapTo(currentIndex, { animate: false }));

    return {
      setValue,
      refresh: () => snapTo(currentIndex, { animate: false }),
      getIndex: () => currentIndex,
    };
  }

  // -----------------------------
  // Helpers
  // -----------------------------
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2200);
  }

  function formatDateID(date = new Date()) {
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
    return `${String(date.getDate()).padStart(2, '0')} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function getAudioContext() {
    if (!state.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) state.audioCtx = new AudioCtx();
    }
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  function playBeep(freq = 760, duration = 0.08, gainValue = 0.09) {
    if (!state.soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function playShutterSound() {
    if (!state.soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  function setStatus(type, text) {
    el.cameraStatus.className = `hud-badge ${type}`;
    el.statusText.textContent = text;
  }

  function triggerFlash() {
    el.flashOverlay.classList.remove('flash');
    void el.flashOverlay.offsetWidth;
    el.flashOverlay.classList.add('flash');
  }

  function updateCountersAndButtons() {
    const layout = getLayout();
    const filled = state.photos.filter(Boolean).length;
    el.shotCounter.textContent = `${filled} / ${layout.slots}`;

    const hasAny = filled > 0;
    const isComplete = filled === layout.slots;

    el.btnDownload.disabled = !hasAny || state.isCapturing;
    el.btnQr.disabled = !hasAny || state.isCapturing;
    el.btnCopy.disabled = !hasAny || state.isCapturing;
    el.btnReset.disabled = !hasAny || state.isCapturing;
    el.btnCapture.disabled = state.isCapturing;

    if (state.isCapturing) {
      el.shutterText.textContent = 'Memotret…';
    } else if (isComplete) {
      el.shutterText.textContent = 'Foto Ulang';
    } else {
      el.shutterText.textContent = 'Ambil Foto';
    }

    if (state.selectedStickerId) {
      el.stripTip.textContent = 'Seret stiker / scroll untuk zoom';
    } else if (isComplete) {
      el.stripTip.textContent = 'Klik slot untuk ulangi';
    } else {
      el.stripTip.textContent = 'Spasi untuk mulai foto';
    }
  }

  // -----------------------------
  // Theme Management
  // -----------------------------
  function applyTheme(theme, persist = false) {
    const next = theme === 'dark' ? 'dark' : 'light';
    state.theme = next;
    document.documentElement.setAttribute('data-theme', next);
    if (liquidControls.theme) liquidControls.theme.setValue(next, { animate: persist });

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      saved = null;
    }

    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved, false);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark', false);
    } else {
      applyTheme('light', false);
    }
  }

  // -----------------------------
  // Camera Management
  // -----------------------------
  async function startCamera() {
    stopCamera();
    state.cameraReady = false;
    el.cameraFallback.classList.add('hidden');
    setStatus('', 'Menyiapkan');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('error', 'No Camera');
      el.fallbackTitle.textContent = 'Browser tidak mendukung kamera';
      el.fallbackDesc.textContent = 'Gunakan browser modern lewat HTTPS/localhost, atau unggah foto.';
      el.cameraFallback.classList.remove('hidden');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: state.facingMode,
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      state.stream = stream;
      el.video.srcObject = stream;
      await el.video.play();

      state.cameraReady = true;
      el.video.classList.toggle('mirrored', state.mirrored);
      applyLiveFilter();
      setStatus('live', 'LIVE');
    } catch (err) {
      state.cameraReady = false;
      setStatus('error', 'Akses Ditolak');
      const isDenied = err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      el.fallbackTitle.textContent = isDenied ? 'Izin kamera belum diberikan' : 'Kamera tidak ditemukan';
      el.fallbackDesc.textContent = isDenied
        ? 'Kalo mau pake, izinin dulu akses kameranya'
        : 'Kamera tidak terdeteksi. Anda tetap bisa unggah foto dari perangkat.';
      el.cameraFallback.classList.remove('hidden');
    }
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach((track) => track.stop());
      state.stream = null;
    }
  }

  function applyLiveFilter() {
    const filter = getFilter();
    el.video.style.filter = filter.css;
    el.activeFilterName.textContent = filter.name;
  }

  // -----------------------------
  // Capture Logic
  // -----------------------------
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function captureFrameFromVideo() {
    const video = el.video;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;

    const layout = getLayout();
    const targetRatio = layout.cellW / layout.cellH;
    const videoRatio = vw / vh;

    let sx = 0, sy = 0, sw = vw, sh = vh;
    if (videoRatio > targetRatio) {
      sw = vh * targetRatio;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / targetRatio;
      sy = (vh - sh) / 2;
    }

    const canvas = el.captureCanvas;
    canvas.width = layout.cellW * 2;
    canvas.height = layout.cellH * 2;
    const ctx = canvas.getContext('2d');

    ctx.save();
    ctx.filter = getFilter().css;
    if (state.mirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    return loadImage(canvas.toDataURL('image/png'));
  }

  async function runCountdown(seconds, label) {
    if (seconds <= 0) return;

    el.countdownOverlay.classList.remove('hidden');
    el.countdownLabel.textContent = label;

    for (let i = seconds; i > 0; i--) {
      el.countdownNumber.textContent = String(i);
      el.countdownNumber.style.animation = 'none';
      void el.countdownNumber.offsetWidth;
      el.countdownNumber.style.animation = '';
      playBeep(i === 1 ? 980 : 660, 0.08, 0.08);
      await sleep(1000);
    }

    el.countdownOverlay.classList.add('hidden');
  }

  async function captureSequence(specificSlot = null) {
    if (state.isCapturing) return;

    if (!state.cameraReady) {
      showToast('Kamera belum aktif. Pakai tombol + Unggah.');
      return;
    }

    const layout = getLayout();
    const timerSeconds = Number(state.timerSeconds) || 0;

    let targets = [];
    if (specificSlot !== null) {
      targets = [specificSlot];
    } else {
      const emptyIndices = [];
      for (let i = 0; i < layout.slots; i++) {
        if (!state.photos[i]) emptyIndices.push(i);
      }
      if (emptyIndices.length === 0) {
        state.photos = new Array(layout.slots).fill(null);
        renderStrip();
        targets = Array.from({ length: layout.slots }, (_, idx) => idx);
      } else {
        targets = emptyIndices;
      }
    }

    state.isCapturing = true;
    updateCountersAndButtons();
    setStatus('recording', 'REC');

    try {
      for (let t = 0; t < targets.length; t++) {
        const slotIndex = targets[t];
        const label = specificSlot !== null
          ? `Ulangi Foto ${slotIndex + 1}`
          : `Foto ${slotIndex + 1} / ${layout.slots}`;

        await runCountdown(t === 0 ? timerSeconds : Math.min(timerSeconds, 3), label);

        triggerFlash();
        playShutterSound();

        const img = await captureFrameFromVideo();
        if (img) {
          state.photos[slotIndex] = img;
          renderStrip();
          updateCountersAndButtons();
        }

        if (t < targets.length - 1) await sleep(650);
      }

      if (state.photos.filter(Boolean).length === layout.slots) {
        saveToGallery();
        showToast('Photostrip siap!');
      } else {
        showToast(`Foto ${targets[0] + 1} diperbarui.`);
      }
    } catch (err) {
      console.error(err);
      showToast('Gagal mengambil foto.');
    } finally {
      state.isCapturing = false;
      el.countdownOverlay.classList.add('hidden');
      setStatus(state.cameraReady ? 'live' : 'error', state.cameraReady ? 'LIVE' : 'OFF');
      updateCountersAndButtons();
    }
  }

  // -----------------------------
  // File Upload Support
  // -----------------------------
  async function handleFileUpload(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;

    const layout = getLayout();
    let added = 0;

    for (const file of files) {
      const nextEmpty = state.photos.findIndex((p) => !p);
      const targetIndex = nextEmpty !== -1 ? nextEmpty : added % layout.slots;
      if (nextEmpty === -1 && added >= layout.slots) break;

      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });

      const rawImg = await loadImage(dataUrl);
      const processed = applyFilterToUploadedImage(rawImg, layout.cellW, layout.cellH);
      state.photos[targetIndex] = await loadImage(processed);
      added++;
    }

    renderStrip();
    updateCountersAndButtons();

    if (state.photos.filter(Boolean).length === layout.slots) {
      saveToGallery();
      showToast(`${added} foto ditambahkan — strip selesai!`);
    } else {
      showToast(`${added} foto berhasil diunggah.`);
    }

    el.fileInput.value = '';
  }

  function applyFilterToUploadedImage(img, cellW, cellH) {
    const canvas = document.createElement('canvas');
    canvas.width = cellW * 2;
    canvas.height = cellH * 2;
    const ctx = canvas.getContext('2d');
    ctx.filter = getFilter().css;
    drawImageCover(ctx, img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  }

  // -----------------------------
  // Free Sticker Helpers & Inspector
  // -----------------------------
  function getStickerBaseSize(layout = getLayout()) {
    return Math.round(layout.cellW * 0.16);
  }

  function getStickerMetrics(sticker, canvasW, canvasH) {
    const base = getStickerBaseSize();
    const size = base * sticker.scale;
    const cx = sticker.x * canvasW;
    const cy = sticker.y * canvasH;
    const half = size * 0.56;
    const rad = (sticker.rotation * Math.PI) / 180;
    return { cx, cy, size, half, rad };
  }

  function pointToStickerLocal(px, py, m) {
    const dx = px - m.cx;
    const dy = py - m.cy;
    const cos = Math.cos(-m.rad);
    const sin = Math.sin(-m.rad);
    return {
      lx: dx * cos - dy * sin,
      ly: dx * sin + dy * cos,
    };
  }

  function hitTestStickers(px, py) {
    const w = el.stripCanvas.width;
    const h = el.stripCanvas.height;

    // First check resize handle of currently selected sticker
    const selected = getSelectedSticker();
    if (selected) {
      const m = getStickerMetrics(selected, w, h);
      const { lx, ly } = pointToStickerLocal(px, py, m);
      const hx = m.half + 10;
      const hy = m.half + 10;
      if (Math.hypot(lx - hx, ly - hy) <= 22) {
        return { mode: 'resize', sticker: selected };
      }
    }

    // Check sticker bodies top-to-bottom (last drawn = top)
    for (let i = state.stickers.length - 1; i >= 0; i--) {
      const st = state.stickers[i];
      const m = getStickerMetrics(st, w, h);
      const { lx, ly } = pointToStickerLocal(px, py, m);
      if (Math.abs(lx) <= m.half && Math.abs(ly) <= m.half) {
        return { mode: 'move', sticker: st };
      }
    }
    return null;
  }

  function addSticker(symbol) {
    const jitter = (state.stickers.length % 5) * 0.035 - 0.07;
    const sticker = {
      id: state.nextStickerId++,
      symbol,
      x: Math.max(0.12, Math.min(0.88, 0.5 + jitter)),
      y: Math.max(0.1, Math.min(0.85, 0.45 + jitter)),
      scale: 1,
      rotation: 0,
    };
    state.stickers.push(sticker);
    state.selectedStickerId = sticker.id;
    state.stripVersion++;
    syncStickerInspector();
    renderStrip(true);
    updateCountersAndButtons();
    showToast('Stiker ditambah! Seret bebas di strip.');
  }

  function setSelectedStickerScale(newScale) {
    const st = getSelectedSticker();
    if (!st) return;
    st.scale = Math.max(0.35, Math.min(3.8, Math.round(newScale * 100) / 100));
    state.stripVersion++;
    syncStickerInspector();
    renderStrip(true);
  }

  function syncStickerInspector() {
    const st = getSelectedSticker();
    if (!st) {
      el.stickerInspector.classList.add('hidden');
      el.stickerHint.textContent = state.stickers.length ? `${state.stickers.length} terpasang` : 'Klik untuk tambah';
      return;
    }

    const pct = Math.round(st.scale * 100);
    el.stickerInspector.classList.remove('hidden');
    el.stickerZoomSlider.value = String(pct);
    el.stickerZoomValue.textContent = `${pct}%`;
    el.stickerRotateSlider.value = String(Math.round(st.rotation));
    el.stickerHint.textContent = `${st.symbol} dipilih`;
  }

  // -----------------------------
  // Canvas Strip Rendering
  // -----------------------------
  function drawImageCover(ctx, img, x, y, w, h) {
    const ir = img.width / img.height;
    const tr = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;

    if (ir > tr) {
      sw = img.height * tr;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / tr;
      sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function renderStrip(showHandles = true) {
    const layout = getLayout();
    const frame = getFrame();

    const canvasW = layout.pad * 2 + layout.cols * layout.cellW + (layout.cols - 1) * layout.gap;
    const canvasH = layout.pad + layout.rows * layout.cellH + (layout.rows - 1) * layout.gap + layout.footer;

    const canvas = el.stripCanvas;
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');

    // Frame background
    if (frame.bg === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
      grad.addColorStop(0, frame.gradient[0]);
      grad.addColorStop(0.5, frame.gradient[1]);
      grad.addColorStop(1, frame.gradient[2]);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = frame.bg;
    }
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Delicate outer rim
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, canvasW - 4, canvasH - 4);

    // Draw Photo Slots
    state.slotRects = [];
    for (let i = 0; i < layout.slots; i++) {
      const col = i % layout.cols;
      const row = Math.floor(i / layout.cols);
      const x = layout.pad + col * (layout.cellW + layout.gap);
      const y = layout.pad + row * (layout.cellH + layout.gap);
      state.slotRects.push({ index: i, x, y, w: layout.cellW, h: layout.cellH });

      ctx.save();
      roundRectPath(ctx, x, y, layout.cellW, layout.cellH, 10);
      ctx.clip();

      const photo = state.photos[i];
      if (photo) {
        drawImageCover(ctx, photo, x, y, layout.cellW, layout.cellH);
      } else {
        ctx.fillStyle = frame.slotBg;
        ctx.fillRect(x, y, layout.cellW, layout.cellH);

        ctx.fillStyle = frame.sub;
        ctx.globalAlpha = 0.55;
        ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), x + layout.cellW / 2, y + layout.cellH / 2 - 12);

        ctx.font = '500 18px "DM Mono", monospace';
        ctx.fillText('SLOT KOSONG', x + layout.cellW / 2, y + layout.cellH / 2 + 28);
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      roundRectPath(ctx, x, y, layout.cellW, layout.cellH, 10);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Footer text (caption + date)
    const footerStart = layout.pad + layout.rows * layout.cellH + (layout.rows - 1) * layout.gap;
    const footerCenterY = footerStart + layout.footer / 2;
    const caption = (state.caption || '').trim();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (caption && state.showDate) {
      ctx.fillStyle = frame.text;
      ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(caption.toUpperCase(), canvasW / 2, footerCenterY - 14);

      ctx.fillStyle = frame.sub;
      ctx.font = '500 18px "DM Mono", monospace';
      ctx.fillText(formatDateID(), canvasW / 2, footerCenterY + 20);
    } else if (caption) {
      ctx.fillStyle = frame.text;
      ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(caption.toUpperCase(), canvasW / 2, footerCenterY);
    } else if (state.showDate) {
      ctx.fillStyle = frame.sub;
      ctx.font = '500 20px "DM Mono", monospace';
      ctx.fillText(formatDateID(), canvasW / 2, footerCenterY);
    }

    // Brand watermark
    ctx.fillStyle = frame.sub;
    ctx.globalAlpha = 0.45;
    ctx.font = '500 12px "DM Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(canvasW - layout.pad, canvasH - 16);
    ctx.globalAlpha = 1;

    // Draw Free-Placement Stickers on top of everything
    state.stickers.forEach((st) => {
      const m = getStickerMetrics(st, canvasW, canvasH);
      ctx.save();
      ctx.translate(m.cx, m.cy);
      ctx.rotate(m.rad);

      ctx.font = `${Math.round(m.size)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
      ctx.shadowBlur = Math.max(4, m.size * 0.12);
      ctx.fillText(st.symbol, 0, 2);

      // Selection box & zoom handle (preview only, never exported)
      if (showHandles && st.id === state.selectedStickerId) {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        const pad = 10;
        const box = m.half + pad;

        ctx.strokeStyle = 'rgba(229, 72, 59, 0.9)';
        ctx.lineWidth = 3;
        ctx.setLineDash([9, 6]);
        ctx.strokeRect(-box, -box, box * 2, box * 2);
        ctx.setLineDash([]);

        // Resize / Zoom handle knob on bottom-right corner
        ctx.beginPath();
        ctx.arc(box, box, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#e5483b';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Diagonal zoom glyph inside knob
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(box - 5, box - 5);
        ctx.lineTo(box + 5, box + 5);
        ctx.moveTo(box + 1, box + 5);
        ctx.lineTo(box + 5, box + 5);
        ctx.lineTo(box + 5, box + 1);
        ctx.stroke();
      }

      ctx.restore();
    });

    if (!showHandles) return;
  }

  function exportCleanDataUrl() {
    renderStrip(false);
    const dataUrl = el.stripCanvas.toDataURL('image/png');
    renderStrip(true);
    return dataUrl;
  }

  function exportCleanBlob() {
    return new Promise((resolve) => {
      renderStrip(false);
      el.stripCanvas.toBlob((blob) => {
        renderStrip(true);
        resolve(blob);
      }, 'image/png');
    });
  }

  // -----------------------------
  // Gallery & Export
  // -----------------------------
  function getFilename() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `aboyphotobooth-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.png`;
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function saveToGallery() {
    const dataUrl = exportCleanDataUrl();
    const time = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    state.gallery.unshift({
      id: Date.now(),
      dataUrl,
      filename: getFilename(),
      time,
    });
    if (state.gallery.length > 8) state.gallery.pop();
    renderGallery();
  }

  function renderGallery() {
    if (!state.gallery.length) {
      el.gallerySection.classList.add('hidden');
      el.galleryList.innerHTML = '';
      return;
    }

    el.gallerySection.classList.remove('hidden');
    el.galleryList.innerHTML = '';

    state.gallery.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'gallery-item';

      const img = document.createElement('img');
      img.src = item.dataUrl;
      img.alt = `Photostrip ${item.time}`;

      const meta = document.createElement('div');
      meta.className = 'gallery-item-meta';
      meta.textContent = item.time;

      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'gallery-dl-btn';
      dlBtn.textContent = 'Unduh';
      dlBtn.addEventListener('click', () => {
        downloadDataUrl(item.dataUrl, item.filename);
        showToast('Gambar diunduh.');
      });

      card.append(img, meta, dlBtn);
      el.galleryList.appendChild(card);
    });
  }

  function handleDownload() {
    if (!state.photos.some(Boolean)) return;
    downloadDataUrl(exportCleanDataUrl(), getFilename());
    showToast('Photostrip diunduh!');
  }

  async function handleCopy() {
    if (!state.photos.some(Boolean)) return;
    try {
      const blob = await exportCleanBlob();
      if (!blob || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('Gambar disalin ke clipboard!');
    } catch {
      showToast('Browser tidak mendukung salin gambar.');
    }
  }

  function handleReset() {
    const layout = getLayout();
    state.photos = new Array(layout.slots).fill(null);
    state.stickers = [];
    state.selectedStickerId = null;
    state.lastQrVersion = -1;
    state.lastQrUrl = '';
    state.stripVersion++;
    syncStickerInspector();
    renderStrip(true);
    updateCountersAndButtons();
    showToast('Canvas direset.');
  }

  // -----------------------------
  // QR Code Generation & Upload
  // -----------------------------
  function openQrModal() {
    if (!state.photos.some(Boolean)) return;
    el.qrModal.classList.remove('hidden');
    el.qrError.classList.add('hidden');
    el.qrLoading.classList.add('hidden');

    if (state.lastQrUrl && state.lastQrVersion === state.stripVersion) {
      showQrResult(state.lastQrUrl, state.lastQrInfo);
    } else {
      el.qrResult.classList.add('hidden');
    }
  }

  function closeQrModal() {
    el.qrModal.classList.add('hidden');
  }

  function showQrError(message) {
    el.qrLoading.classList.add('hidden');
    el.qrError.textContent = message;
    el.qrError.classList.remove('hidden');
  }

  function renderQrGraphic(url) {
    el.qrCodeBox.innerHTML = '';
    if (typeof QRCode === 'undefined') {
      showQrError('Library QR Code gagal dimuat. Pastikan koneksi internet aktif lalu refresh halaman.');
      return false;
    }

    new QRCode(el.qrCodeBox, {
      text: url,
      width: 200,
      height: 200,
      colorDark: '#171613',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M,
    });
    return true;
  }

  function showQrResult(url, infoText) {
    if (!renderQrGraphic(url)) return;
    el.qrLinkInput.value = url;
    el.qrOpenLink.href = url;
    el.qrExpireInfo.textContent = infoText || '';
    el.qrLoading.classList.add('hidden');
    el.qrError.classList.add('hidden');
    el.qrResult.classList.remove('hidden');
  }

  async function generatePhotoQr() {
    if (!state.photos.some(Boolean)) return;
    if (typeof QRCode === 'undefined') {
      showQrError('Library QR Code gagal dimuat. Pastikan koneksi internet aktif lalu refresh.');
      return;
    }

    const expireSeconds = Number(el.qrExpireSelect.value) || 3600;
    const expireLabel = expireSeconds === 86400 ? '24 jam' : expireSeconds === 21600 ? '6 jam' : '1 jam';

    el.qrError.classList.add('hidden');
    el.qrResult.classList.add('hidden');
    el.qrLoading.classList.remove('hidden');
    el.btnGenerateQr.disabled = true;

    try {
      const currentVersion = state.stripVersion;
      const blob = await exportCleanBlob();
      if (!blob) throw new Error('Gagal menyiapkan gambar.');

      const file = new File([blob], getFilename(), { type: 'image/png' });
      const formData = new FormData();
      formData.append('file', file);
      formData.append('expire', String(expireSeconds));

      const response = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error(`Status ${response.status}`);
      const result = await response.json();
      if (!result || result.status !== 'success' || !result.data || !result.data.url) {
        throw new Error('Respons server tidak valid.');
      }

      const shareUrl = result.data.url.replace(/^http:\/\//i, 'https://');
      const infoText = `Aktif sementara (${expireLabel}) • tmpfiles.org`;

      state.lastQrVersion = currentVersion;
      state.lastQrUrl = shareUrl;
      state.lastQrInfo = infoText;

      showQrResult(shareUrl, infoText);
      showToast('QR Code siap di-scan!');
    } catch (err) {
      console.error(err);
      showQrError('Gagal mengunggah foto. Periksa koneksi internet, atau gunakan opsi link sendiri di bawah.');
    } finally {
      el.btnGenerateQr.disabled = false;
    }
  }

  function handleCustomQr() {
    const raw = (el.customQrInput.value || '').trim();
    if (!raw) {
      showQrError('Masukkan URL foto (diawali https:// atau http://).');
      return;
    }
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('Invalid');
      showQrResult(parsed.href, 'Link kustom Anda');
      showToast('QR Code dari link sendiri siap!');
    } catch {
      showQrError('Format URL tidak valid. Contoh: https://drive.google.com/...');
    }
  }

  async function handleCopyQrLink() {
    const url = el.qrLinkInput.value;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link disalin!');
    } catch {
      el.qrLinkInput.select();
      document.execCommand('copy');
      showToast('Link disalin!');
    }
  }

  function handleDownloadQr() {
    const qrCanvas = el.qrCodeBox.querySelector('canvas');
    const qrImg = el.qrCodeBox.querySelector('img');
    const source = qrCanvas ? qrCanvas.toDataURL('image/png') : qrImg && qrImg.src;
    if (!source) return;

    loadImage(source).then((img) => {
      const pad = 28;
      const out = document.createElement('canvas');
      out.width = img.width + pad * 2;
      out.height = img.height + pad * 2 + 34;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(img, pad, pad);
      ctx.fillStyle = '#201e1b';
      ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ABOYPHOTOBOOTH', out.width / 2, out.height - 16);
      downloadDataUrl(out.toDataURL('image/png'), `qr-${getFilename()}`);
      showToast('QR diunduh!');
    });
  }

  // -----------------------------
  // Build Dynamic Controls
  // -----------------------------
  function buildFilterTrack() {
    el.filterTrack.innerHTML = '<div class="lg-ghost" aria-hidden="true"></div><div class="lg-thumb" aria-hidden="true"></div>';
    FILTERS.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lg-item${f.id === state.filterId ? ' active' : ''}`;
      btn.dataset.value = f.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(f.id === state.filterId));
      btn.innerHTML = `<span class="filter-dot" style="background:${f.swatch}"></span><span>${f.name}</span>`;
      el.filterTrack.appendChild(btn);
    });
  }

  function buildLayoutTrack() {
    el.layoutTrack.innerHTML = '<div class="lg-ghost" aria-hidden="true"></div><div class="lg-thumb" aria-hidden="true"></div>';
    LAYOUTS.forEach((l) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lg-item${l.id === state.layoutId ? ' active' : ''}`;
      btn.dataset.value = l.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(l.id === state.layoutId));
      const cells = '<i></i>'.repeat(l.slots);
      btn.innerHTML = `<span class="mini-layout-glyph cols-${l.cols}">${cells}</span><span>${l.name}</span>`;
      el.layoutTrack.appendChild(btn);
    });
  }

  function buildFrameColorControls() {
    el.frameColorList.innerHTML = '';
    FRAMES.forEach((fr) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch${fr.id === state.frameId ? ' active' : ''}`;
      btn.style.background = fr.swatch;
      btn.title = fr.name;
      btn.setAttribute('aria-label', fr.name);
      btn.addEventListener('click', () => {
        state.frameId = fr.id;
        state.stripVersion++;
        el.frameColorList.querySelectorAll('.color-swatch').forEach((s) => s.classList.remove('active'));
        btn.classList.add('active');
        renderStrip(true);
      });
      el.frameColorList.appendChild(btn);
    });
  }

  function buildStickerPalette() {
    el.stickerPalette.innerHTML = '';
    STICKER_OPTIONS.forEach((symbol) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sticker-btn';
      btn.textContent = symbol;
      btn.title = `Tambah stiker ${symbol}`;
      btn.addEventListener('click', () => addSticker(symbol));
      el.stickerPalette.appendChild(btn);
    });
  }

  function initLiquidControls() {
    liquidControls.theme = createLiquidSegment(el.themeTrack, {
      onChange: (val) => {
        applyTheme(val, true);
        showToast(val === 'dark' ? 'Mode gelap.' : 'Mode terang.');
      },
    });

    liquidControls.timer = createLiquidSegment(el.timerTrack, {
      onChange: (val) => {
        state.timerSeconds = Number(val) || 0;
      },
    });

    liquidControls.filter = createLiquidSegment(el.filterTrack, {
      onChange: (val) => {
        state.filterId = val;
        applyLiveFilter();
      },
    });

    liquidControls.layout = createLiquidSegment(el.layoutTrack, {
      onChange: (val) => {
        if (state.isCapturing || state.layoutId === val) return;
        const layout = LAYOUTS.find((l) => l.id === val);
        if (!layout) return;
        state.layoutId = val;
        el.activeLayoutName.textContent = layout.fullName;

        const resized = new Array(layout.slots).fill(null);
        for (let i = 0; i < Math.min(state.photos.length, layout.slots); i++) {
          resized[i] = state.photos[i];
        }
        state.photos = resized;
        state.stripVersion++;
        renderStrip(true);
        updateCountersAndButtons();
      },
    });

    window.addEventListener('resize', () => {
      Object.values(liquidControls).forEach((ctrl) => ctrl && ctrl.refresh());
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        Object.values(liquidControls).forEach((ctrl) => ctrl && ctrl.refresh());
      });
    }
  }

  // -----------------------------
  // Canvas Pointer Events (Sticker Drag / Zoom / Slot Retake)
  // -----------------------------
  function getCanvasPoint(e) {
    const rect = el.stripCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * el.stripCanvas.width) / rect.width,
      y: ((e.clientY - rect.top) * el.stripCanvas.height) / rect.height,
    };
  }

  function bindCanvasEvents() {
    const canvas = el.stripCanvas;

    canvas.addEventListener('pointerdown', (e) => {
      const pt = getCanvasPoint(e);
      const hit = hitTestStickers(pt.x, pt.y);

      if (hit) {
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        const st = hit.sticker;
        state.selectedStickerId = st.id;

        // Bring selected sticker to front
        const idx = state.stickers.indexOf(st);
        if (idx !== -1 && idx !== state.stickers.length - 1) {
          state.stickers.splice(idx, 1);
          state.stickers.push(st);
        }

        const cx = st.x * canvas.width;
        const cy = st.y * canvas.height;
        state.stickerDrag = {
          mode: hit.mode,
          id: st.id,
          pointerId: e.pointerId,
          startX: pt.x,
          startY: pt.y,
          origX: st.x,
          origY: st.y,
          origDist: Math.max(12, Math.hypot(pt.x - cx, pt.y - cy)),
          origScale: st.scale,
          moved: false,
        };

        syncStickerInspector();
        renderStrip(true);
        updateCountersAndButtons();
        return;
      }

      // Clicked outside any sticker: deselect first
      if (state.selectedStickerId !== null) {
        state.selectedStickerId = null;
        syncStickerInspector();
        renderStrip(true);
        updateCountersAndButtons();
        return;
      }

      // Otherwise allow clicking a photo slot to retake
      if (!state.isCapturing && state.cameraReady) {
        const slotHit = state.slotRects.find((s) => pt.x >= s.x && pt.x <= s.x + s.w && pt.y >= s.y && pt.y <= s.y + s.h);
        if (slotHit) captureSequence(slotHit.index);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const pt = getCanvasPoint(e);

      if (state.stickerDrag && state.stickerDrag.pointerId === e.pointerId) {
        const st = state.stickers.find((s) => s.id === state.stickerDrag.id);
        if (!st) return;

        if (state.stickerDrag.mode === 'move') {
          const dx = (pt.x - state.stickerDrag.startX) / canvas.width;
          const dy = (pt.y - state.stickerDrag.startY) / canvas.height;
          if (Math.hypot(dx, dy) > 0.002) state.stickerDrag.moved = true;
          st.x = Math.max(0.04, Math.min(0.96, state.stickerDrag.origX + dx));
          st.y = Math.max(0.03, Math.min(0.97, state.stickerDrag.origY + dy));
        } else if (state.stickerDrag.mode === 'resize') {
          const cx = st.x * canvas.width;
          const cy = st.y * canvas.height;
          const dist = Math.hypot(pt.x - cx, pt.y - cy);
          const ratio = dist / state.stickerDrag.origDist;
          st.scale = Math.max(0.35, Math.min(3.8, state.stickerDrag.origScale * ratio));
          state.stickerDrag.moved = true;
          syncStickerInspector();
        }

        state.stripVersion++;
        renderStrip(true);
        return;
      }

      // Update hover cursor cleanly
      const hover = hitTestStickers(pt.x, pt.y);
      if (hover) {
        canvas.style.cursor = hover.mode === 'resize' ? 'nwse-resize' : 'grab';
      } else {
        canvas.style.cursor = state.cameraReady ? 'pointer' : 'default';
      }
    });

    const endStickerDrag = (e) => {
      if (!state.stickerDrag || state.stickerDrag.pointerId !== e.pointerId) return;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      state.stickerDrag = null;
      canvas.style.cursor = 'grab';
    };

    canvas.addEventListener('pointerup', endStickerDrag);
    canvas.addEventListener('pointercancel', endStickerDrag);

    // Smooth mouse-wheel zoom on sticker
    canvas.addEventListener('wheel', (e) => {
      const pt = getCanvasPoint(e);
      const hit = hitTestStickers(pt.x, pt.y);
      const target = hit ? hit.sticker : getSelectedSticker();
      if (!target) return;

      e.preventDefault();
      state.selectedStickerId = target.id;
      const step = e.deltaY < 0 ? 0.1 : -0.1;
      setSelectedStickerScale(target.scale + step);
    }, { passive: false });
  }

  // -----------------------------
  // Event Listeners
  // -----------------------------
  function bindEvents() {
    el.btnCapture.addEventListener('click', () => captureSequence(null));
    el.btnRetryCam.addEventListener('click', startCamera);
    el.btnUpload.addEventListener('click', () => el.fileInput.click());
    el.btnFallbackUpload.addEventListener('click', () => el.fileInput.click());
    el.fileInput.addEventListener('change', (e) => handleFileUpload(e.target.files));

    el.btnSound.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      el.soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
      el.btnSound.classList.toggle('is-on', !state.soundEnabled);
      showToast(state.soundEnabled ? 'Suara aktif.' : 'Suara bisu.');
    });

    el.btnMirror.addEventListener('click', () => {
      state.mirrored = !state.mirrored;
      el.video.classList.toggle('mirrored', state.mirrored);
      el.btnMirror.classList.toggle('is-on', state.mirrored);
    });

    el.btnSwitchCam.addEventListener('click', () => {
      state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
      state.mirrored = state.facingMode === 'user';
      el.btnMirror.classList.toggle('is-on', state.mirrored);
      startCamera();
    });

    // Sticker Inspector Controls
    el.btnStickerZoomOut.addEventListener('click', () => {
      const st = getSelectedSticker();
      if (st) setSelectedStickerScale(st.scale - 0.15);
    });

    el.btnStickerZoomIn.addEventListener('click', () => {
      const st = getSelectedSticker();
      if (st) setSelectedStickerScale(st.scale + 0.15);
    });

    el.stickerZoomSlider.addEventListener('input', (e) => {
      setSelectedStickerScale(Number(e.target.value) / 100);
    });

    el.stickerRotateSlider.addEventListener('input', (e) => {
      const st = getSelectedSticker();
      if (!st) return;
      st.rotation = Number(e.target.value);
      state.stripVersion++;
      renderStrip(true);
    });

    el.btnDeleteSticker.addEventListener('click', () => {
      if (!state.selectedStickerId) return;
      state.stickers = state.stickers.filter((s) => s.id !== state.selectedStickerId);
      state.selectedStickerId = null;
      state.stripVersion++;
      syncStickerInspector();
      renderStrip(true);
      updateCountersAndButtons();
      showToast('Stiker dihapus.');
    });

    el.btnClearStickers.addEventListener('click', () => {
      state.stickers = [];
      state.selectedStickerId = null;
      state.stripVersion++;
      syncStickerInspector();
      renderStrip(true);
      updateCountersAndButtons();
      showToast('Semua stiker dihapus.');
    });

    el.captionInput.addEventListener('input', (e) => {
      state.caption = e.target.value;
      state.stripVersion++;
      renderStrip(true);
    });

    el.showDateCheckbox.addEventListener('change', (e) => {
      state.showDate = e.target.checked;
      state.stripVersion++;
      renderStrip(true);
    });

    el.btnDownload.addEventListener('click', handleDownload);
    el.btnQr.addEventListener('click', openQrModal);
    el.btnCloseQr.addEventListener('click', closeQrModal);
    el.qrModal.addEventListener('click', (e) => {
      if (e.target === el.qrModal) closeQrModal();
    });
    el.btnGenerateQr.addEventListener('click', generatePhotoQr);
    el.btnCustomQr.addEventListener('click', handleCustomQr);
    el.btnCopyQrLink.addEventListener('click', handleCopyQrLink);
    el.btnDownloadQr.addEventListener('click', handleDownloadQr);
    el.btnCopy.addEventListener('click', handleCopy);
    el.btnReset.addEventListener('click', handleReset);

    el.btnClearGallery.addEventListener('click', () => {
      state.gallery = [];
      renderGallery();
    });

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !el.qrModal.classList.contains('hidden')) {
        closeQrModal();
        return;
      }
      if (!el.qrModal.classList.contains('hidden')) return;

      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedStickerId !== null) {
        e.preventDefault();
        state.stickers = state.stickers.filter((s) => s.id !== state.selectedStickerId);
        state.selectedStickerId = null;
        state.stripVersion++;
        syncStickerInspector();
        renderStrip(true);
        updateCountersAndButtons();
        return;
      }

      if (e.code === 'Space' && tag !== 'BUTTON') {
        e.preventDefault();
        captureSequence(null);
      }
    });

    bindCanvasEvents();
    window.addEventListener('beforeunload', stopCamera);
  }

  // -----------------------------
  // Init
  // -----------------------------
  function init() {
    state.photos = new Array(getLayout().slots).fill(null);
    buildFilterTrack();
    buildLayoutTrack();
    buildFrameColorControls();
    buildStickerPalette();
    initLiquidControls();
    initTheme();
    syncStickerInspector();
    bindEvents();
    renderStrip(true);
    updateCountersAndButtons();
    startCamera();
  }

  init();
})();
