(function () {
  'use strict';

  const facadeEl = document.getElementById('house-facade');
  const housePlaqueEl = document.getElementById('house-plaque');
  const housePlaqueTextEl = document.getElementById('house-plaque-text');
  const openedCounterEl = document.getElementById('opened-counter');
  const openedProgressFillEl = document.getElementById('opened-progress-fill');

  const modalOverlayEl = document.getElementById('modal-overlay');
  const modalHeroEmojiEl = document.getElementById('modal-hero-emoji');
  const modalBoxBadgeEl = document.getElementById('modal-box-badge');
  const modalStatusTagEl = document.getElementById('modal-status-tag');
  const modalTitleEl = document.getElementById('modal-title');
  const modalDescriptionEl = document.getElementById('modal-description');
  const modalFunQuipEl = document.getElementById('modal-fun-quip');
  const modalCloseBtn = document.getElementById('modal-close');
  const modalConfirmBtn = document.getElementById('modal-confirm');

  let lastFocusedTrigger = null;

  function countGraphemes(text) {
    if (!text) return 0;
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      const segmenter = new Intl.Segmenter('it', { granularity: 'grapheme' });
      let count = 0;
      for (const segment of segmenter.segment(text)) {
        if (segment.segment) count += 1;
      }
      return count;
    }
    return Array.from(text.replace(/[\uFE0F\u200D]/g, '')).length;
  }

  function createBoxOpenIconElement(resolvedIcon) {
    if (!resolvedIcon) return null;
    const icon = document.createElement('span');
    icon.className = 'box-open-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = resolvedIcon;

    const len = countGraphemes(resolvedIcon);
    if (len >= 7) {
      icon.classList.add('box-open-icon--long-text');
    } else if (len >= 3) {
      icon.classList.add('box-open-icon--short-text');
    }

    return icon;
  }

  function playBoxOpenSound(isDoor25, isAlreadyOpened) {
    if (!AdventScene.isSoundEnabled()) return;
    if (isAlreadyOpened) {
      AdventScene.playTone(587.33, 0, 0.12, 'sine', 0.07);
      AdventScene.playTone(783.99, 0.07, 0.16, 'sine', 0.07);
      return;
    }

    if (isDoor25) {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.09, 0.18, 0.27, 0.42, 0.54];
      notes.forEach((f, idx) => AdventScene.playTone(f, times[idx], 0.28, 'triangle', 0.11));
      return;
    }

    AdventScene.playTone(659.25, 0, 0.14, 'triangle', 0.09);
    AdventScene.playTone(783.99, 0.08, 0.14, 'triangle', 0.09);
    AdventScene.playTone(1046.5, 0.16, 0.26, 'sine', 0.1);
  }

  function createWindowElement(boxNumber, openedContent) {
    const isOpen = Boolean(openedContent);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `box-window${isOpen ? ' is-open' : ''}`;
    btn.dataset.box = String(boxNumber);
    btn.setAttribute(
      'aria-label',
      `Finestra ${boxNumber}${isOpen ? ' (già aperta)' : ' (chiusa)'}`
    );

    const pane = document.createElement('div');
    pane.className = 'window-pane';

    if (isOpen && openedContent.iconMode !== 'hidden' && openedContent.resolvedIcon) {
      const iconEl = createBoxOpenIconElement(openedContent.resolvedIcon);
      if (iconEl) {
        pane.appendChild(iconEl);
      }
    }

    const num = document.createElement('span');
    num.className = 'box-number';
    num.textContent = String(boxNumber);
    pane.appendChild(num);

    if (boxNumber % 3 === 0) {
      const topGarland = document.createElement('div');
      topGarland.className = 'window-top-garland';
      topGarland.setAttribute('aria-hidden', 'true');
      btn.appendChild(topGarland);
    }

    const shutterLeft = document.createElement('div');
    shutterLeft.className = 'shutter shutter--left';
    shutterLeft.setAttribute('aria-hidden', 'true');

    const shutterRight = document.createElement('div');
    shutterRight.className = 'shutter shutter--right';
    shutterRight.setAttribute('aria-hidden', 'true');

    const sill = document.createElement('div');
    sill.className = 'window-sill';
    sill.setAttribute('aria-hidden', 'true');

    btn.appendChild(pane);
    btn.appendChild(shutterLeft);
    btn.appendChild(shutterRight);
    btn.appendChild(sill);

    return btn;
  }

  function createDoorElement(openedContent) {
    const doorNumber = 25;
    const isOpen = Boolean(openedContent);
    const slot = document.createElement('div');
    slot.className = 'door-slot';

    const lanternLeft = document.createElement('div');
    lanternLeft.className = 'door-lantern door-lantern--left';
    lanternLeft.setAttribute('aria-hidden', 'true');

    const lanternRight = document.createElement('div');
    lanternRight.className = 'door-lantern door-lantern--right';
    lanternRight.setAttribute('aria-hidden', 'true');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `box-door${isOpen ? ' is-open' : ''}`;
    btn.dataset.box = String(doorNumber);
    btn.setAttribute(
      'aria-label',
      `Portone centrale ${doorNumber}${isOpen ? ' (già aperto)' : ' (chiuso)'}`
    );

    const wreath = document.createElement('div');
    wreath.className = 'door-wreath';
    wreath.setAttribute('aria-hidden', 'true');

    const knob = document.createElement('div');
    knob.className = 'door-knob';
    knob.setAttribute('aria-hidden', 'true');

    btn.appendChild(wreath);
    btn.appendChild(knob);

    if (isOpen && openedContent.iconMode !== 'hidden' && openedContent.resolvedIcon) {
      const iconEl = createBoxOpenIconElement(openedContent.resolvedIcon);
      if (iconEl) {
        btn.appendChild(iconEl);
      }
    }

    const num = document.createElement('span');
    num.className = 'box-number';
    num.textContent = String(doorNumber);
    btn.appendChild(num);

    slot.appendChild(lanternLeft);
    slot.appendChild(btn);
    slot.appendChild(lanternRight);

    return slot;
  }

  function renderPlaque(data) {
    if (!housePlaqueEl || !housePlaqueTextEl) return;
    const raw = typeof data.plaqueText === 'string'
      ? data.plaqueText
      : AdventStorage.DEFAULT_PLAQUE_TEXT;
    const text = raw.trim();
    housePlaqueEl.hidden = text.length === 0;
    housePlaqueTextEl.textContent = text;
  }

  function renderHouse() {
    const data = AdventStorage.loadData();
    const opened = data.state.openedBoxes || {};
    const order = data.windowOrder;

    renderPlaque(data);
    facadeEl.innerHTML = '';

    for (let floorIdx = 0; floorIdx < 3; floorIdx++) {
      const floorEl = document.createElement('div');
      floorEl.className = 'floor floor--upper';
      const start = floorIdx * 6;
      for (let i = 0; i < 6; i++) {
        const boxNum = order[start + i];
        const openedContent = AdventStorage.resolveOpenedContent(data, boxNum);
        floorEl.appendChild(createWindowElement(boxNum, openedContent));
      }
      facadeEl.appendChild(floorEl);
    }

    const groundEl = document.createElement('div');
    groundEl.className = 'floor floor--ground';

    for (let i = 18; i < 21; i++) {
      const boxNum = order[i];
      groundEl.appendChild(createWindowElement(boxNum, AdventStorage.resolveOpenedContent(data, boxNum)));
    }

    groundEl.appendChild(createDoorElement(AdventStorage.resolveOpenedContent(data, 25)));

    for (let i = 21; i < 24; i++) {
      const boxNum = order[i];
      groundEl.appendChild(createWindowElement(boxNum, AdventStorage.resolveOpenedContent(data, boxNum)));
    }

    facadeEl.appendChild(groundEl);

    const totalOpened = Object.keys(opened).length;
    if (openedCounterEl) {
      openedCounterEl.textContent = `Aperte: ${totalOpened} / 25`;
    }
    if (openedProgressFillEl) {
      openedProgressFillEl.style.width = `${Math.min(100, (totalOpened / 25) * 100)}%`;
    }
  }

  function openModal(boxNumber, content) {
    const lists = AdventScene.getCustomLists();
    modalBoxBadgeEl.textContent = boxNumber === 25 ? 'Portone #25' : `Casella #${boxNumber}`;

    if (modalHeroEmojiEl) {
      modalHeroEmojiEl.className = 'modal-hero-emoji';
      if (content.iconMode === 'hidden' || !content.resolvedIcon) {
        modalHeroEmojiEl.hidden = true;
        modalHeroEmojiEl.textContent = '';
      } else {
        modalHeroEmojiEl.hidden = false;
        modalHeroEmojiEl.textContent = content.resolvedIcon;
        const len = countGraphemes(content.resolvedIcon);
        if (len >= 5) {
          modalHeroEmojiEl.classList.add('modal-hero-emoji--long-text');
        } else if (len >= 3) {
          modalHeroEmojiEl.classList.add('modal-hero-emoji--short-text');
        }
      }
    }

    if (content.alreadyOpened) {
      modalStatusTagEl.hidden = false;
      modalStatusTagEl.textContent = '♻️ Già estratta';
      modalStatusTagEl.classList.remove('is-new');
    } else if (boxNumber === 25) {
      modalStatusTagEl.hidden = false;
      modalStatusTagEl.textContent = '🌟 Gran Finale!';
      modalStatusTagEl.classList.add('is-new');
    } else {
      const tags = Array.isArray(lists.newOpenTags) ? lists.newOpenTags : [];
      if (tags.length > 0) {
        modalStatusTagEl.hidden = false;
        modalStatusTagEl.textContent = tags[Math.floor(Math.random() * tags.length)];
        modalStatusTagEl.classList.add('is-new');
      } else {
        modalStatusTagEl.hidden = true;
      }
    }

    if (modalFunQuipEl) {
      const quips = Array.isArray(lists.funQuips) ? lists.funQuips : [];
      modalFunQuipEl.textContent = quips.length > 0
        ? quips[Math.floor(Math.random() * quips.length)]
        : '';
    }

    modalTitleEl.textContent = content.title || `Casella #${boxNumber}`;
    modalDescriptionEl.textContent = content.description || '';
    modalOverlayEl.hidden = false;
    modalCloseBtn.focus();
  }

  function closeModal() {
    modalOverlayEl.hidden = true;
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  facadeEl.addEventListener('click', (event) => {
    const target = event.target.closest('[data-box]');
    if (!target) return;

    const boxNumber = Number(target.dataset.box);
    if (!Number.isInteger(boxNumber)) return;

    const { data, content } = AdventStorage.openBox(boxNumber);
    renderHouse();
    lastFocusedTrigger = facadeEl.querySelector(`[data-box="${boxNumber}"]`);

    const isDoor25 = boxNumber === 25;
    const totalOpened = Object.keys(data.state.openedBoxes || {}).length;
    playBoxOpenSound(isDoor25, content.alreadyOpened);

    if (!content.alreadyOpened) {
      AdventScene.spawnConfetti(
        lastFocusedTrigger || target,
        isDoor25 || totalOpened === 25 ? 54 : 26,
        isDoor25 || totalOpened === 25
      );
    }

    openModal(boxNumber, content);
  });

  setInterval(() => {
    const closedWindows = facadeEl.querySelectorAll('.box-window:not(.is-open)');
    if (closedWindows.length === 0 || !modalOverlayEl.hidden) return;
    const randomWin = closedWindows[Math.floor(Math.random() * closedWindows.length)];
    AdventScene.triggerBounceClass(randomWin, 'is-knocking', 650);
  }, 4200);

  modalCloseBtn.addEventListener('click', closeModal);
  modalConfirmBtn.addEventListener('click', closeModal);

  modalOverlayEl.addEventListener('click', (event) => {
    if (event.target === modalOverlayEl) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modalOverlayEl.hidden) {
      closeModal();
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === AdventStorage.STORAGE_KEY) {
      renderHouse();
    }
  });

  AdventScene.initCommonStage();
  renderHouse();
})();
