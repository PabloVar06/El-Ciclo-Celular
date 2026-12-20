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

function selectSubtopic(slideEl, subId, opts = {}) {
  const slide = SLIDES.find(s => s.id === slideEl.dataset.id);
  const sub = slide.subtopics.find(t => t.id === subId);
  slideEl.querySelectorAll('button.sub').forEach(b => {
    const on = b.dataset.sub === subId;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  slideEl.querySelector('.panel').innerHTML = sub.html;
  if (opts.user) history.replaceState(null, '', '#slide-' + slideEl.dataset.n + '-' + subId);
}

function renderSlide(slide, index, subId) {
  const root = el('section', 'slide slide--' + slide.type);
  root.dataset.id = slide.id;
  root.dataset.n = index;

  if (slide.type === 'cover') {
    root.append(el('h1', 'cover-title', slide.title.toUpperCase()));
    root.append(el('p', 'cover-sub', slide.subtitle));
    root.append(renderFigure(slide.image));
    const go = el('a', 'btn', 'Comenzar');
    go.href = '#slide-1';
    root.append(go);
    return root;
  }

  root.append(el('h2', 'slide-title', slide.title));

  if (slide.type === 'index') {
    const ol = el('ol', 'toc');
    SLIDES.slice(2).forEach((s, i) => {
      const li = el('li');
      const a = el('a', '', s.title.replace(/^\d+\.\s*/, ''));
      a.href = '#slide-' + (i + 2);
      a.prepend(el('span', 'toc-n', (i + 1) + '. '));
      li.append(a);
      ol.append(li);
    });
    root.append(ol);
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
