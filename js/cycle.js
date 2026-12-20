// Ciclo celular animado y clicable para la portada.
const CYCLE_PHASES = [
  { id: 'g1', label: 'G1', start: -90, span: 144, color: '#a78bfa', href: '#slide-3-g1', lines: ['Crecimiento y', 'preparación'], aria: 'Fase G1: crecimiento y preparación' },
  { id: 's',  label: 'S',  start: 54,  span: 90,  color: '#facc15', href: '#slide-3-s',  lines: ['Se duplica', 'el ADN'], aria: 'Fase S: duplicación del ADN' },
  { id: 'g2', label: 'G2', start: 144, span: 72,  color: '#fb923c', href: '#slide-3-g2', lines: ['Revisión antes', 'de la mitosis'], aria: 'Fase G2: revisión antes de la mitosis' },
  { id: 'm',  label: 'M',  start: 216, span: 54,  color: '#38bdf8', href: '#slide-4',    lines: ['La célula se', 'divide en dos'], aria: 'Fase M: mitosis y citocinesis' }
];
const CYCLE_G0 = { id: 'g0', label: 'G0', color: '#c4b5fd', href: '#slide-2-g0', lines: ['Reposo fuera', 'del ciclo'], aria: 'Fase G0: reposo fuera del ciclo' };

function buildCycle() {
  const NS = 'http://www.w3.org/2000/svg';
  const C = 260, R0 = 120, R1 = 190;
  const mk = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };
  const pt = (r, deg) => {
    const a = deg * Math.PI / 180;
    return (C + r * Math.cos(a)).toFixed(2) + ' ' + (C + r * Math.sin(a)).toFixed(2);
  };
  const arc = (a0, a1) =>
    `M ${pt(R1, a0)} A ${R1} ${R1} 0 0 1 ${pt(R1, a1)} L ${pt(R0, a1)} A ${R0} ${R0} 0 0 0 ${pt(R0, a0)} Z`;

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = mk('svg', { viewBox: '0 0 520 520', class: 'cycle', role: 'group', 'aria-label': 'Ciclo celular: elige una fase' });
  if (!reduce) svg.classList.add('is-animating');

  const ringBg = mk('circle', { cx: C, cy: C, r: (R0 + R1) / 2, fill: 'none', stroke: '#dbe8e0', 'stroke-width': R1 - R0 + 14, opacity: .5 }, svg);
  ringBg.setAttribute('aria-hidden', 'true');

  const center = mk('g', { class: 'cycle-center', 'text-anchor': 'middle', 'aria-live': 'polite' }, svg);
  const setCenter = (title, lines, hint) => {
    center.replaceChildren();
    const t = mk('text', { x: C, y: C - 22, class: 'cc-title' }, center);
    t.textContent = title;
    lines.forEach((l, i) => { mk('text', { x: C, y: C + 4 + i * 20, class: 'cc-line' }, center).textContent = l; });
    if (hint) mk('text', { x: C, y: C + 62, class: 'cc-hint' }, center).textContent = hint;
  };
  const resetCenter = () => setCenter('Fases del', ['ciclo celular'], 'Elige una fase');
  resetCenter();

  const activate = p => { svg.dataset.active = p.id; setCenter('Fase ' + p.label, p.lines, ''); };
  const deactivate = () => { delete svg.dataset.active; resetCenter(); };

  const addPhase = (p, i, shape, labelAt) => {
    const a = mk('a', { href: p.href, 'data-phase': p.id, class: 'phase', 'aria-label': p.aria + '. Abrir.' }, svg);
    a.style.setProperty('--i', i);
    shape(a);
    const [x, y, rot] = labelAt;
    const t = mk('text', { x, y, class: 'phase-label', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'aria-hidden': 'true' }, a);
    if (rot) t.setAttribute('transform', `rotate(${rot} ${x} ${y})`);
    t.textContent = p.label;
    a.addEventListener('mouseenter', () => activate(p));
    a.addEventListener('focus', () => activate(p));
    a.addEventListener('mouseleave', deactivate);
    a.addEventListener('blur', deactivate);
  };

  CYCLE_PHASES.forEach((p, i) => {
    const mid = p.start + p.span / 2, rm = (R0 + R1) / 2, rad = mid * Math.PI / 180;
    addPhase(p, i,
      a => mk('path', { d: arc(p.start + 1, p.start + p.span - 1), fill: p.color }, a),
      [C + rm * Math.cos(rad), C + rm * Math.sin(rad), 0]);
  });

  // G0: flecha que sale de G1 hacia afuera
  addPhase(CYCLE_G0, 4,
    a => mk('polygon', { points: '196,-22 232,-22 256,0 232,22 196,22', fill: CYCLE_G0.color, transform: `translate(${C} ${C}) rotate(20)` }, a),
    [C + 226 * Math.cos(20 * Math.PI / 180), C + 226 * Math.sin(20 * Math.PI / 180), 0]);

  if (!reduce) {
    const cell = mk('circle', { class: 'cell', r: 10, fill: '#ffffff', stroke: '#14301f', 'stroke-width': 2.5 }, svg);
    cell.setAttribute('aria-hidden', 'true');
    const path = `M ${pt(204, -90)} A 204 204 0 0 1 ${pt(204, 90)} A 204 204 0 0 1 ${pt(204, -90)}`;
    mk('animateMotion', { dur: '16s', repeatCount: 'indefinite', path }, cell);
    mk('circle', { r: 3.5, fill: '#14301f' }, cell);
    setTimeout(() => svg.classList.remove('is-animating'), 2400);
  }
  return svg;
}
