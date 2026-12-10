import { state } from './state.js';
import { gizmoDragging, renderer, rc, tc } from './scene.js';
import { pickCompose, selObjs } from './selection.js';
import { shortcutKeys } from './shortcut-presets.js';

/* =====================================================================
   GIZMO TOOLTIPS — resting the pointer on a handle says what dragging it does:
   "Drag to move", "Drag to turn" or "Drag to scale", with the tool's shortcut (shortcut-presets.js).
   Resting on a selected object says "Drag to move".
   ===================================================================== */
const DELAY = 400;   // ms the pointer has to rest
const tip = document.createElement('div');
tip.id = 'gizmoTip';
tip.setAttribute('aria-hidden', 'true');   // the toolbar buttons say the same to screen readers
tip.hidden = true;
document.body.append(tip);

let at = null, restAt = 0, held = false, picked = undefined;
const canvas = renderer.domElement;
canvas.addEventListener('pointermove', (e) => {
  if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) < 3) return;
  at = { x: e.clientX, y: e.clientY, clientX: e.clientX, clientY: e.clientY };
  restAt = performance.now();
  picked = undefined;
  tip.hidden = true;
});
canvas.addEventListener('pointerleave', () => { at = null; tip.hidden = true; });
addEventListener('pointerdown', () => { held = true; tip.hidden = true; }, true);
addEventListener('pointerup', () => { held = false; restAt = performance.now(); }, true);

const keys = (action) => shortcutKeys(action).map((k) => `<kbd>${k}</kbd>`).join(' or ');
function text() {
  if (rc.object && rc.axis) return state.mode === 'edit' ? 'Drag to turn' : `Drag to turn ${keys('transform')}`;   // posing: the rings of a joint
  if (tc.object && tc.axis) return tc.mode === 'scale' ? `Drag to scale ${keys('scale')}` : `Drag to move ${keys('transform')}`;
  if (state.mode !== 'compose' || state.tool !== 'transform' || !selObjs().length) return '';
  if (picked === undefined) picked = pickCompose(at)?.obj || null;   // once per resting place: picking is not free
  return picked && selObjs().includes(picked) && !picked.locked ? 'Drag to move' : '';
}

function frame() {
  requestAnimationFrame(frame);
  if (!at || held || gizmoDragging() || state.cameraView || document.body.classList.contains('placing') || performance.now() - restAt < DELAY) { tip.hidden = true; return; }
  const t = text();
  if (!t) { tip.hidden = true; return; }
  if (tip.innerHTML !== t) tip.innerHTML = t;
  tip.style.transform = `translate(${Math.round(at.x + 14)}px, ${Math.round(at.y + 18)}px)`;
  tip.hidden = false;
}
requestAnimationFrame(frame);
