(function () {
  const deck = document.getElementById('deck');
  const last = SLIDES.length - 1;

  function parse(hash) {
    const m = /^#slide-(\d+)$/.exec(hash);
    const n = m ? Number(m[1]) : 0;
    return n >= 0 && n <= last ? n : 0;
  }

  function show() {
    const n = parse(location.hash);
    if (location.hash !== '#slide-' + n) history.replaceState(null, '', '#slide-' + n);
    deck.replaceChildren(renderSlide(SLIDES[n], n));
    document.getElementById('counter').textContent = (n + 1) + ' / ' + SLIDES.length;
    document.getElementById('prev').disabled = n === 0;
    document.getElementById('next').disabled = n === last;
    document.body.dataset.slide = SLIDES[n].id;
  }

  function goTo(n) {
    n = Math.max(0, Math.min(last, n));
    location.hash = '#slide-' + n;
  }

  deck.addEventListener('click', e => {
    const b = e.target.closest('button.sub');
    if (b) selectSubtopic(b.closest('.slide'), b.dataset.sub);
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
