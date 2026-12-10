(function () {
  'use strict';

  const hudCounterEl = document.getElementById('standup-hud-counter');
  const contentEl = document.getElementById('standup-content');
  const emptyEl = document.getElementById('standup-empty');
  const speakerBoxEl = document.querySelector('.standup-speaker-box');
  const nameEl = document.getElementById('standup-name');
  const subtitleEl = document.getElementById('standup-subtitle');
  const prevBtn = document.getElementById('btn-prev-standup');
  const nextBtn = document.getElementById('btn-next-standup');

  let currentPage = 1;

  function getStanduppers() {
    const data = AdventStorage.loadData();
    return Array.isArray(data.standuppers) ? data.standuppers : [];
  }

  function parsePageFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('page');
    if (!raw) return 1;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
  }

  function clampPage(page, total) {
    if (total <= 0) return 1;
    return Math.min(Math.max(1, page), total);
  }

  function writePageToUrl(page, mode = 'push') {
    const url = new URL(window.location.href);
    const targetValue = String(page);
    if (url.searchParams.get('page') === targetValue) return;
    url.searchParams.set('page', targetValue);
    if (mode === 'replace') {
      window.history.replaceState({ page }, '', url);
    } else {
      window.history.pushState({ page }, '', url);
    }
  }

  function applyNameSizeClass(nameText) {
    nameEl.className = 'standup-name';
    const len = nameText.length;
    if (len > 38) {
      nameEl.classList.add('is-xlong');
    } else if (len > 26) {
      nameEl.classList.add('is-long');
    } else if (len > 16) {
      nameEl.classList.add('is-medium');
    }
  }

  function renderSlide({ animate = false, syncUrlMode = null } = {}) {
    const list = getStanduppers();
    const total = list.length;
    currentPage = clampPage(currentPage, total);

    if (syncUrlMode) {
      writePageToUrl(currentPage, syncUrlMode);
    }

    if (total === 0) {
      contentEl.hidden = true;
      emptyEl.hidden = false;
      if (hudCounterEl) hudCounterEl.textContent = 'Nessun comico';
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      document.title = 'Standupper | Calendario Avventato by Gin Comici';
      return;
    }

    contentEl.hidden = false;
    emptyEl.hidden = true;

    const current = list[currentPage - 1];
    const displayName = (current.name || '').trim() || 'Comico';
    const displaySubtitle = (current.subtitle || '').trim();

    nameEl.textContent = displayName;
    applyNameSizeClass(displayName);

    if (displaySubtitle) {
      subtitleEl.textContent = displaySubtitle;
      subtitleEl.hidden = false;
    } else {
      subtitleEl.textContent = '';
      subtitleEl.hidden = true;
    }

    // if (hudCounterEl) hudCounterEl.textContent = 'Sul palco';

    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= total;

    document.title = `${displayName} | Standupper`;

    if (animate && speakerBoxEl) {
      AdventScene.triggerBounceClass(speakerBoxEl, 'is-entering', 380);
    }
  }

  function goToPage(targetPage) {
    const list = getStanduppers();
    const total = list.length;
    if (total === 0) return;

    const clamped = clampPage(targetPage, total);
    if (clamped === currentPage) return;

    const direction = clamped > currentPage ? 1 : -1;
    currentPage = clamped;
    renderSlide({ animate: true, syncUrlMode: 'push' });
    AdventScene.playSlideSound(direction);
  }

  prevBtn.addEventListener('click', () => {
    goToPage(currentPage - 1);
  });

  nextBtn.addEventListener('click', () => {
    goToPage(currentPage + 1);
  });

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const target = event.target;
    const isFormField = target instanceof HTMLElement && Boolean(target.closest('input, textarea, select'));
    if (isFormField) return;

    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault();
      goToPage(currentPage + 1);
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      goToPage(currentPage - 1);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      goToPage(1);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      goToPage(getStanduppers().length);
      return;
    }

    if (event.key === ' ' || event.code === 'Space') {
      const isInteractive = target instanceof HTMLElement && Boolean(target.closest('button, a'));
      if (!isInteractive) {
        event.preventDefault();
        goToPage(currentPage + 1);
      }
    }
  });

  window.addEventListener('popstate', () => {
    currentPage = parsePageFromUrl();
    renderSlide({ animate: true, syncUrlMode: null });
  });

  window.addEventListener('storage', (event) => {
    if (event.key === AdventStorage.STORAGE_KEY) {
      renderSlide({ animate: false, syncUrlMode: 'replace' });
    }
  });

  AdventScene.initCommonStage();
  currentPage = parsePageFromUrl();
  renderSlide({ animate: false, syncUrlMode: 'replace' });
})();
