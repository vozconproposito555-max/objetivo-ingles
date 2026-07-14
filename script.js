(function () {
  'use strict';

  const APP_NAME = 'Programa diseñado para que culmines tu aprendizaje de Inglés';
  const STORAGE_KEY = 'ip_log_v1';
  const AUTO_ADVANCE = true;

  const ORDER = ['repaso', 'input', 'hablar', 'vocab', 'cierre'];
  const DURATIONS = { repaso: 300, input: 1200, hablar: 900, vocab: 900, cierre: 300 };
  const LABELS = { repaso: 'Repaso', input: 'Input comprensible', hablar: 'Hablar', vocab: 'Vocabulario', cierre: 'Cierre' };

  const WEEKDAY_PLAN = {
    0: { format: 'Video + grabación semanal', topic: 'Repaso de la semana', extra: ' Hoy además grábate hablando 1-2 min y guarda el audio.' },
    1: { format: 'Video subtitulado', topic: 'Vida diaria' },
    2: { format: 'Video subtitulado', topic: 'Trabajo/tecnología' },
    3: { format: 'Podcast', topic: 'Vida diaria/viajes' },
    4: { format: 'Video subtitulado', topic: 'Series/historias' },
    5: { format: 'Lectura + audio', topic: 'Trabajo/tecnología' },
    6: { format: 'Video subtitulado', topic: 'Libre (lo que te apetezca)' },
  };

  const MILESTONES = {
    '2026-6': { label: 'Julio · Fase 1', focus: 'Instalar el hábito y las apps (Anki, canales)', hito: 'Hito: 14 días seguidos sin fallar.' },
    '2026-7': { label: 'Agosto · Fase 1', focus: 'Entrenar el oído', hito: 'Hito: entender un video A1 al ~70%.' },
    '2026-8': { label: 'Septiembre · Fase 1', focus: 'Hablar: shadowing más limpio', hito: 'Hito: sostener 5 intercambios con IA sin bloqueo total.' },
    '2026-9': { label: 'Octubre · Fase 1', focus: 'Frases completas (pasado y presente)', hito: 'Hito: contar tu día de ayer en 4-5 frases.' },
    '2026-10': { label: 'Noviembre · Fase 1', focus: 'Semi-profesional ligero', hito: 'Hito: responder 3 preguntas "sobre ti" grabado.' },
    '2026-11': { label: 'Diciembre · Fase 1', focus: 'Consolidar + prueba final', hito: 'Hito: mini-conversación con IA sin bloqueo + test = A2 sólido.' },
  };

  function dateKey(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function fmtTime(s) {
    s = Math.max(0, s);
    const m = Math.floor(s / 60), sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  const state = {
    activeTab: 'hoy',
    log: {},
    timers: { ...DURATIONS },
    runningId: null,
    today: dateKey(new Date()),
  };

  function loadLog() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) state.log = JSON.parse(raw);
    } catch (e) {}
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.log)); } catch (e) {}
  }

  function markDone(id, done) {
    const today = state.today;
    const dayLog = { ...(state.log[today] || {}), [id]: done };
    state.log = { ...state.log, [today]: dayLog };
    persist();
  }

  function toggleBlock(id) {
    const today = state.log[state.today] || {};
    markDone(id, !today[id]);
    render();
  }

  function timerToggle(id) {
    state.runningId = state.runningId === id ? null : id;
    render();
  }

  function resetTimer(id) {
    state.timers[id] = DURATIONS[id];
    if (state.runningId === id) state.runningId = null;
    render();
  }

  function autoAdvance(fromId) {
    const idx = ORDER.indexOf(fromId);
    const today = state.log[state.today] || {};
    for (let i = idx + 1; i < ORDER.length; i++) {
      const id = ORDER[i];
      if (!today[id]) { state.runningId = id; return; }
    }
  }

  function tick() {
    const { runningId, timers } = state;
    if (!runningId) return;
    const next = timers[runningId] - 1;
    if (next <= 0) {
      timers[runningId] = 0;
      markDone(runningId, true);
      const finished = runningId;
      state.runningId = null;
      if (AUTO_ADVANCE) autoAdvance(finished);
    } else {
      timers[runningId] = next;
    }
    render();
  }

  // ---- Rendering ----

  const els = {
    title: document.getElementById('title'),
    dateLabel: document.getElementById('dateLabel'),
    tabHoy: document.getElementById('tabHoy'),
    tabRacha: document.getElementById('tabRacha'),
    viewHoy: document.getElementById('viewHoy'),
    viewRacha: document.getElementById('viewRacha'),
    doneCount: document.getElementById('doneCount'),
    progressFill: document.getElementById('progressFill'),
    statusNote: document.getElementById('statusNote'),
    blocksList: document.getElementById('blocksList'),
    streakNum: document.getElementById('streakNum'),
    streakLabel: document.getElementById('streakLabel'),
    calendarGrid: document.getElementById('calendarGrid'),
    totalDays: document.getElementById('totalDays'),
    milestoneLabel: document.getElementById('milestoneLabel'),
    milestoneFocus: document.getElementById('milestoneFocus'),
    milestoneHito: document.getElementById('milestoneHito'),
  };

  function render() {
    const { activeTab, log, timers, runningId, today } = state;
    const dayLog = log[today] || {};
    const now = new Date();

    els.title.textContent = APP_NAME;
    els.dateLabel.textContent = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);

    els.tabHoy.classList.toggle('active', activeTab === 'hoy');
    els.tabRacha.classList.toggle('active', activeTab === 'racha');
    els.viewHoy.style.display = activeTab === 'hoy' ? '' : 'none';
    els.viewRacha.style.display = activeTab === 'racha' ? '' : 'none';

    if (activeTab === 'hoy') renderHoy(dayLog, timers, runningId, now);
    else renderRacha(log, today, now);
  }

  function renderHoy(dayLog, timers, runningId, now) {
    const weekday = WEEKDAY_PLAN[now.getDay()];
    const doneCount = ORDER.filter(id => dayLog[id]).length;

    els.doneCount.textContent = `${doneCount}/5 bloques`;
    els.progressFill.style.width = `${(doneCount / 5) * 100}%`;

    let statusNote;
    if (doneCount === 5) statusNote = 'Sesión completa. Hoy también sostuviste la acción core: hablar. Así se construye B1.';
    else if (dayLog.hablar) statusNote = 'Ya cumpliste el mínimo viable de hoy (hablar). Racha protegida — el resto suma si hay tiempo.';
    else statusNote = 'Si hoy anda corto el tiempo, el bloque de Hablar es el único que no se salta.';
    els.statusNote.textContent = statusNote;

    els.blocksList.innerHTML = '';
    ORDER.forEach((id, i) => {
      const done = !!dayLog[id];
      const isRunning = runningId === id;
      let desc = '';
      if (id === 'repaso') desc = 'Di en voz alta las frases y palabras de ayer.';
      else if (id === 'input') desc = `${weekday.format} · ${weekday.topic}. Entiende la idea, no cada palabra (~70%).${weekday.extra || ''}`;
      else if (id === 'hablar') desc = 'Shadowing del mismo video + mini-conversación por voz con IA. Aunque salga mal — todos los días.';
      else if (id === 'vocab') desc = 'Añade 5-8 palabras nuevas a Anki (imagen/palacio para las difíciles) y repasa el mazo.';
      else if (id === 'cierre') desc = 'Apunta los minutos y marca la racha.';

      const block = document.createElement('div');
      block.className = 'block';
      block.style.opacity = done ? '0.6' : '1';
      block.innerHTML = `
        <div class="block-top">
          <div class="badge ${done ? 'done' : ''}" data-toggle="${id}">${done ? '✓' : i + 1}</div>
          <div class="block-main">
            <div class="block-head">
              <span class="block-label">${LABELS[id]}</span>
              <span class="block-duration">${DURATIONS[id] / 60} min</span>
            </div>
            <div class="block-desc">${desc}</div>
          </div>
        </div>
        <div class="block-controls">
          <div class="block-time ${isRunning ? 'running' : ''}">${fmtTime(timers[id])}</div>
          <div class="timer-btn ${isRunning ? 'running' : ''}" data-timer="${id}">${isRunning ? 'Pausar' : (timers[id] === 0 ? 'Hecho' : 'Iniciar')}</div>
          <div class="reset-btn" data-reset="${id}">Reiniciar</div>
        </div>
      `;
      els.blocksList.appendChild(block);
    });

    els.blocksList.querySelectorAll('[data-toggle]').forEach(el => {
      el.addEventListener('click', () => toggleBlock(el.dataset.toggle));
    });
    els.blocksList.querySelectorAll('[data-timer]').forEach(el => {
      el.addEventListener('click', () => timerToggle(el.dataset.timer));
    });
    els.blocksList.querySelectorAll('[data-reset]').forEach(el => {
      el.addEventListener('click', () => resetTimer(el.dataset.reset));
    });
  }

  function renderRacha(log, today, now) {
    let cursor = new Date(now);
    const todayLog = log[today] || {};
    if (!todayLog.hablar) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (true) {
      const key = dateKey(cursor);
      if (log[key] && log[key].hablar) { streak++; cursor.setDate(cursor.getDate() - 1); }
      else break;
    }
    els.streakNum.textContent = streak;
    els.streakLabel.textContent = streak === 1 ? 'día seguido hablando' : 'días seguidos hablando';

    els.calendarGrid.innerHTML = '';
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = dateKey(d);
      const done = !!(log[key] && log[key].hablar);
      const isToday = key === today;
      const cell = document.createElement('div');
      cell.className = `cal-day ${done ? 'done' : ''} ${isToday ? 'today' : ''}`;
      cell.textContent = String(d.getDate());
      els.calendarGrid.appendChild(cell);
    }

    const totalDays = Object.values(log).filter(d => d && d.hablar).length;
    els.totalDays.textContent = totalDays;

    const mKey = `${now.getFullYear()}-${now.getMonth()}`;
    const milestone = MILESTONES[mKey] || { label: 'Fase 2 en marcha', focus: 'Conversación más larga y gramática intermedia', hito: 'Meta: cruzar el umbral B1.' };
    els.milestoneLabel.textContent = milestone.label;
    els.milestoneFocus.textContent = milestone.focus;
    els.milestoneHito.textContent = milestone.hito;
  }

  // ---- Init ----
  loadLog();
  els.tabHoy.addEventListener('click', () => { state.activeTab = 'hoy'; render(); });
  els.tabRacha.addEventListener('click', () => { state.activeTab = 'racha'; render(); });
  setInterval(tick, 1000);
  render();
})();
