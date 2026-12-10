import { $, state } from './state.js';
import { gizmoDragging } from './scene.js';

/* =====================================================================
   HINTS — small speech bubbles next to the thing they explain (docs/onboarding-plan.md).
   At most one at a time: the hint with the highest priority whose `when()` is true.
   kind 'always': shows whenever `when()` is true (empty scene).
   kind 'once':   shows until Got it is clicked or `done()` is true (the user did what it explains); it never goes by itself.
                  × only hides it until the app is opened again. Out of its context it steps aside and comes back there.
                  Seen hints only come back through resetHints().
   Hidden while a window or menu is open, while placing or naming an object, and while dragging.
   ===================================================================== */
const SEEN_KEY = 'vpg.hints.seen', FLAG_KEY = 'vpg.hints.flags';

const load = (key) => { try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch { return new Set(); } };
const save = (key, set) => { try { localStorage.setItem(key, JSON.stringify([...set])); } catch { /* not remembered */ } };
const seen = load(SEEN_KEY), flags = load(FLAG_KEY);

// flags: things the user has done at least once (also used by the checklist in the ? panel)
export const hasFlag = (name) => flags.has(name);
export function setFlag(name) { if (!flags.has(name)) { flags.add(name); save(FLAG_KEY, flags); } }
// closed with ×: away until the app is opened again (not remembered)
const closed = new Set();
// put away for good (Got it, Next, done) or for now (×)
export const isAway = (id) => seen.has(id) || closed.has(id);
// "Show tips again": every once hint can show again
export function resetHints() {
  seen.clear(); save(SEEN_KEY, seen);
  closed.clear();
}

const hints = [];
export function addHint(h) { hints.push({ kind: 'once', priority: 0, side: 'right', ...h }); }

/* ---------- the bubble ---------- */
const bubble = document.createElement('div');
bubble.id = 'hintBubble';
bubble.setAttribute('aria-hidden', 'true');   // read out through the live region below
bubble.hidden = true;
const live = document.createElement('span');
live.className = 'hintLive';
live.setAttribute('role', 'status');
live.setAttribute('aria-live', 'polite');
document.body.append(bubble, live);

// × hides the hint for now: a once hint until the app is opened again, the empty-scene hint until the scene has something in it again.
// Got it puts a once hint away for good; Next (in a hint of a few steps) does too, so the next step can show.
// Back brings the step before it back (its `back` is that step's id).
// Mouse only (the bubble is read out through the live region).
const CLOSE = '<button type="button" class="hintClose" tabindex="-1" aria-hidden="true" title="Hide for now"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
const NEXT = '<button type="button" class="hintNext" tabindex="-1" aria-hidden="true">Next</button>';
const GOT = '<button type="button" class="hintNext hintGot" tabindex="-1" aria-hidden="true">Got it</button>';
const BACK = '<button type="button" class="hintNext hintBack" tabindex="-1" aria-hidden="true">Back</button>';
bubble.addEventListener('click', (e) => {
  const btn = e.target.closest('.hintClose, .hintNext');
  if (!btn || !cur) return;
  if (btn.classList.contains('hintBack')) {
    const prev = typeof cur.back === 'function' ? cur.back() : cur.back;
    if (prev) { seen.delete(prev); save(SEEN_KEY, seen); closed.delete(prev); }
  } else if (cur.kind !== 'once') cur.dismissed = true;
  else if (btn.classList.contains('hintClose')) closed.add(cur.id);
  else markSeen(cur);
  cur = null;
  bubble.hidden = true;
});

/* ---------- when hints wait ---------- */
// clicking and turning the view leave the hints on screen; dragging a move, turn or scale handle hides them
const open = (sel) => { const el = $(sel); return !!el && !el.hidden; };
export function busy() {
  return gizmoDragging() || !!$('#navAsk') || open('#exportModal') || open('#addDrop') || open('#fileDrop') || open('#helpPanel')
    || document.body.classList.contains('placing') || document.body.classList.contains('naming');
}
// a button's own tooltip is showing: a hint steps aside so it can be read, unless it has `overTips` (it stays; the toolbar tooltips wait, hints.css)
const tipShowing = () => !!document.querySelector('#toolStrip button:not(#btnAdd):hover, #btnHelp:hover, #viewBar button:hover');

