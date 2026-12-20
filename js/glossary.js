// Términos del glosario resaltados en el texto + ventana con su definición.
const TERM_SKIP = 'a, button, th, h1, h2, h3, .term';
let termPopFor = null;

function termRegex() {
  return new RegExp(GLOSSARY.map(g => '(' + g.re + ')').join('|'), 'g');
}

// Resalta la primera aparición de cada término dentro de root, sobre nodos de texto.
function highlightTerms(root) {
  const done = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (!node.parentElement || node.parentElement.closest(TERM_SKIP)) continue;
    const re = termRegex();
    const text = node.nodeValue;
    let last = 0, m, frag = null;
    while ((m = re.exec(text))) {
      const idx = m.slice(1).findIndex(x => x !== undefined);
      const g = GLOSSARY[idx];
      if (done.has(g.key)) continue;
      done.add(g.key);
      frag = frag || document.createDocumentFragment();
      frag.append(text.slice(last, m.index));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'term';
      b.dataset.term = g.key;
      b.setAttribute('aria-haspopup', 'dialog');
      b.textContent = m[0];
      frag.append(b);
      last = m.index + m[0].length;
    }
    if (frag) {
      frag.append(text.slice(last));
      node.replaceWith(frag);
    }
  }
}

function closeTermPopover(restoreFocus) {
  const pop = document.getElementById('term-pop');
  if (pop) pop.remove();
  if (termPopFor) {
    termPopFor.setAttribute('aria-expanded', 'false');
    if (restoreFocus && document.contains(termPopFor)) termPopFor.focus();
  }
  termPopFor = null;
}

function openTermPopover(btn) {
  closeTermPopover(false);
  const g = GLOSSARY.find(x => x.key === btn.dataset.term);
  const pop = document.createElement('div');
  pop.id = 'term-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', g.label);
  pop.innerHTML = '<strong class="term-pop-title"></strong><p></p>';
  pop.querySelector('strong').textContent = g.label;
  pop.querySelector('p').textContent = g.def;
  document.body.append(pop);
  const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  let left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
  let top = r.bottom + 8;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
  btn.setAttribute('aria-expanded', 'true');
  termPopFor = btn;
}

document.addEventListener('click', e => {
  const btn = e.target.closest('button.term');
  if (btn) {
    if (termPopFor === btn) closeTermPopover(false); else openTermPopover(btn);
  } else if (!e.target.closest('#term-pop')) {
    closeTermPopover(false);
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('term-pop')) closeTermPopover(true);
});
