(() => {
  'use strict';

  const SESSION_KEY = 'manual-qa:session:v1';
  const APP_KEYS = {
    sqlite: 'synergy-notes:sqlite:v1',
    json: 'synergy-notes:json:v1',
  };
  const cases = Array.isArray(window.MANUAL_QA_CASES) ? window.MANUAL_QA_CASES : [];
  const statuses = {
    pending: 'Не выполнено',
    pass: 'Пройдено',
    fail: 'Ошибка',
    blocked: 'Блокировано',
  };

  const elements = Object.fromEntries(
    [
      'tester', 'environment', 'build', 'date', 'summary-notes', 'search', 'scope', 'platform',
      'status-filter', 'case-list', 'empty', 'progress-label', 'progress-percent', 'progress-bar',
      'metric-pass', 'metric-fail', 'metric-blocked', 'metric-pending', 'saved-state', 'active-filter',
      'export-markdown', 'export-json', 'import-json', 'reset-session', 'clear-app-data', 'confirm-dialog',
      'confirm-title', 'confirm-copy', 'toast',
    ].map((id) => [id, document.getElementById(id)]),
  );

  let state = loadState();
  let saveTimer;
  let toastTimer;

  function emptyState() {
    return {
      version: 1,
      metadata: {
        tester: '',
        environment: '',
        build: 'v1.0.0',
        date: new Date().toISOString().slice(0, 10),
        summaryNotes: '',
      },
      results: {},
      updatedAt: new Date().toISOString(),
    };
  }

  function normalizeState(value) {
    const clean = emptyState();
    if (!value || typeof value !== 'object') return clean;
    if (value.metadata && typeof value.metadata === 'object') {
      for (const key of Object.keys(clean.metadata)) {
        if (typeof value.metadata[key] === 'string') clean.metadata[key] = value.metadata[key];
      }
    }
    if (value.results && typeof value.results === 'object') {
      for (const testCase of cases) {
        const result = value.results[testCase.id];
        if (!result || typeof result !== 'object') continue;
        clean.results[testCase.id] = {
          status: Object.hasOwn(statuses, result.status) ? result.status : 'pending',
          notes: typeof result.notes === 'string' ? result.notes : '',
          updatedAt: typeof result.updatedAt === 'string' ? result.updatedAt : '',
        };
      }
    }
    clean.updatedAt = typeof value.updatedAt === 'string' ? value.updatedAt : clean.updatedAt;
    return clean;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : emptyState();
    } catch {
      return emptyState();
    }
  }

  function resultFor(id) {
    return state.results[id] || { status: 'pending', notes: '', updatedAt: '' };
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(SESSION_KEY, JSON.stringify(state));
    elements['saved-state'].textContent = `Сохранено ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
  }

  function scheduleSave() {
    elements['saved-state'].textContent = 'Сохранение…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 180);
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function statusClass(status) {
    return status === 'pending' ? '' : ` status-chip--${status}`;
  }

  function render() {
    const query = elements.search.value.trim().toLocaleLowerCase('ru-RU');
    const scope = elements.scope.value;
    const platform = elements.platform.value;
    const statusFilter = elements['status-filter'].value;
    const visible = cases.filter((testCase) => {
      const result = resultFor(testCase.id);
      const haystack = [testCase.id, testCase.title, testCase.area, testCase.steps, testCase.expected].join(' ').toLocaleLowerCase('ru-RU');
      return (!query || haystack.includes(query))
        && (scope === 'all' || testCase.smoke)
        && (platform === 'all' || testCase.platforms.includes(platform))
        && (statusFilter === 'all' || result.status === statusFilter);
    });

    elements['case-list'].innerHTML = visible.map((testCase) => {
      const result = resultFor(testCase.id);
      return `
        <article class="case" data-id="${testCase.id}" data-status="${result.status}">
          <button class="case__head" type="button" aria-expanded="false">
            <span class="case__id">${testCase.id}</span>
            <span class="case__title">${escapeHtml(testCase.title)}</span>
            <span class="badge">${testCase.priority}${testCase.smoke ? ' · SMOKE' : ''}</span>
            <span class="badge status-chip${statusClass(result.status)}">${statuses[result.status]}</span>
          </button>
          <div class="case__body">
            <div class="case__grid">
              <div><h3>Действия</h3><p>${escapeHtml(testCase.steps)}</p></div>
              <div><h3>Ожидаемый результат</h3><p>${escapeHtml(testCase.expected)}</p></div>
            </div>
            <div class="case__controls">
              <label>Результат
                <select data-field="status">
                  ${Object.entries(statuses).map(([value, label]) => `<option value="${value}"${result.status === value ? ' selected' : ''}>${label}</option>`).join('')}
                </select>
              </label>
              <label>Фактический результат / доказательства
                <textarea class="case__notes" data-field="notes" placeholder="Что произошло, шаг воспроизведения, имя скриншота…">${escapeHtml(result.notes)}</textarea>
              </label>
            </div>
          </div>
        </article>`;
    }).join('');

    elements.empty.hidden = visible.length > 0;
    elements['active-filter'].textContent = `Показано: ${visible.length} из ${cases.length} · ${scope === 'smoke' ? 'smoke-набор' : 'полный регресс'}`;
    updateSummary();
  }

  function updateSummary() {
    const counts = { pending: 0, pass: 0, fail: 0, blocked: 0 };
    cases.forEach((testCase) => { counts[resultFor(testCase.id).status] += 1; });
    const completed = cases.length - counts.pending;
    const percent = cases.length ? Math.round((completed / cases.length) * 100) : 0;
    elements['progress-label'].textContent = `${completed} из ${cases.length}`;
    elements['progress-percent'].textContent = `${percent}%`;
    elements['progress-bar'].style.width = `${percent}%`;
    for (const status of Object.keys(counts)) elements[`metric-${status}`].textContent = counts[status];
  }

  function bindMetadata() {
    const mapping = {
      tester: 'tester', environment: 'environment', build: 'build', date: 'date',
      'summary-notes': 'summaryNotes',
    };
    for (const [id, key] of Object.entries(mapping)) {
      elements[id].value = state.metadata[key];
      elements[id].addEventListener('input', () => {
        state.metadata[key] = elements[id].value;
        scheduleSave();
      });
    }
  }

  function setResult(id, patch) {
    state.results[id] = { ...resultFor(id), ...patch, updatedAt: new Date().toISOString() };
    scheduleSave();
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add('is-visible');
    toastTimer = setTimeout(() => elements.toast.classList.remove('is-visible'), 3200);
  }

  function confirmAction(title, copy) {
    if (!elements['confirm-dialog'].showModal) return Promise.resolve(window.confirm(`${title}\n\n${copy}`));
    elements['confirm-title'].textContent = title;
    elements['confirm-copy'].textContent = copy;
    elements['confirm-dialog'].returnValue = 'cancel';
    elements['confirm-dialog'].showModal();
    return new Promise((resolve) => {
      elements['confirm-dialog'].addEventListener('close', () => resolve(elements['confirm-dialog'].returnValue === 'confirm'), { once: true });
    });
  }

  function download(name, type, text) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function fileStem() {
    const build = state.metadata.build.replace(/[^a-zA-Z0-9а-яА-Я._-]+/g, '-');
    return `manual-qa-${build || 'build'}-${state.metadata.date || new Date().toISOString().slice(0, 10)}`;
  }

  function markdownReport() {
    const counts = { pending: 0, pass: 0, fail: 0, blocked: 0 };
    cases.forEach((testCase) => { counts[resultFor(testCase.id).status] += 1; });
    const rows = cases.map((testCase) => {
      const result = resultFor(testCase.id);
      const notes = result.notes.replaceAll('|', '\\|').replaceAll('\n', '<br>') || '—';
      return `| ${testCase.id} | ${testCase.priority} | ${testCase.platforms.join(', ')} | ${statuses[result.status]} | ${notes} |`;
    });
    return `# Протокол ручного QA — Synergy Notes\n\n`
      + `- Тестировщик: ${state.metadata.tester || 'не указан'}\n`
      + `- Окружение: ${state.metadata.environment || 'не указано'}\n`
      + `- Сборка: ${state.metadata.build || 'не указана'}\n`
      + `- Дата: ${state.metadata.date || 'не указана'}\n`
      + `- Итог: пройдено ${counts.pass}, ошибок ${counts.fail}, блокировано ${counts.blocked}, не выполнено ${counts.pending}\n\n`
      + `## Общий комментарий\n\n${state.metadata.summaryNotes || '—'}\n\n`
      + `## Результаты\n\n| ID | Приоритет | Платформа | Статус | Фактический результат / доказательства |\n|---|---|---|---|---|\n`
      + `${rows.join('\n')}\n`;
  }

  elements['case-list'].addEventListener('click', (event) => {
    const header = event.target.closest('.case__head');
    if (!header) return;
    const card = header.closest('.case');
    const open = card.classList.toggle('is-open');
    header.setAttribute('aria-expanded', String(open));
  });

  elements['case-list'].addEventListener('input', (event) => {
    const control = event.target.closest('[data-field]');
    if (!control) return;
    const card = control.closest('.case');
    setResult(card.dataset.id, { [control.dataset.field]: control.value });
    if (control.dataset.field === 'status') {
      card.dataset.status = control.value;
      const chip = card.querySelector('.status-chip');
      chip.className = `badge status-chip${statusClass(control.value)}`;
      chip.textContent = statuses[control.value];
      updateSummary();
    }
  });

  for (const id of ['search', 'scope', 'platform', 'status-filter']) elements[id].addEventListener(id === 'search' ? 'input' : 'change', render);

  elements['clear-app-data'].addEventListener('click', async () => {
    if (!await confirmAction('Очистить тестовые заметки?', 'Будут удалены только web-данные SQLite- и JSON-режимов. Журнал QA сохранится.')) return;
    Object.values(APP_KEYS).forEach((key) => localStorage.removeItem(key));
    showToast('Данные обоих web-хранилищ очищены — обновите вкладку приложения');
  });

  document.querySelectorAll('[data-corrupt]').forEach((button) => button.addEventListener('click', async () => {
    const mode = button.dataset.corrupt;
    if (!await confirmAction('Внести повреждённые данные?', `Ключ ${mode.toUpperCase()} будет заменён невалидным JSON для проверки обработки ошибки.`)) return;
    localStorage.setItem(APP_KEYS[mode], '{invalid-json');
    showToast(`Хранилище ${mode.toUpperCase()} подготовлено для негативного теста`);
  }));

  elements['reset-session'].addEventListener('click', async () => {
    if (!await confirmAction('Сбросить результаты QA?', 'Статусы и заметки всех сценариев будут удалены. Данные приложения не изменятся.')) return;
    const metadata = { ...state.metadata };
    state = emptyState();
    state.metadata = metadata;
    saveState();
    render();
    showToast('Результаты QA сброшены');
  });

  elements['export-json'].addEventListener('click', () => {
    saveState();
    download(`${fileStem()}.json`, 'application/json;charset=utf-8', JSON.stringify(state, null, 2));
    showToast('JSON-сессия экспортирована');
  });
  elements['export-markdown'].addEventListener('click', () => {
    saveState();
    download(`${fileStem()}.md`, 'text/markdown;charset=utf-8', markdownReport());
    showToast('Markdown-протокол экспортирован');
  });

  elements['import-json'].addEventListener('change', async () => {
    const file = elements['import-json'].files[0];
    if (!file) return;
    try {
      state = normalizeState(JSON.parse(await file.text()));
      saveState();
      for (const [id, key] of Object.entries({ tester: 'tester', environment: 'environment', build: 'build', date: 'date', 'summary-notes': 'summaryNotes' })) {
        elements[id].value = state.metadata[key];
      }
      render();
      showToast('QA-сессия импортирована');
    } catch {
      showToast('Не удалось импортировать JSON: файл повреждён или имеет неверный формат');
    } finally {
      elements['import-json'].value = '';
    }
  });

  bindMetadata();
  render();
})();
