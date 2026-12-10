(function () {
  'use strict';

  const modeInputs = document.querySelectorAll('input[name="gameMode"]');
  const openedStatusEl = document.getElementById('opened-status');
  const resetGameBtn = document.getElementById('btn-reset-game');
  const plaqueTextInput = document.getElementById('input-plaque-text');
  const restorePlaqueBtn = document.getElementById('btn-restore-plaque');
  const shuffleWindowsBtn = document.getElementById('btn-shuffle-windows');
  const sortWindowsBtn = document.getElementById('btn-sort-windows');
  const windowOrderPreviewEl = document.getElementById('window-order-preview');
  const exportStateChk = document.getElementById('chk-export-state');
  const exportJsonBtn = document.getElementById('btn-export-json');
  const importJsonBtn = document.getElementById('btn-import-json');
  const importJsonFileInput = document.getElementById('file-import-json');
  const restoreDefaultsBtn = document.getElementById('btn-restore-defaults');
  const addItemBtn = document.getElementById('btn-add-item');
  const itemsListEl = document.getElementById('items-list');
  const itemsCountEl = document.getElementById('items-count');
  const itemsHintEl = document.getElementById('items-hint');
  const toastEl = document.getElementById('toast');

  const toggleListsBtn = document.getElementById('btn-toggle-lists');
  const restoreAllListsBtn = document.getElementById('btn-restore-all-lists');
  const listsEditorBodyEl = document.getElementById('lists-editor-body');
  const listTabBtns = document.querySelectorAll('[data-list-tab]');
  const listCountEls = document.querySelectorAll('[data-list-count]');
  const listEditorHintEl = document.getElementById('list-editor-hint');
  const listEditorTextareaEl = document.getElementById('list-editor-textarea');
  const restoreCurrentListBtn = document.getElementById('btn-restore-current-list');

  const standuppersListEl = document.getElementById('standuppers-list');
  const standuppersCountEl = document.getElementById('standuppers-count');
  const standuppersEmptyHintEl = document.getElementById('standuppers-empty-hint');
  const addStandupperBtn = document.getElementById('btn-add-standupper');
  const restoreStanduppersBtn = document.getElementById('btn-restore-standuppers');

  const LIST_META = {
    openIcons: {
      label: 'OPEN_ICONS',
      hint: 'Icone o brevi simboli usati in modalità "Random" (separati da spazio, virgola o a capo).',
      separator: 'space'
    },
    newOpenTags: {
      label: 'NEW_OPEN_TAGS',
      hint: 'Tag mostrati nel modale quando una finestra (1–24) viene aperta per la prima volta (uno per riga).',
      separator: 'line'
    },
    funQuips: {
      label: 'FUN_QUIPS',
      hint: 'Frasi ironiche mostrate in basso nel modale (una per riga).',
      separator: 'line'
    },
    snowmanLines: {
      label: 'SNOWMAN_LINES',
      hint: 'Fumetti del pupazzo di neve interattivo nel giardino sinistro (uno per riga).',
      separator: 'line'
    },
    reindeerLines: {
      label: 'REINDEER_LINES',
      hint: 'Fumetti della renna Rudolph interattiva nel giardino destro (uno per riga).',
      separator: 'line'
    },
    santaLines: {
      label: 'SANTA_LINES',
      hint: 'Fumetti di Babbo Natale incastrato nel camino (uno per riga).',
      separator: 'line'
    }
  };

  let currentData = AdventStorage.loadData();
  let activeListKey = 'openIcons';
  let draggedIndex = null;
  let draggedStandupperIndex = null;
  let toastTimer = null;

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
        .catch(() => {});
    });
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  function persist() {
    currentData = AdventStorage.saveData(currentData);
    renderMeta();
  }

  function getBadgeInfo(index, mode) {
    const pos = index + 1;
    if (mode === 'fixed') {
      if (pos === 25) {
        return { label: 'Portone #25', cls: 'position-badge is-door' };
      }
      if (pos > 25) {
        return { label: `Extra #${pos}`, cls: 'position-badge is-extra' };
      }
      return { label: `Casella #${pos}`, cls: 'position-badge' };
    }

    if (pos === 25) {
      return { label: '25° estratto', cls: 'position-badge is-door' };
    }
    if (pos > 25) {
      return { label: `Extra #${pos}`, cls: 'position-badge is-extra' };
    }
    return { label: `${pos}° estratto`, cls: 'position-badge' };
  }

  function renderMeta() {
    // Radio mode
    modeInputs.forEach((input) => {
      input.checked = input.value === currentData.mode;
    });

    // Opened count
    const openedCount = Object.keys(currentData.state.openedBoxes || {}).length;
    openedStatusEl.textContent = `${openedCount} / 25`;

    // Plaque text
    const plaqueText = typeof currentData.plaqueText === 'string'
      ? currentData.plaqueText
      : AdventStorage.DEFAULT_PLAQUE_TEXT;
    if (plaqueTextInput && document.activeElement !== plaqueTextInput) {
      plaqueTextInput.value = plaqueText;
    }
    if (restorePlaqueBtn) {
      restorePlaqueBtn.disabled = plaqueText === AdventStorage.DEFAULT_PLAQUE_TEXT;
    }

    // Window order preview per floor
    const o = currentData.windowOrder;
    const f4 = o.slice(0, 6).join(', ');
    const f3 = o.slice(6, 12).join(', ');
    const f2 = o.slice(12, 18).join(', ');
    const f1 = `${o.slice(18, 21).join(', ')}, |25|, ${o.slice(21, 24).join(', ')}`;
    windowOrderPreviewEl.innerHTML = `Piano 4: ${f4}<br/>Piano 3: ${f3} <br/>Piano 2: ${f2} <br/>Terra: ${f1}`;

    // Items header hint
    itemsCountEl.textContent = String(currentData.items.length);
    if (standuppersCountEl) {
      const standuppers = Array.isArray(currentData.standuppers) ? currentData.standuppers : [];
      standuppersCountEl.textContent = String(standuppers.length);
    }
    itemsHintEl.textContent =
      currentData.mode === 'fixed'
        ? 'Modalità Casella fissa attiva: trascina gli elementi per associarli direttamente alle caselle #1–#24 e al Portone #25.'
        : 'Modalità Sequenziale attiva: trascina gli elementi per definire l’ordine di estrazione al click sulle caselle.';
  }

  function refreshBadgesOnly() {
    const rows = itemsListEl.querySelectorAll('.item-row');
    rows.forEach((row, idx) => {
      const badgeEl = row.querySelector('.position-badge');
      const info = getBadgeInfo(idx, currentData.mode);
      badgeEl.className = info.cls;
      badgeEl.textContent = info.label;
    });
  }

  function updateListCountBadges() {
    const lists = currentData.customLists || AdventStorage.getDefaultLists();
    listCountEls.forEach((badge) => {
      const key = badge.dataset.listCount;
      const arr = Array.isArray(lists[key]) ? lists[key] : [];
      badge.textContent = String(arr.length);
    });
  }

  function formatListForTextarea(key, arr) {
    const meta = LIST_META[key];
    if (!Array.isArray(arr)) return '';
    return meta && meta.separator === 'space' ? arr.join(' ') : arr.join('\n');
  }

  function parseTextareaToList(key, rawText) {
    const meta = LIST_META[key];
    if (meta && meta.separator === 'space') {
      return rawText
        .split(/[\n,\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return rawText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function renderListsEditor() {
    const lists = currentData.customLists || AdventStorage.getDefaultLists();
    const meta = LIST_META[activeListKey];

    listTabBtns.forEach((btn) => {
      const isActive = btn.dataset.listTab === activeListKey;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    if (listEditorHintEl && meta) {
      listEditorHintEl.textContent = meta.hint;
    }

    if (listEditorTextareaEl) {
      listEditorTextareaEl.value = formatListForTextarea(activeListKey, lists[activeListKey] || []);
    }

    updateListCountBadges();
  }

  function renderItems() {
    itemsListEl.innerHTML = '';

    currentData.items.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'item-row';
      li.dataset.index = String(index);
      li.draggable = false;

      // Maniglia drag & drop (abilita draggable solo quando si afferra la maniglia, lasciando libera la selezione testo negli input)
      const handle = document.createElement('div');
      handle.className = 'drag-handle';
      handle.title = 'Trascina per riordinare';
      handle.setAttribute('aria-label', 'Trascina per riordinare');
      handle.textContent = '☰';

      handle.addEventListener('pointerdown', () => {
        li.draggable = true;
      });
      handle.addEventListener('pointerup', () => {
        li.draggable = false;
      });

      const badge = document.createElement('span');
      const badgeInfo = getBadgeInfo(index, currentData.mode);
      badge.className = badgeInfo.cls;
      badge.textContent = badgeInfo.label;

      const fields = document.createElement('div');
      fields.className = 'item-fields';

      const titleInput = document.createElement('input');
      titleInput.type = 'text';
      titleInput.className = 'field-input field-title';
      titleInput.placeholder = 'Titolo della sorpresa...';
      titleInput.value = item.title;
      titleInput.setAttribute('aria-label', `Titolo elemento ${index + 1}`);
      titleInput.addEventListener('input', (e) => {
        currentData.items[index].title = e.target.value;
        persist();
      });

      const iconRow = document.createElement('div');
      iconRow.className = 'item-icon-row';

      const iconLabel = document.createElement('span');
      iconLabel.className = 'item-icon-label';
      iconLabel.textContent = 'Icona/Testo casella:';

      const iconSelect = document.createElement('select');
      iconSelect.className = 'field-select';
      iconSelect.setAttribute('aria-label', `Modalità icona elemento ${index + 1}`);

      const iconOptions = [
        { value: 'random', text: '🎲 Random (da OPEN_ICONS)' },
        { value: 'custom', text: '✏️ Emoji o Testo breve' },
        { value: 'hidden', text: '🚫 Nascondi' }
      ];
      iconOptions.forEach((opt) => {
        const optionEl = document.createElement('option');
        optionEl.value = opt.value;
        optionEl.textContent = opt.text;
        iconSelect.appendChild(optionEl);
      });
      iconSelect.value = item.iconMode || 'random';

      const customIconInput = document.createElement('input');
      customIconInput.type = 'text';
      customIconInput.className = 'field-input field-icon-custom';
      customIconInput.maxLength = 24;
      customIconInput.placeholder = 'Es. 🎁 oppure GIN 2x1';
      customIconInput.value = item.customIcon || '';
      customIconInput.hidden = iconSelect.value !== 'custom';
      customIconInput.setAttribute('aria-label', `Emoji o testo breve elemento ${index + 1}`);
      customIconInput.addEventListener('input', (e) => {
        currentData.items[index].customIcon = e.target.value;
        persist();
      });

      iconSelect.addEventListener('change', (e) => {
        const mode = e.target.value;
        currentData.items[index].iconMode = mode;
        customIconInput.hidden = mode !== 'custom';
        persist();
        if (mode === 'custom') {
          customIconInput.focus();
        }
      });

      iconRow.appendChild(iconLabel);
      iconRow.appendChild(iconSelect);
      iconRow.appendChild(customIconInput);

      const descInput = document.createElement('textarea');
      descInput.className = 'field-textarea';
      descInput.placeholder = 'Descrizione o consegna da mostrare nel modale...';
      descInput.value = item.description;
      descInput.setAttribute('aria-label', `Descrizione elemento ${index + 1}`);
      descInput.addEventListener('input', (e) => {
        currentData.items[index].description = e.target.value;
        persist();
      });

      fields.appendChild(titleInput);
      fields.appendChild(iconRow);
      fields.appendChild(descInput);

      const controls = document.createElement('div');
      controls.className = 'item-controls';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'btn-icon';
      upBtn.title = 'Sposta su';
      upBtn.setAttribute('aria-label', 'Sposta su');
      upBtn.textContent = '↑';
      upBtn.disabled = index === 0;
      upBtn.addEventListener('click', () => moveItem(index, index - 1));

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'btn-icon';
      downBtn.title = 'Sposta giù';
      downBtn.setAttribute('aria-label', 'Sposta giù');
      downBtn.textContent = '↓';
      downBtn.disabled = index === currentData.items.length - 1;
      downBtn.addEventListener('click', () => moveItem(index, index + 1));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-icon btn-icon--danger';
      delBtn.title = 'Elimina elemento';
      delBtn.setAttribute('aria-label', 'Elimina elemento');
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => deleteItem(index));

      controls.appendChild(upBtn);
      controls.appendChild(downBtn);
      controls.appendChild(delBtn);

      // Eventi HTML5 Drag & Drop
      li.addEventListener('dragstart', (e) => {
        draggedIndex = index;
        li.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(index));
      });

      li.addEventListener('dragend', () => {
        li.draggable = false;
        li.classList.remove('is-dragging');
        itemsListEl.querySelectorAll('.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
        draggedIndex = null;
      });

      li.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === index) return;
        e.dataTransfer.dropEffect = 'move';
        li.classList.add('is-drag-over');
      });

      li.addEventListener('dragleave', () => {
        li.classList.remove('is-drag-over');
      });

      li.addEventListener('drop', (e) => {
        e.preventDefault();
        li.classList.remove('is-drag-over');
        if (draggedIndex === null || draggedIndex === index) return;
        moveItem(draggedIndex, index);
      });

      li.appendChild(handle);
      li.appendChild(badge);
      li.appendChild(fields);
      li.appendChild(controls);

      itemsListEl.appendChild(li);
    });
  }

  function moveItem(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= currentData.items.length || fromIndex === toIndex) return;
    const [moved] = currentData.items.splice(fromIndex, 1);
    currentData.items.splice(toIndex, 0, moved);
    persist();
    renderItems();
  }

  function deleteItem(index) {
    if (currentData.items.length <= 1) {
      showToast('Deve rimanere almeno un elemento nella lista.');
      return;
    }
    currentData.items.splice(index, 1);
    persist();
    renderItems();
    showToast('Elemento rimosso.');
  }

  // Listener Editor Liste Globali
  if (toggleListsBtn && listsEditorBodyEl) {
    toggleListsBtn.addEventListener('click', () => {
      const isExpanded = !listsEditorBodyEl.hidden;
      listsEditorBodyEl.hidden = isExpanded;
      if (restoreAllListsBtn) {
        restoreAllListsBtn.hidden = isExpanded;
      }
      toggleListsBtn.setAttribute('aria-expanded', String(!isExpanded));
      toggleListsBtn.textContent = isExpanded ? 'Personalizza liste (6) ▾' : 'Nascondi liste ▴';
    });
  }

  listTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextKey = btn.dataset.listTab;
      if (!nextKey || !LIST_META[nextKey]) return;
      activeListKey = nextKey;
      renderListsEditor();
    });
  });

  if (listEditorTextareaEl) {
    listEditorTextareaEl.addEventListener('input', (e) => {
      if (!currentData.customLists) {
        currentData.customLists = AdventStorage.getDefaultLists();
      }
      currentData.customLists[activeListKey] = parseTextareaToList(activeListKey, e.target.value);
      persist();
      updateListCountBadges();
    });
  }

  if (restoreCurrentListBtn) {
    restoreCurrentListBtn.addEventListener('click', () => {
      const defaults = AdventStorage.getDefaultLists();
      if (!currentData.customLists) {
        currentData.customLists = AdventStorage.getDefaultLists();
      }
      currentData.customLists[activeListKey] = defaults[activeListKey].slice();
      persist();
      renderListsEditor();
      showToast(`Lista ${LIST_META[activeListKey].label} ripristinata ai valori predefiniti.`);
    });
  }

  if (restoreAllListsBtn) {
    restoreAllListsBtn.addEventListener('click', () => {
      if (window.confirm('Ripristinare tutte le 6 liste (icone, tag, battute e frasi personaggi) ai valori predefiniti?')) {
        currentData.customLists = AdventStorage.getDefaultLists();
        persist();
        renderListsEditor();
        showToast('Tutte le liste predefinite sono state ripristinate.');
      }
    });
  }

  // Listener cambio modalità
  modeInputs.forEach((input) => {
    input.addEventListener('change', (e) => {
      currentData.mode = e.target.value === 'fixed' ? 'fixed' : 'sequential';
      persist();
      refreshBadgesOnly();
      showToast(
        currentData.mode === 'fixed'
          ? 'Modalità "Casella fissa" attivata.'
          : 'Modalità "Sequenziale" attivata.'
      );
    });
  });

  // Reset Partita
  resetGameBtn.addEventListener('click', () => {
    const openedCount = Object.keys(currentData.state.openedBoxes || {}).length;
    if (openedCount === 0) {
      showToast('Tutte le caselle sono già chiuse.');
      return;
    }
    if (window.confirm(`Vuoi chiudere tutte le ${openedCount} caselle aperte? I contenuti configurati non verranno modificati.`)) {
      currentData = AdventStorage.resetGame();
      renderMeta();
      showToast('Partita resettata: tutte le finestre sono di nuovo chiuse.');
    }
  });

  // Testo targa sulla facciata
  if (plaqueTextInput) {
    plaqueTextInput.addEventListener('input', (e) => {
      currentData.plaqueText = e.target.value;
      persist();
    });
  }

  if (restorePlaqueBtn) {
    restorePlaqueBtn.addEventListener('click', () => {
      currentData.plaqueText = AdventStorage.DEFAULT_PLAQUE_TEXT;
      persist();
      if (plaqueTextInput) {
        plaqueTextInput.value = currentData.plaqueText;
      }
      showToast('Testo della targa ripristinato al valore predefinito.');
    });
  }

  // Disposizione numeri finestre
  shuffleWindowsBtn.addEventListener('click', () => {
    currentData = AdventStorage.shuffleWindows();
    renderMeta();
    showToast('Numeri delle 24 finestre rimescolati!');
  });

  sortWindowsBtn.addEventListener('click', () => {
    currentData = AdventStorage.orderWindowsSequentially();
    renderMeta();
    showToast('Numeri delle finestre ordinati da 1 a 24.');
  });

  // Aggiunta elemento
  addItemBtn.addEventListener('click', () => {
    const nextNum = currentData.items.length + 1;
    currentData.items.push({
      id: `item-${Date.now()}-${nextNum}`,
      title: `Nuovo elemento #${nextNum}`,
      description: '',
      iconMode: 'random',
      customIcon: ''
    });
    persist();
    renderItems();
    const lastInput = itemsListEl.lastElementChild?.querySelector('.field-title');
    if (lastInput) {
      lastInput.focus();
      lastInput.select();
    }
    showToast('Nuovo elemento aggiunto.');
  });

  function renderStanduppers() {
    if (!standuppersListEl) return;
    if (!Array.isArray(currentData.standuppers)) {
      currentData.standuppers = AdventStorage.getDefaultStanduppers();
    }

    const list = currentData.standuppers;
    standuppersListEl.innerHTML = '';

    if (standuppersEmptyHintEl) {
      standuppersEmptyHintEl.hidden = list.length > 0;
    }

    list.forEach((comedian, index) => {
      const li = document.createElement('li');
      li.className = 'item-row standupper-row';
      li.dataset.index = String(index);
      li.draggable = false;

      const handle = document.createElement('div');
      handle.className = 'drag-handle';
      handle.title = 'Trascina per riordinare';
      handle.setAttribute('aria-label', 'Trascina per riordinare');
      handle.textContent = '☰';

      handle.addEventListener('pointerdown', () => {
        li.draggable = true;
      });
      handle.addEventListener('pointerup', () => {
        li.draggable = false;
      });

      const pageNum = index + 1;
      const badgeLink = document.createElement('a');
      badgeLink.className = 'position-badge position-badge--link';
      badgeLink.href = `./standupper.html?page=${pageNum}`;
      badgeLink.title = `Apri slide ${pageNum} su /standupper`;
      badgeLink.textContent = `#${pageNum} · ?page=${pageNum}`;

      const fields = document.createElement('div');
      fields.className = 'item-fields';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'field-input';
      nameInput.placeholder = 'Nome dello standup comedian...';
      nameInput.value = comedian.name || '';
      nameInput.setAttribute('aria-label', `Nome comico ${pageNum}`);
      nameInput.addEventListener('input', (e) => {
        currentData.standuppers[index].name = e.target.value;
        persist();
      });

      const subtitleInput = document.createElement('input');
      subtitleInput.type = 'text';
      subtitleInput.className = 'field-input field-icon-custom';
      subtitleInput.placeholder = 'Sottotitolo opzionale (es. @instagram, città, nota)...';
      subtitleInput.value = comedian.subtitle || '';
      subtitleInput.setAttribute('aria-label', `Sottotitolo comico ${pageNum}`);
      subtitleInput.addEventListener('input', (e) => {
        currentData.standuppers[index].subtitle = e.target.value;
        persist();
      });

      fields.appendChild(nameInput);
      fields.appendChild(subtitleInput);

      const controls = document.createElement('div');
      controls.className = 'item-controls';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'btn-icon';
      upBtn.title = 'Sposta su';
      upBtn.setAttribute('aria-label', 'Sposta su');
      upBtn.textContent = '↑';
      upBtn.disabled = index === 0;
      upBtn.addEventListener('click', () => moveStandupper(index, index - 1));

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'btn-icon';
      downBtn.title = 'Sposta giù';
      downBtn.setAttribute('aria-label', 'Sposta giù');
      downBtn.textContent = '↓';
      downBtn.disabled = index === list.length - 1;
      downBtn.addEventListener('click', () => moveStandupper(index, index + 1));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-icon btn-icon--danger';
      delBtn.title = 'Elimina comico';
      delBtn.setAttribute('aria-label', 'Elimina comico');
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => deleteStandupper(index));

      controls.appendChild(upBtn);
      controls.appendChild(downBtn);
      controls.appendChild(delBtn);

      li.addEventListener('dragstart', (e) => {
        draggedStandupperIndex = index;
        li.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(index));
      });

      li.addEventListener('dragend', () => {
        li.draggable = false;
        li.classList.remove('is-dragging');
        standuppersListEl.querySelectorAll('.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
        draggedStandupperIndex = null;
      });

      li.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (draggedStandupperIndex === null || draggedStandupperIndex === index) return;
        e.dataTransfer.dropEffect = 'move';
        li.classList.add('is-drag-over');
      });

      li.addEventListener('dragleave', () => {
        li.classList.remove('is-drag-over');
      });

      li.addEventListener('drop', (e) => {
        e.preventDefault();
        li.classList.remove('is-drag-over');
        if (draggedStandupperIndex === null || draggedStandupperIndex === index) return;
        moveStandupper(draggedStandupperIndex, index);
      });

      li.appendChild(handle);
      li.appendChild(badgeLink);
      li.appendChild(fields);
      li.appendChild(controls);

      standuppersListEl.appendChild(li);
    });
  }

  function moveStandupper(fromIndex, toIndex) {
    if (!Array.isArray(currentData.standuppers)) return;
    if (toIndex < 0 || toIndex >= currentData.standuppers.length || fromIndex === toIndex) return;
    const [moved] = currentData.standuppers.splice(fromIndex, 1);
    currentData.standuppers.splice(toIndex, 0, moved);
    persist();
    renderStanduppers();
  }

  function deleteStandupper(index) {
    if (!Array.isArray(currentData.standuppers)) return;
    currentData.standuppers.splice(index, 1);
    persist();
    renderStanduppers();
    showToast('Comico rimosso dalla scaletta.');
  }

  if (addStandupperBtn) {
    addStandupperBtn.addEventListener('click', () => {
      if (!Array.isArray(currentData.standuppers)) {
        currentData.standuppers = [];
      }
      const nextNum = currentData.standuppers.length + 1;
      currentData.standuppers.push({
        id: `standup-${Date.now()}-${nextNum}`,
        name: `Comico #${nextNum}`,
        subtitle: ''
      });
      persist();
      renderStanduppers();
      const lastInput = standuppersListEl?.lastElementChild?.querySelector('.field-input');
      if (lastInput) {
        lastInput.focus();
        lastInput.select();
      }
      showToast('Comico aggiunto alla scaletta.');
    });
  }

  if (restoreStanduppersBtn) {
    restoreStanduppersBtn.addEventListener('click', () => {
      if (window.confirm('Ripristinare la scaletta predefinita dei comici?')) {
        currentData.standuppers = AdventStorage.getDefaultStanduppers();
        persist();
        renderStanduppers();
        showToast('Scaletta Standupper ripristinata ai valori predefiniti.');
      }
    });
  }

  // Ripristina predefiniti
  restoreDefaultsBtn.addEventListener('click', () => {
    if (window.confirm('Ripristinare i 25 elementi predefiniti e resettare la configurazione attuale?')) {
      currentData = AdventStorage.saveData(AdventStorage.createDefaultData());
      renderMeta();
      renderListsEditor();
      renderStanduppers();
      renderItems();
      showToast('Configurazione predefinita ripristinata.');
    }
  });

  // Esporta JSON
  exportJsonBtn.addEventListener('click', () => {
    const json = AdventStorage.exportToJSON(exportStateChk.checked);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `calendario-avvento-config-${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Configurazione esportata in JSON.');
  });

  // Importa JSON
  importJsonBtn.addEventListener('click', () => {
    importJsonFileInput.value = '';
    importJsonFileInput.click();
  });

  importJsonFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        currentData = AdventStorage.importFromJSON(String(reader.result));
        renderMeta();
        renderListsEditor();
        renderStanduppers();
        renderItems();
        showToast('Configurazione importata con successo!');
      } catch (err) {
        alert(`Errore durante l'importazione del JSON: ${err.message}`);
      }
    };
    reader.readAsText(file);
  });

  renderMeta();
  renderListsEditor();
  renderStanduppers();
  renderItems();
  registerServiceWorker();
})();
