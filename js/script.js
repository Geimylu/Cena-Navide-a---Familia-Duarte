/* ==========================================================================
   CENA NAVIDEÑA FAMILIA DUARTE — INTERACCIONES, MÚSICA Y EFECTOS NAVIDEÑOS
   ========================================================================== */
(function () {
  'use strict';

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     OPCIONAL: Si algún día quieres usar tu propio archivo MP3 de fondo,
     colócalo en audio/navidad.mp3 y escribe abajo 'audio/navidad.mp3'.
     Mientras esté vacío (''), suena automáticamente un arreglo navideño
     dulce y suave de "Noche de Paz" en arpa + celesta (100% offline).
     ------------------------------------------------------------------------ */
  const CUSTOM_AUDIO_URL = '';

  /* ------------------------------------------------------------------------
     Toast de confirmación amigable
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     0A. Música navideña dulce y suave ("Noche de Paz" en arpa + celesta)
     ------------------------------------------------------------------------ */
  const musicToggle = document.getElementById('musicToggle');
  const heroMusicBtn = document.getElementById('heroMusicBtn');
  const heroMusicText = document.getElementById('heroMusicText');

  let isMusicPlaying = false;
  let audioCtx = null;
  let masterGain = null;
  let reverbNode = null;
  let schedulerTimer = null;
  let stepIndex = 0;
  let customAudio = null;

  /* Notas en Sol Mayor (tonalidad cálida y envolvente para "Noche de Paz") */
  const N = {
    G2: 98.00, A2: 110.00, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, Fs3: 185.00,
    G3: 196.00, A3: 220.00, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, Fs4: 369.99,
    G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, Fs5: 739.99,
    G5: 783.99, A5: 880.00, B5: 987.77, C6: 1046.50
  };

  /* 12 compases de 6/8 divididos en 12 subpasos por compás (144 pasos totales) */
  const BAR_ARP = [
    [N.G2, N.D3, N.G3, N.B3, N.D4, N.B3], /* 1: G */
    [N.G2, N.D3, N.G3, N.B3, N.D4, N.B3], /* 2: G */
    [N.D3, N.A3, N.D4, N.Fs4, N.A4, N.Fs4], /* 3: D7 */
    [N.G2, N.D3, N.G3, N.B3, N.D4, N.B3], /* 4: G */
    [N.C3, N.G3, N.C4, N.E4, N.G4, N.E4], /* 5: C */
    [N.G2, N.D3, N.G3, N.B3, N.D4, N.B3], /* 6: G */
    [N.C3, N.G3, N.C4, N.E4, N.G4, N.E4], /* 7: C */
    [N.G2, N.D3, N.G3, N.B3, N.D4, N.B3], /* 8: G */
    [N.D3, N.A3, N.C4, N.Fs4, N.A4, N.Fs4], /* 9: D7 */
    [N.G2, N.D3, N.G3, N.B3, N.D4, N.G4], /* 10: G */
    [N.G2, N.D3, N.B3, N.D3, N.A3, N.Fs4], /* 11: G -> D7 */
    [N.G2, N.D3, N.G3, N.B3, N.D4, N.G4]  /* 12: G */
  ];

  /* Melodía completa de "Noche de Paz" (paso: [nota, duración en pasos]) */
  const MELODY = {
    0:   [N.D5, 3],   3: [N.E5, 1],   4: [N.D5, 2],   6: [N.B4, 6],
    12:  [N.D5, 3],  15: [N.E5, 1],  16: [N.D5, 2],  18: [N.B4, 6],
    24:  [N.A5, 4],  28: [N.A5, 2],  30: [N.Fs5, 6],
    36:  [N.G5, 4],  40: [N.G5, 2],  42: [N.D5, 6],
    48:  [N.E5, 4],  52: [N.E5, 2],  54: [N.G5, 3],  57: [N.Fs5, 1],  58: [N.E5, 2],
    60:  [N.D5, 3],  63: [N.E5, 1],  64: [N.D5, 2],  66: [N.B4, 6],
    72:  [N.E5, 4],  76: [N.E5, 2],  78: [N.G5, 3],  81: [N.Fs5, 1],  82: [N.E5, 2],
    84:  [N.D5, 3],  87: [N.E5, 1],  88: [N.D5, 2],  90: [N.B4, 6],
    96:  [N.A5, 4], 100: [N.A5, 2], 102: [N.C6, 3], 105: [N.A5, 1], 106: [N.Fs5, 2],
    108: [N.G5, 6], 114: [N.B5, 6],
    120: [N.G5, 2], 122: [N.D5, 2], 124: [N.B4, 2], 126: [N.D5, 3], 129: [N.C5, 1], 130: [N.A4, 2],
    132: [N.G4, 12]
  };

  function createWarmReverb(ctx, seconds, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  function initWebAudio() {
    if (audioCtx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;

    /* Reverberación cálida de sala navideña */
    reverbNode = createWarmReverb(audioCtx, 2.4, 2.8);
    const reverbFilter = audioCtx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 1800;

    const wetGain = audioCtx.createGain();
    wetGain.gain.value = 0.42;

    reverbNode.connect(reverbFilter);
    reverbFilter.connect(wetGain);
    wetGain.connect(masterGain);

    masterGain.connect(audioCtx.destination);
  }

  /* Celesta / cajita musical aterciopelada para la melodía */
  function playCelesta(freq, durationSec, volume) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;

    const oscMain = audioCtx.createOscillator();
    const oscBell = audioCtx.createOscillator();
    const bellGain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, now);

    oscBell.type = 'sine';
    oscBell.frequency.setValueAtTime(freq * 2, now);
    bellGain.gain.setValueAtTime(0.12, now);
    bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + durationSec + 0.8);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.032);
    env.gain.exponentialRampToValueAtTime(0.0008, now + durationSec + 0.95);

    oscMain.connect(filter);
    oscBell.connect(bellGain);
    bellGain.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    if (reverbNode) env.connect(reverbNode);

    oscMain.start(now);
    oscBell.start(now);
    oscMain.stop(now + durationSec + 1.05);
    oscBell.stop(now + durationSec + 1.05);
  }

  /* Arpa acústica suave para el acompañamiento arpegiado */
  function playHarpPluck(freq, volume) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 1.2);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0006, now + 1.35);

    osc.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    if (reverbNode) env.connect(reverbNode);

    osc.start(now);
    osc.stop(now + 1.4);
  }

  function stepMusic() {
    if (!isMusicPlaying) return;
    const stepMs = 205; /* Ritmo de vals navideño lento y muy relajante */
    const stepSec = stepMs / 1000;

    const bar = Math.floor(stepIndex / 12);
    const inBar = stepIndex % 12;

    /* Arpegio suave de arpa en cada corchea del 6/8 */
    if (inBar % 2 === 0 && BAR_ARP[bar]) {
      const arpNote = BAR_ARP[bar][inBar / 2];
      const arpVol = inBar === 0 ? 0.075 : 0.052;
      playHarpPluck(arpNote, arpVol);
    }

    /* Melodía dulce en celesta */
    if (MELODY[stepIndex]) {
      const pair = MELODY[stepIndex];
      playCelesta(pair[0], pair[1] * stepSec, 0.145);
    }

    stepIndex = (stepIndex + 1) % 144;
  }

  function syncMusicUI() {
    if (musicToggle) {
      musicToggle.classList.toggle('is-playing', isMusicPlaying);
      musicToggle.setAttribute('aria-pressed', String(isMusicPlaying));
      musicToggle.setAttribute('aria-label', isMusicPlaying ? 'Pausar música navideña' : 'Activar música navideña suave');
    }
    if (heroMusicBtn) {
      heroMusicBtn.classList.toggle('is-playing', isMusicPlaying);
      heroMusicBtn.setAttribute('aria-pressed', String(isMusicPlaying));
    }
    if (heroMusicText) {
      heroMusicText.textContent = isMusicPlaying ? 'Pausar música navideña' : 'Música navideña suave';
    }
  }

  function startMusic() {
    if (CUSTOM_AUDIO_URL) {
      if (!customAudio) {
        customAudio = new Audio(CUSTOM_AUDIO_URL);
        customAudio.loop = true;
        customAudio.volume = 0.25;
      }
      customAudio.play().then(function () {
        isMusicPlaying = true;
        syncMusicUI();
        showToast('Música navideña de fondo activada');
      }).catch(function () {
        showToast('Toca de nuevo para activar el audio.');
      });
      return;
    }

    initWebAudio();
    if (!audioCtx) {
      showToast('Tu navegador no admite audio integrado.');
      return;
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    isMusicPlaying = true;
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.62, now + 0.6);

    stepMusic();
    clearInterval(schedulerTimer);
    schedulerTimer = setInterval(stepMusic, 205);

    syncMusicUI();
    showToast('Sonando villancico suave de fondo (Noche de Paz)');
  }

  function stopMusic() {
    isMusicPlaying = false;
    clearInterval(schedulerTimer);
    schedulerTimer = null;

    if (customAudio) {
      customAudio.pause();
    } else if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    }

    syncMusicUI();
    showToast('Música de fondo en pausa');
  }

  function toggleMusic() {
    if (isMusicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  }

  if (musicToggle) musicToggle.addEventListener('click', toggleMusic);
  if (heroMusicBtn) heroMusicBtn.addEventListener('click', toggleMusic);

  /* ------------------------------------------------------------------------
     0B. Nieve navideña pastel en Canvas (suave, ligera y pausable)
     ------------------------------------------------------------------------ */
  const snowCanvas = document.getElementById('snowCanvas');
  const snowToggle = document.getElementById('snowToggle');
  let snowEnabled = !prefersReduced;
  let snowRaf = null;

  if (snowCanvas && snowCanvas.getContext) {
    const ctx = snowCanvas.getContext('2d');
    let width = 0;
    let height = 0;
    let flakes = [];
    const colors = [
      'rgba(255, 253, 249, 0.85)',
      'rgba(216, 195, 158, 0.42)',
      'rgba(217, 167, 160, 0.3)',
      'rgba(123, 146, 131, 0.25)'
    ];

    function initFlakes() {
      const count = width < 560 ? 28 : 44;
      flakes = [];
      for (let i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.6 + Math.random() * 2.8,
          vy: 0.35 + Math.random() * 0.65,
          drift: Math.random() * Math.PI * 2,
          driftSpeed: 0.008 + Math.random() * 0.012,
          color: colors[i % colors.length]
        });
      }
    }

    function resizeSnow() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      snowCanvas.width = Math.floor(width * dpr);
      snowCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (flakes.length === 0) initFlakes();
    }

    function tickSnow() {
      if (!snowEnabled) return;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy;
        f.drift += f.driftSpeed;
        f.x += Math.sin(f.drift) * 0.4;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x > width + 8) f.x = -8;
        if (f.x < -8) f.x = width + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.color;
        ctx.fill();
      }
      snowRaf = window.requestAnimationFrame(tickSnow);
    }

    function syncSnowState() {
      snowCanvas.classList.toggle('is-paused', !snowEnabled);
      if (snowToggle) {
        snowToggle.classList.toggle('is-active', snowEnabled);
        snowToggle.setAttribute('aria-pressed', String(snowEnabled));
      }
      if (snowEnabled) {
        if (!snowRaf) snowRaf = window.requestAnimationFrame(tickSnow);
      } else if (snowRaf) {
        window.cancelAnimationFrame(snowRaf);
        snowRaf = null;
        ctx.clearRect(0, 0, width, height);
      }
    }

    resizeSnow();
    window.addEventListener('resize', resizeSnow, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && snowRaf) {
        window.cancelAnimationFrame(snowRaf);
        snowRaf = null;
      } else if (!document.hidden && snowEnabled && !snowRaf) {
        snowRaf = window.requestAnimationFrame(tickSnow);
      }
    });

    if (snowToggle) {
      snowToggle.addEventListener('click', function () {
        snowEnabled = !snowEnabled;
        syncSnowState();
        showToast(snowEnabled ? 'Nieve navideña activada' : 'Nieve navideña pausada');
      });
    }

    syncSnowState();
  }

  /* ------------------------------------------------------------------------
     Chispitas doradas al tocar stickers, esferas o copiar la lista
     ------------------------------------------------------------------------ */
  function spawnSparkles(x, y, count) {
    if (prefersReduced) return;
    const total = count || 7;
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('span');
      dot.className = 'sparkle-burst';
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.5;
      const dist = 24 + Math.random() * 28;
      dot.style.left = x + 'px';
      dot.style.top = y + 'px';
      dot.style.setProperty('--tx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--ty', Math.round(Math.sin(angle) * dist) + 'px');
      document.body.appendChild(dot);
      setTimeout(function () {
        dot.remove();
      }, 760);
    }
  }

  const interactiveStickers = Array.from(document.querySelectorAll('[data-sparkle]'));
  interactiveStickers.forEach(function (el) {
    el.addEventListener('click', function () {
      const rect = el.getBoundingClientRect();
      spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 7);
      el.classList.remove('is-bouncing');
      void el.offsetWidth;
      el.classList.add('is-bouncing');
      setTimeout(function () {
        el.classList.remove('is-bouncing');
      }, 920);
    });
  });

  /* ------------------------------------------------------------------------
     1. Transiciones limpias de aparición al desplazarse (Reveal progresivo)
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));

  if (!prefersReduced && 'IntersectionObserver' in window && revealEls.length > 0) {
    document.documentElement.classList.add('js-ready');
    const revealObserver = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  /* ------------------------------------------------------------------------
     2. Barra de progreso de lectura + sombra fluida en navegación
     ------------------------------------------------------------------------ */
  const topNav = document.getElementById('topNav');
  const progressBar = document.getElementById('scrollProgress');
  let scrollTicking = false;

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

    if (progressBar) {
      progressBar.style.width = progress.toFixed(1) + '%';
    }
    if (topNav) {
      topNav.classList.toggle('is-scrolled', scrollTop > 12);
    }
    scrollTicking = false;
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!scrollTicking) {
        window.requestAnimationFrame(updateScrollUI);
        scrollTicking = true;
      }
    },
    { passive: true }
  );
  updateScrollUI();

  /* ------------------------------------------------------------------------
     3. Acordeón táctil de juegos + botón "Abrir todos / Cerrar todos"
     ------------------------------------------------------------------------ */
  const gameItems = Array.from(document.querySelectorAll('#gamesAccordion .accordion-item'));
  const toggleAllBtn = document.getElementById('toggleAllGames');

  function setItemState(item, open) {
    const trigger = item.querySelector('.accordion-trigger');
    item.classList.toggle('is-open', open);
    if (trigger) {
      trigger.setAttribute('aria-expanded', String(open));
    }
  }

  function syncToggleAllButton() {
    if (!toggleAllBtn) return;
    const allOpen = gameItems.every(function (item) {
      return item.classList.contains('is-open');
    });
    toggleAllBtn.textContent = allOpen ? 'Cerrar todos' : 'Abrir todos';
    toggleAllBtn.setAttribute('aria-pressed', String(allOpen));
  }

  gameItems.forEach(function (item) {
    const trigger = item.querySelector('.accordion-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', function () {
      const isOpen = item.classList.contains('is-open');
      setItemState(item, !isOpen);
      syncToggleAllButton();
    });
  });

  if (toggleAllBtn) {
    toggleAllBtn.addEventListener('click', function () {
      const shouldOpen = !gameItems.every(function (item) {
        return item.classList.contains('is-open');
      });
      gameItems.forEach(function (item) {
        setItemState(item, shouldOpen);
      });
      syncToggleAllButton();
    });
  }

  /* ------------------------------------------------------------------------
     4. Visor ampliado de fotos (Lightbox táctil + teclado + swipe)
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById('photoLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const photoTriggers = Array.from(document.querySelectorAll('[data-lightbox-index]'));

  const photos = photoTriggers.map(function (btn) {
    const img = btn.querySelector('img');
    const figure = btn.closest('figure');
    const captionEl = figure ? figure.querySelector('figcaption') : null;
    return {
      src: img ? img.getAttribute('src') : '',
      alt: img ? img.getAttribute('alt') : '',
      caption: captionEl ? captionEl.textContent.trim() : ''
    };
  });

  let currentPhotoIndex = 0;
  let lastFocusedEl = null;

  function renderLightboxPhoto(index) {
    if (!photos.length || !lightboxImg || !lightboxCaption) return;
    currentPhotoIndex = (index + photos.length) % photos.length;
    const item = photos[currentPhotoIndex];
    lightboxImg.style.opacity = '0.2';
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lightboxCaption.textContent = item.caption;
    requestAnimationFrame(function () {
      lightboxImg.style.opacity = '1';
    });
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocusedEl = document.activeElement;
    renderLightboxPhoto(index);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  photoTriggers.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      openLightbox(idx);
    });
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', function () {
      renderLightboxPhoto(currentPhotoIndex - 1);
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener('click', function () {
      renderLightboxPhoto(currentPhotoIndex + 1);
    });
  }

  if (lightbox) {
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    let touchStartX = 0;
    lightbox.addEventListener(
      'touchstart',
      function (e) {
        if (e.touches && e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
        }
      },
      { passive: true }
    );
    lightbox.addEventListener(
      'touchend',
      function (e) {
        if (!e.changedTouches || !e.changedTouches.length) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(deltaX) > 45) {
          renderLightboxPhoto(deltaX < 0 ? currentPhotoIndex + 1 : currentPhotoIndex - 1);
        }
      },
      { passive: true }
    );
  }

  document.addEventListener('keydown', function (event) {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') renderLightboxPhoto(currentPhotoIndex - 1);
    if (event.key === 'ArrowRight') renderLightboxPhoto(currentPhotoIndex + 1);
  });

  /* ------------------------------------------------------------------------
     5. Botón "Copiar lista" (genera automáticamente el texto desde la lista)
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById('copySongsBtn');
  const copyBtnText = document.getElementById('copyBtnText');
  const copyIcon = document.getElementById('copyIcon');
  let copyResetTimer = null;

  function buildSongListText() {
    const lines = ['Cena Navideña Familia Duarte — Lista sugerida de canciones'];
    const lists = Array.from(document.querySelectorAll('.song-list[data-copy-group]'));
    lists.forEach(function (ul) {
      const groupName = ul.getAttribute('data-copy-group');
      lines.push('', groupName + ':');
      const items = Array.from(ul.querySelectorAll('li'));
      items.forEach(function (li) {
        const name = (li.querySelector('.song-name') || {}).textContent || '';
        const artist = (li.querySelector('.song-artist') || {}).textContent || '';
        if (artist && artist !== 'Villancico clásico') {
          lines.push('- ' + name.trim() + ' (' + artist.trim() + ')');
        } else {
          lines.push('- ' + name.trim());
        }
      });
    });
    return lines.join('\n');
  }

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function markCopied() {
    if (!copyBtn || !copyBtnText || !copyIcon) return;
    const rect = copyBtn.getBoundingClientRect();
    spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
    copyBtn.classList.add('is-copied');
    copyBtnText.textContent = '¡Lista copiada!';
    copyIcon.innerHTML = '<path d="M5 13l4 4L19 7" />';
    showToast('Lista copiada. Ya puedes pegarla en WhatsApp o tu app de música.');

    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(function () {
      copyBtn.classList.remove('is-copied');
      copyBtnText.textContent = 'Copiar lista';
      copyIcon.innerHTML = '<rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />';
    }, 2500);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      const text = buildSongListText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied).catch(function () {
          if (fallbackCopy(text)) {
            markCopied();
          } else {
            showToast('No se pudo copiar automáticamente.');
          }
        });
      } else if (fallbackCopy(text)) {
        markCopied();
      } else {
        showToast('No se pudo copiar automáticamente.');
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Aviso amable si aún no reemplazan TU_LINK_DE_PLAYLIST_AQUI
     ------------------------------------------------------------------------ */
  const playlistBtn = document.getElementById('playlistBtn');
  if (playlistBtn) {
    playlistBtn.addEventListener('click', function (event) {
      const href = (playlistBtn.getAttribute('href') || '').trim();
      if (!href || href === 'TU_LINK_DE_PLAYLIST_AQUI') {
        event.preventDefault();
        showToast('Aún falta pegar el enlace real de la playlist (reemplaza TU_LINK_DE_PLAYLIST_AQUI).');
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Resaltado automático de la sección actual en la barra superior
     ------------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll('.top-nav .nav-pill'));
  const observedSections = navLinks
    .map(function (link) {
      const id = (link.getAttribute('href') || '').replace('#', '');
      return document.getElementById(id);
    })
    .filter(Boolean);

  function setActiveNav(id) {
    navLinks.forEach(function (link) {
      const isMatch = link.getAttribute('href') === '#' + id;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
        link.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && observedSections.length > 0) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-25% 0px -60% 0px',
        threshold: 0.05
      }
    );

    observedSections.forEach(function (section) {
      observer.observe(section);
    });
  }
})();