function markSeen(h) {
  if (h.kind !== 'once' || seen.has(h.id)) return;
  seen.add(h.id); save(SEEN_KEY, seen);
}
const available = (h) => !(h.kind === 'once' && isAway(h.id));

/* ---------- choosing and placing ---------- */
let cur = null, html = '';
function pick() {
  if (busy()) return null;
  const tip = tipShowing();
  let best = null;
  for (const h of hints) {
    if (!available(h) || (best && h.priority <= best.priority) || (tip && !h.overTips)) continue;
    let on = false;
    try { on = !!h.when(); } catch { /* the part of the page it needs is not there */ }
    if (h.dismissed) { if (!on) h.dismissed = false; continue; }   // dismissed: back once it has stopped applying
    if (on) best = h;
  }
  return best;
}

function rectOf(t) {
  if (!t) return null;
  if (t instanceof DOMRect) return t;
  if (t.closest?.('[hidden]')) return null;
  const r = t.getBoundingClientRect();
  return r.width < 1 && r.height < 1 ? null : r;
}

const GAP = 12, M = 8;
function place(r, side) {
  const W = innerWidth, H = innerHeight, bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const at = {
    right: [r.right + GAP, cy - bh / 2], left: [r.left - GAP - bw, cy - bh / 2],
    bottom: [cx - bw / 2, r.bottom + GAP], top: [cx - bw / 2, r.top - GAP - bh], center: [cx - bw / 2, cy - bh / 2],
  };
  const fits = ([x, y]) => x >= M && y >= M && x + bw <= W - M && y + bh <= H - M;
  const order = { right: ['right', 'left', 'bottom', 'top'], left: ['left', 'right', 'bottom', 'top'], top: ['top', 'bottom', 'right', 'left'], bottom: ['bottom', 'top', 'right', 'left'], center: ['center'] }[side];
  const s = order.find((k) => fits(at[k])) || order[0];
  let [x, y] = at[s];
  x = Math.max(M, Math.min(W - bw - M, x));
  y = Math.max(M, Math.min(H - bh - M, y));
  bubble.dataset.side = s;
  // the little arrow points at the middle of the target, also when the bubble was pushed back on screen
  bubble.style.setProperty('--arrow', (s === 'left' || s === 'right' ? Math.max(14, Math.min(bh - 14, cy - y)) : Math.max(14, Math.min(bw - 14, cx - x))) + 'px');
  bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

function frame() {
  requestAnimationFrame(frame);
  remember();
  const h = pick();
  cur = h;
  if (cur?.kind === 'once') {
    let done = false;
    try { done = !!cur.done?.(); } catch { /* keep it */ }
    if (done) { markSeen(cur); cur = null; }
  }
  const r = cur && rectOf(cur.target());
  if (!r) { bubble.hidden = true; return; }
  // a short headline, at most two lines below it, and a × to put it away (contextual help: easy to read, easy to dismiss)
  const title = typeof cur.title === 'function' ? cur.title() : cur.title;
  // step: "1/2" when the hint is one of a few in a row; next: a Next button to the following one, else Got it (once hints)
  const step = typeof cur.step === 'function' ? cur.step() : cur.step;
  const back = typeof cur.back === 'function' ? cur.back() : cur.back;
  const btn = (back ? BACK : '') + (cur.next ? NEXT : cur.kind === 'once' ? GOT : '');
  const foot = step || btn ? `<span class="hintFoot">${step ? `<span class="hintStep">${step}</span>` : '<span></span>'}<span class="hintBtns">${btn}</span></span>` : '';
  const text = `${title ? `<strong class="hintTitle">${title}</strong>` : ''}<span class="hintText">${cur.text()}</span>${foot}${CLOSE}`;
  if (text !== html) {
    html = text;
    bubble.innerHTML = text;
    live.textContent = [...bubble.querySelectorAll('.hintTitle, .hintText, .hintStep')].map((el) => el.textContent.replace(/\.$/, '')).join('. ');
  }
  bubble.dataset.kind = cur.kind;
  bubble.dataset.id = cur.id;
  bubble.hidden = false;
  place(r, cur.side);
}
requestAnimationFrame(frame);

// things done at least once, for the hints that wait for them and the checklist
function remember() {
  if (state.cameraView) setFlag('framed');
}
