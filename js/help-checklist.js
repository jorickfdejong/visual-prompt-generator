import { $, state } from './state.js';
import { hasFlag, resetHints, setFlag } from './hints.js';
import { toast } from './clipboard.js';

/* =====================================================================
   GETTING STARTED — a checklist card above the ? button: add an object, then explore the camera and the World tab.
   A step ticks itself off the first time it is done or opened. When the last one is ticked the card shows a green check
   for a moment and then shrinks into the ? button; once everything is done it no longer shows when the app opens.
   × shrinks it into the ? button too; "Show checklist" in the ? panel brings it back out of it.
   The ? panel also has "Show tips again". Nothing depends on the list: a missed tick does no harm.
   Ticks stay once earned (hints.js flags).
   ===================================================================== */
const ITEMS = [
  ['added', 'Add an object', () => state.objects.length > 0],
  ['framed', 'Explore the camera'],   // set by hints.js on entering the camera view
  ['worldTab', 'Explore the World tab', () => $('#side').dataset.tab === 'env'],
];
const allDone = () => ITEMS.every(([f]) => hasFlag(f));
const HIDE_KEY = 'vpg.checklist.hidden';
let closed = false;
try { closed = localStorage.getItem(HIDE_KEY) === '1'; } catch { /* not remembered */ }
if (allDone()) closed = true;   // finished before: it stays away
let wasDone = allDone();        // only finishing it now puts it away by itself

const card = document.createElement('section');
card.id = 'startCard';
card.setAttribute('aria-labelledby', 'startTitle');
card.innerHTML = `<header><h3 id="startTitle">Getting started</h3><span class="startCount"></span>
  <button type="button" class="startClose" aria-label="Hide the checklist" title="Hide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
  <ul class="startList"></ul>`;
card.hidden = closed;
$('#help').prepend(card);

const DONE_PAUSE = 1600;   // ms the green check shows before the card goes
let leaving = 0;
function render() {
  for (const [flag, , check] of ITEMS) if (check?.()) setFlag(flag);
  const list = ITEMS.map(([flag, label]) => {
    const done = hasFlag(flag);
    return `<li data-flag="${flag}"${done ? ' class="done"' : ''}><i aria-hidden="true">${done ? '✓' : ''}</i><span>${label}</span><span class="hintLive">${done ? ' (done)' : ''}</span></li>`;
  }).join('');
  const ul = card.querySelector('.startList');
  if (ul.innerHTML !== list) ul.innerHTML = list;
  const count = ITEMS.filter(([f]) => hasFlag(f)).length;
  // all done: a green check in place of the count
  const all = count === ITEMS.length;
  const head = all ? '<b class="startDone" role="img" aria-label="All done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></b>' : `${count}/${ITEMS.length}`;
  const c = card.querySelector('.startCount');
  if (c.innerHTML !== head) c.innerHTML = head;
  // just finished: let the check be seen, then shrink into the ? button
  if (all && !wasDone) {
    wasDone = true;
    if (!closed) leaving = setTimeout(() => { if (!closed) setClosed(true); }, DONE_PAUSE);
  }

  // the ? panel: bring the list back, and show the tips again
  const box = $('#helpStart');
  if (!box) return;
  const html = `${closed ? '<button type="button" id="btnShowList">Show checklist</button>' : ''}<button type="button" id="btnTipsAgain">Show tips again</button>`;
  if (box.innerHTML !== html) box.innerHTML = html;
}

// shrink into the ? button, or grow back out of it
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function setClosed(c) {
  closed = c;
  if (c) light(null);   // a lit button would otherwise stay lit
  try { localStorage.setItem(HIDE_KEY, c ? '1' : '0'); } catch { /* not remembered */ }
  render();
  if (reduced()) { card.hidden = c; return; }
  card.hidden = false;
  card.classList.add('moving');
  card.classList.toggle('gone', !c);   // from where it is now…
  card.getBoundingClientRect();         // …start the change from there
  card.classList.toggle('gone', c);
  clearTimeout(settle);
  settle = setTimeout(() => { card.classList.remove('moving', 'gone'); card.hidden = closed; }, 320);   // the transition takes .28s
}
let settle = 0;
card.querySelector('.startClose').addEventListener('click', () => { setClosed(true); $('#btnHelp').focus(); });

$('#helpPanel').addEventListener('click', (e) => {
  if (e.target.id === 'btnTipsAgain') { resetHints(); toast('The tips will show again'); }
  if (e.target.id === 'btnShowList') { clearTimeout(leaving); $('#btnHelp').click(); setClosed(false); }
});
// the ? panel is drawn again on every mode or preset change (renderHelp in selection.js)
new MutationObserver(render).observe($('#helpPanel'), { childList: true, attributes: true, attributeFilter: ['hidden'] });
setInterval(render, 700);   // ticks off what the user did, wherever they did it
render();

/* ---------- hovering a step lights up the button it is about ---------- */
const seen = (el) => (el && el.getBoundingClientRect().width > 0 ? el : null);
const BUTTONS = {
  added: () => seen($('#btnAdd')),
  framed: () => seen($('#inset')),
  worldTab: () => seen($('#tabEnv')),
};
let lit = null;
function light(flag) {
  const el = flag ? BUTTONS[flag]?.() : null;
  if (el === lit) return;
  lit?.classList.remove('startLit');
  lit = el;
  lit?.classList.add('startLit');
}
card.addEventListener('pointerover', (e) => light(e.target.closest('li[data-flag]')?.dataset.flag));
card.addEventListener('pointerleave', () => light(null));
card.addEventListener('focusin', (e) => light(e.target.closest('li[data-flag]')?.dataset.flag));
card.addEventListener('focusout', () => light(null));
