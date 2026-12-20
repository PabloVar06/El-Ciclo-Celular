(function () {
  const deck = document.getElementById('deck');
  const last = SLIDES.length - 1;

  const dots = document.getElementById('progress-dots');
  SLIDES.forEach((s, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.dataset.n = i;
    d.setAttribute('aria-label', 'Ir a la diapositiva ' + (i + 1) + ': ' + s.title);
    d.title = s.title;
    d.addEventListener('click', () => goTo(i));
    dots.append(d);
  });

  function updateProgressUI() {
    const { n } = parseHash(location.hash);
    const bar = document.getElementById('progress-bar');
    bar.setAttribute('aria-valuenow', n + 1);
    bar.querySelector('span').style.width = ((n + 1) / SLIDES.length * 100) + '%';
    dots.querySelectorAll('button').forEach(d => {
      const i = Number(d.dataset.n);
      d.classList.toggle('is-seen', Progress.slideSeen(SLIDES[i].id));
      if (i === n) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  }
  window.updateProgressUI = updateProgressUI;

  // '#slide-3' -> {n:3, sub:null}; '#slide-3-g2' -> {n:3, sub:'g2'}; inválido -> portada
  function parseHash(hash) {
    const m = /^#slide-(\d+)(?:-([a-z0-9-]+))?$/.exec(hash);
    const n = m ? Number(m[1]) : 0;
    if (!m || n < 0 || n > last) return { n: 0, sub: null };
    return { n, sub: m[2] || null };
  }
  const parse = hash => parseHash(hash).n;

  let prevN = null;

  function show() {
    const { n, sub } = parseHash(location.hash);
    if (!/^#slide-\d+(-[a-z0-9-]+)?$/.test(location.hash) || Number(/\d+/.exec(location.hash)[0]) !== n) {
      history.replaceState(null, '', '#slide-' + n);
    }
    closeTermPopover(false);
    Progress.markSlide(SLIDES[n].id);
    const slideEl = renderSlide(SLIDES[n], n, sub);
    if (prevN !== null && prevN !== n) slideEl.dataset.dir = n > prevN ? 'next' : 'prev';
    prevN = n;
    deck.replaceChildren(slideEl);
    updateProgressUI();
    document.getElementById('counter').textContent = (n + 1) + ' / ' + SLIDES.length;
    document.getElementById('prev').disabled = n === 0;
    document.getElementById('next').disabled = n === last;
    document.body.dataset.slide = SLIDES[n].id;
  }

  function goTo(n, subId) {
    n = Math.max(0, Math.min(last, n));
    location.hash = '#slide-' + n + (subId ? '-' + subId : '');
  }

  deck.addEventListener('click', e => {
    const b = e.target.closest('button.sub');
    if (b) selectSubtopic(b.closest('.slide'), b.dataset.sub, { user: true });
  });
  document.getElementById('prev').addEventListener('click', () => goTo(parse(location.hash) - 1));
  document.getElementById('next').addEventListener('click', () => goTo(parse(location.hash) + 1));
  document.getElementById('toc').addEventListener('click', () => goTo(1));
  document.addEventListener('keydown', e => {
    if (document.activeElement && document.activeElement.matches('.sub')) return;
    if (e.key === 'ArrowRight') goTo(parse(location.hash) + 1);
    else if (e.key === 'ArrowLeft') goTo(parse(location.hash) - 1);
  });
  window.addEventListener('hashchange', show);
  show();
})();
