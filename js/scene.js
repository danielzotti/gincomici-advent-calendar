(function (global) {
  'use strict';

  const bubbleTimers = new WeakMap();
  const easterCounters = {
    snowman: 0,
    reindeer: 0,
    santa: 0
  };

  let soundEnabled = true;
  let partyMode = false;
  let audioCtx = null;

  function getCustomLists() {
    const data = AdventStorage.loadData();
    return data.customLists || AdventStorage.getDefaultLists();
  }

  function isSoundEnabled() {
    return soundEnabled;
  }

  function getAudioContext() {
    if (!soundEnabled) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, startOffset, duration, type = 'triangle', volume = 0.09) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playBoingSound() {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.28);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.32);
  }

  function playPartySound() {
    if (!soundEnabled) return;
    [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, i) => {
      playTone(freq, i * 0.055, 0.2, 'triangle', 0.08);
    });
  }

  function playSlideSound(direction = 1) {
    if (!soundEnabled) return;
    if (direction >= 0) {
      playTone(659.25, 0, 0.11, 'triangle', 0.07);
      playTone(987.77, 0.06, 0.18, 'sine', 0.08);
    } else {
      playTone(783.99, 0, 0.11, 'triangle', 0.07);
      playTone(523.25, 0.06, 0.16, 'sine', 0.07);
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    const hadController = Boolean(navigator.serviceWorker.controller);
    let isRefreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || isRefreshing) return;
      isRefreshing = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((registration) => {
          registration.update().catch(() => {});

          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              registration.update().catch(() => {});
            }
          });
        })
        .catch((err) => {
          console.warn('Service Worker non registrato:', err);
        });
    });
  }

  function initSnowfall(snowfallEl) {
    const targetEl = snowfallEl || document.getElementById('snowfall');
    if (!targetEl) return;
    targetEl.innerHTML = '';

    const flakeCount = 44;
    for (let i = 0; i < flakeCount; i++) {
      const flake = document.createElement('span');
      flake.className = 'snowflake';
      const size = (0.22 + Math.random() * 0.42).toFixed(2);
      const left = (Math.random() * 100).toFixed(2);
      const duration = (6.5 + Math.random() * 7.5).toFixed(2);
      const delay = (-Math.random() * 12).toFixed(2);
      const drift = ((Math.random() - 0.5) * 6).toFixed(2);
      const opacity = (0.45 + Math.random() * 0.5).toFixed(2);

      flake.style.width = `${size}cqw`;
      flake.style.height = `${size}cqw`;
      flake.style.left = `${left}%`;
      flake.style.opacity = opacity;
      flake.style.animationDuration = `${duration}s`;
      flake.style.animationDelay = `${delay}s`;
      flake.style.setProperty('--drift', `${drift}cqw`);

      targetEl.appendChild(flake);
    }
  }

  function spawnConfetti(originEl, count = 24, isGrandFinale = false) {
    const confettiLayerEl = document.getElementById('confetti-layer');
    const stageEl = document.getElementById('stage');
    if (!confettiLayerEl || !stageEl) return;

    const stageRect = stageEl.getBoundingClientRect();
    let originX = 50;
    let originY = 50;

    if (originEl) {
      const rect = originEl.getBoundingClientRect();
      originX = ((rect.left + rect.width / 2 - stageRect.left) / stageRect.width) * 100;
      originY = ((rect.top + rect.height / 2 - stageRect.top) / stageRect.height) * 100;
    }

    const emojis = ['✨', '🎄', '🎁', '⭐', '❄️', '🍸', '🔔', '🎉'];
    const colors = ['#ffd166', '#e63946', '#06d6a0', '#38bdf8', '#f472b6', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      const useEmoji = i % 2 === 0;
      piece.className = useEmoji ? 'confetti-piece' : 'confetti-piece confetti-dot';

      if (useEmoji) {
        piece.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      } else {
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      }

      const startX = isGrandFinale ? 15 + Math.random() * 70 : originX;
      const startY = isGrandFinale ? 20 + Math.random() * 45 : originY;
      const angle = Math.random() * Math.PI * 2;
      const dist = isGrandFinale ? 8 + Math.random() * 18 : 5 + Math.random() * 12;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 3;
      const rot = Math.round((Math.random() - 0.5) * 720);

      piece.style.left = `${startX}%`;
      piece.style.top = `${startY}%`;
      piece.style.setProperty('--tx', `${tx.toFixed(2)}cqw`);
      piece.style.setProperty('--ty', `${ty.toFixed(2)}cqw`);
      piece.style.setProperty('--rot', `${rot}deg`);
      piece.style.animationDelay = `${(Math.random() * 0.14).toFixed(2)}s`;

      confettiLayerEl.appendChild(piece);
      piece.addEventListener('animationend', () => piece.remove(), { once: true });
    }
  }

  function showSpeechBubble(bubbleEl, text) {
    if (!bubbleEl) return;
    bubbleEl.textContent = text;
    bubbleEl.hidden = false;
    clearTimeout(bubbleTimers.get(bubbleEl));
    const timer = setTimeout(() => {
      bubbleEl.hidden = true;
    }, 3200);
    bubbleTimers.set(bubbleEl, timer);
  }

  function triggerBounceClass(el, cls, durationMs = 600) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), durationMs);
  }

  function initCommonStage() {
    const stageEl = document.getElementById('stage');
    const fullscreenBtn = document.getElementById('btn-fullscreen');
    const soundBtn = document.getElementById('btn-sound');
    const partyBtn = document.getElementById('btn-party');

    const snowmanBtn = document.getElementById('easter-snowman');
    const snowmanBubbleEl = document.getElementById('bubble-snowman');
    const reindeerBtn = document.getElementById('easter-reindeer');
    const reindeerBubbleEl = document.getElementById('bubble-reindeer');
    const santaBtn = document.getElementById('easter-santa');
    const santaBubbleEl = document.getElementById('bubble-santa');
    const moonBtn = document.getElementById('easter-moon');

    if (snowmanBtn) {
      snowmanBtn.addEventListener('click', () => {
        const lines = getCustomLists().snowmanLines || [];
        triggerBounceClass(snowmanBtn, 'is-active', 580);
        if (lines.length > 0) {
          const line = lines[easterCounters.snowman % lines.length];
          easterCounters.snowman += 1;
          showSpeechBubble(snowmanBubbleEl, line);
        }
        spawnConfetti(snowmanBtn, 12, false);
        playBoingSound();
      });
    }

    if (reindeerBtn) {
      reindeerBtn.addEventListener('click', () => {
        const lines = getCustomLists().reindeerLines || [];
        triggerBounceClass(reindeerBtn, 'is-active', 540);
        if (lines.length > 0) {
          const line = lines[easterCounters.reindeer % lines.length];
          easterCounters.reindeer += 1;
          showSpeechBubble(reindeerBubbleEl, line);
        }
        spawnConfetti(reindeerBtn, 12, false);
        playBoingSound();
      });
    }

    if (santaBtn) {
      santaBtn.addEventListener('click', () => {
        const lines = getCustomLists().santaLines || [];
        triggerBounceClass(santaBtn, 'is-kicking', 1100);
        if (lines.length > 0) {
          const line = lines[easterCounters.santa % lines.length];
          easterCounters.santa += 1;
          showSpeechBubble(santaBubbleEl, line);
        }
        spawnConfetti(santaBtn, 14, false);
        playBoingSound();
      });
    }

    if (moonBtn) {
      moonBtn.addEventListener('click', () => {
        triggerBounceClass(moonBtn, 'is-booped', 580);
        spawnConfetti(moonBtn, 18, false);
        playBoingSound();
      });
    }

    if (partyBtn && stageEl) {
      partyBtn.addEventListener('click', () => {
        partyMode = !partyMode;
        stageEl.classList.toggle('is-party', partyMode);
        partyBtn.setAttribute('aria-pressed', String(partyMode));
        if (partyMode) {
          spawnConfetti(partyBtn, 46, true);
          playPartySound();
        }
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundBtn.setAttribute('aria-pressed', String(soundEnabled));
        soundBtn.innerHTML = soundEnabled
          ? '<span aria-hidden="true">🔊</span>'
          : '<span aria-hidden="true">🔇</span>';
        if (soundEnabled) {
          playTone(783.99, 0, 0.14, 'triangle', 0.08);
        }
      });
    }

    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      });

      document.addEventListener('fullscreenchange', () => {
        fullscreenBtn.innerHTML = document.fullscreenElement
          ? '<span aria-hidden="true">✕</span>'
          : '<span aria-hidden="true">⛶</span>';
      });
    }

    initSnowfall();
    registerServiceWorker();
  }

  global.AdventScene = {
    getCustomLists,
    isSoundEnabled,
    playTone,
    playBoingSound,
    playPartySound,
    playSlideSound,
    initSnowfall,
    spawnConfetti,
    triggerBounceClass,
    registerServiceWorker,
    initCommonStage
  };
})(window);
