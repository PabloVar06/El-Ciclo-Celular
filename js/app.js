(function () {
  const deck = document.getElementById('deck');
  const last = SLIDES.length - 1;

  // '#slide-3' -> {n:3, sub:null}; '#slide-3-g2' -> {n:3, sub:'g2'}; inválido -> portada
  function parseHash(hash) {
    const m = /^#slide-(\d+)(?:-([a-z0-9-]+))?$/.exec(hash);
    const n = m ? Number(m[1]) : 0;
    if (!m || n < 0 || n > last) return { n: 0, sub: null };
    return { n, sub: m[2] || null };
  }
  const parse = hash => parseHash(hash).n;

  function show() {
    const { n, sub } = parseHash(location.hash);
    if (!/^#slide-\d+(-[a-z0-9-]+)?$/.test(location.hash) || Number(/\d+/.exec(location.hash)[0]) !== n) {
      history.replaceState(null, '', '#slide-' + n);
    }
    deck.replaceChildren(renderSlide(SLIDES[n], n, sub));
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
