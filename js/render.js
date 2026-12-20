// renderSlide(slide, index) -> HTMLElement
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

function renderFigure(image) {
  const fig = el('figure', 'slide-img');
  const img = document.createElement('img');
  img.src = image.src;
  img.alt = image.alt;
  // El pie de figura toma el ancho real con que se dibuja la imagen.
  const fit = () => {
    fig.style.width = '';
    const w = img.getBoundingClientRect().width;
    if (w) fig.style.width = w + 'px';
  };
  img.addEventListener('load', () => {
    fit();
    if (window.ResizeObserver && fig.parentElement) new ResizeObserver(fit).observe(fig.parentElement);
  });
  img.addEventListener('error', () => {
    fig.classList.add('is-broken');
    img.remove();
    fig.prepend(el('span', 'alt-text', image.alt));
  });
  fig.append(img);
  if (image.caption) fig.append(el('figcaption', '', image.caption));
  return fig;
}

// '2/4', '✓' o null según lo visto de una diapositiva del índice
function tocProgress(slide) {
  if (slide.subtopics) {
    const n = Progress.subsSeen(slide.id), total = slide.subtopics.length;
    return n === 0 ? null : n >= total ? '✓' : n + '/' + total;
  }
  return Progress.slideSeen(slide.id) ? '✓' : null;
}

function selectSubtopic(slideEl, subId, opts = {}) {
  const slide = SLIDES.find(s => s.id === slideEl.dataset.id);
  const sub = slide.subtopics.find(t => t.id === subId);
  const prevBtn = slideEl.querySelector('button.sub[aria-selected="true"]');
  const prevIdx = prevBtn ? slide.subtopics.findIndex(t => t.id === prevBtn.dataset.sub) : -1;
  const newIdx = slide.subtopics.indexOf(sub);
  slideEl.querySelectorAll('button.sub').forEach(b => {
    const on = b.dataset.sub === subId;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  Progress.markSub(slide.id, subId);
  const sel = slideEl.querySelector('button.sub[data-sub="' + subId + '"]');
  if (sel) sel.classList.add('is-seen');
  closeTermPopover(false);
  const panelEl = slideEl.querySelector('.panel');
  panelEl.innerHTML = sub.html;
  highlightTerms(panelEl);
  panelEl.scrollTop = 0;
  if (sub.color) slideEl.style.setProperty('--phase', sub.color); else slideEl.style.removeProperty('--phase');
  if (prevIdx >= 0 && prevIdx !== newIdx) {
    // reinicia la animación del panel con la dirección del cambio
    panelEl.removeAttribute('data-dir');
    void panelEl.offsetWidth;
    panelEl.dataset.dir = newIdx > prevIdx ? 'next' : 'prev';
    panelEl.dataset.swap = String((Number(panelEl.dataset.swap) || 0) + 1);
  }
  if (opts.user) history.replaceState(null, '', '#slide-' + slideEl.dataset.n + '-' + subId);
}

function renderSlide(slide, index, subId) {
  const root = el('section', 'slide slide--' + slide.type);
  root.dataset.id = slide.id;
  root.dataset.n = index;

  if (slide.type === 'cover') {
    const text = el('div', 'cover-text');
    text.append(el('h1', 'cover-title', slide.title.toUpperCase()));
    text.append(el('p', 'cover-sub', slide.subtitle));
    const go = el('a', 'btn', 'Comenzar');
    go.href = '#slide-1';
    text.append(go);
    root.append(text, buildCycle());
    return root;
  }

  root.append(el('h2', 'slide-title', slide.title));

  if (slide.type === 'index') {
    const ol = el('ol', 'toc');
    SLIDES.slice(2).forEach((s, i) => {
      const li = el('li');
      const a = el('a', 'toc-link', s.title.replace(/^\d+\.\s*/, ''));
      a.href = '#slide-' + (i + 2);
      a.prepend(el('span', 'toc-n', (i + 1) + '. '));
      const prog = tocProgress(s);
      if (prog) {
        a.dataset.progress = prog;
        a.append(el('span', 'toc-badge' + (prog === '✓' ? ' is-done' : ''), prog));
      }
      li.append(a);
      ol.append(li);
    });
    root.append(ol);
    const reset = el('button', 'btn-ghost', 'Reiniciar progreso');
    reset.id = 'reset-progress';
    reset.type = 'button';
    reset.addEventListener('click', () => {
      Progress.reset();
      root.replaceWith(renderSlide(slide, index));
      if (window.updateProgressUI) window.updateProgressUI();
    });
    root.append(reset);
    return root;
  }

  if (slide.type === 'glossary' || slide.type === 'refs') {
    root.append(el('div', 'panel panel--solo', slide.html));
    return root;
  }

  // topic
  const hasConcept = !!slide.concept;
  if (!hasConcept) root.classList.add('slide--no-concept');

  const menu = el('nav', 'submenu');
  menu.setAttribute('role', 'tablist');
  menu.setAttribute('aria-label', 'Subtemas');
  slide.subtopics.forEach(t => {
    const b = el('button', 'sub', t.label);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.dataset.sub = t.id;
    if (Progress.subSeen(slide.id, t.id)) b.classList.add('is-seen');
    menu.append(b);
  });

  const panel = el('div', 'panel');
  panel.setAttribute('role', 'tabpanel');

  const colLeft = el('div', 'col-left');
  const colRight = el('div', 'col-right');
  const fig = slide.image ? renderFigure(slide.image) : null;
  if (hasConcept) {
    const aside = el('aside', 'concept', '<h3>Concepto</h3>');
    aside.append(el('p', '', slide.concept));
    highlightTerms(aside);
    colLeft.append(aside);
    if (fig) colLeft.append(fig);
    colRight.append(menu, panel);
  } else {
    colLeft.append(menu);
    if (fig) colLeft.append(fig);
    colRight.append(panel);
  }
  root.append(colLeft, colRight);
  menu.addEventListener('keydown', e => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const btns = [...menu.querySelectorAll('button.sub')];
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    let j;
    if (e.key in keys) j = (i + keys[e.key] + btns.length) % btns.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = btns.length - 1;
    else return;
    e.preventDefault();
    e.stopPropagation();
    selectSubtopic(root, btns[j].dataset.sub, { user: true });
    btns[j].focus();
  });
  const first = slide.subtopics.find(t => t.id === subId) || slide.subtopics[0];
  selectSubtopic(root, first.id);
  return root;
}
