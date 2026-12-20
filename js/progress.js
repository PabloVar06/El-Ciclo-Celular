// Progreso de estudio: diapositivas visitadas y subtemas vistos.
// Se guarda en localStorage si se puede; si no, solo en memoria.
const Progress = (function () {
  const KEY = 'ciclo-celular:progress:v1';
  let state = load();

  function empty() { return { slides: {}, subs: {} }; }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : null;
      if (data && typeof data === 'object' && data.slides && data.subs) return data;
    } catch (e) { /* sin almacenamiento o JSON dañado: se empieza de cero */ }
    return empty();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* solo en memoria */ }
  }

  return {
    markSlide(id) { if (!state.slides[id]) { state.slides[id] = true; save(); } },
    markSub(slideId, subId) {
      const m = state.subs[slideId] || (state.subs[slideId] = {});
      if (!m[subId]) { m[subId] = true; save(); }
    },
    slideSeen(id) { return !!state.slides[id]; },
    subSeen(slideId, subId) { return !!(state.subs[slideId] && state.subs[slideId][subId]); },
    subsSeen(slideId) { return Object.keys(state.subs[slideId] || {}).length; },
    reset() {
      state = empty();
      try { localStorage.removeItem(KEY); } catch (e) { /* nada */ }
    }
  };
})();
