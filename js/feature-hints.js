import * as THREE from 'three';
import { $, state } from './state.js';
import { editCam, orbit } from './scene.js';
import { addHint, isAway } from './hints.js';
import { TYPES } from './types.js';
import { keysHTML, navKeys } from './selection.js';
import { inputKind } from './mouse-detect.js';
import { viewMoving } from './views.js';
import { esc } from './left-panel.js';

/* =====================================================================
   ONE-TIME FEATURE HINTS — a bubble the first time the user opens or uses a feature that is not obvious.
   No tour: each waits for its own feature (only selecting a doll has two short steps, posture then details).
   Seen ones only come back through Show tips again.
   ===================================================================== */
const inScene = () => state.mode === 'compose' && !state.cameraView;
const shown = (sel) => { const el = $(sel); return el && !el.hidden && el.getBoundingClientRect().width > 0 ? el : null; };

/* ---------- View: right after the first orbit, how to slide and zoom ---------- */
let prev = null, turned = 0, orbitAt = -1e9, wheelAt = -1e9, upAt = -1e9, held = false, slid = 0, zoomed = 0;
addEventListener('pointerdown', () => { held = true; }, true);
addEventListener('pointerup', () => { held = false; upAt = performance.now(); }, true);
addEventListener('wheel', () => { wheelAt = performance.now(); }, { capture: true, passive: true });
const off = new THREE.Vector3();
function watchView() {
  requestAnimationFrame(watchView);
  const now = { off: off.copy(editCam.position).sub(orbit.target).clone(), target: orbit.target.clone() };
  const was = prev;
  prev = inScene() ? now : null;
  const t = performance.now(), user = held || t - upAt < 300 || t - wheelAt < 300;   // a fast drag can end before the view has moved
  if (!was || !prev || viewMoving() || !user) return;   // only what the user does: not the view buttons
  const zoom = Math.abs(Math.log(now.off.length() / was.off.length()));
  turned += now.off.angleTo(was.off);
  zoomed += zoom;
  if (zoom < 1e-5) slid += now.target.distanceTo(was.target);
  if (turned > 0.3 && orbitAt < 0) orbitAt = performance.now();
}
requestAnimationFrame(watchView);
const row = (what) => navKeys(inputKind() === 'pad').find(([, t]) => what.test(t));
let viewStart = null;
addHint({
  id: 'view', priority: 60,   // right after the orbit: it belongs to what was just done
  side: 'center',
  when: () => inScene() && orbitAt > 0 && (viewStart !== null || performance.now() - orbitAt < 4000),
  target: () => {
    const r = $('#viewport').getBoundingClientRect();
    if (viewStart === null) viewStart = { slid, zoomed };
    return new DOMRect(r.left + r.width / 2, r.bottom - 130, 0, 0);   // above the toolbar, out of the way of the scene's middle
  },
  title: 'More ways to look around',
  // the same keys and words as the Controls panel (selection.js), with "pan" said plainly
  text: () => {
    const line = ([keys, what]) => `${keysHTML(keys)} ${what.replace(/pan$/, 'slide the view').replace(/zoom$/, 'zoom in and out')}`;
    return `${line(row(/pan/))}<br>${line(row(/zoom/))}`;
  },
  done: () => viewStart && (slid - viewStart.slid > 0.5 || zoomed - viewStart.zoomed > 0.3),
});

/* ---------- Details: the first time an object's details show, beside its first empty * field ---------- */
// the whole row of that field, so the bubble sits beside the panel and not over the label; only while it can be seen
function emptyRequired() {
  const el = [...$('#context').querySelectorAll('[aria-required="true"]')].find((f) => !String(f.value ?? '').trim());
  const row = el?.closest('.field') || el;
  if (!row) return null;
  const r = row.getBoundingClientRect(), box = $('#sideBody').getBoundingClientRect();
  return r.height && r.top >= box.top && r.bottom <= box.bottom ? row : null;
}
/* ---------- Selecting a doll: two steps, Change posture (1 of 2) and then its details (2 of 2) ---------- */
const dollSelected = () => inScene() && state.selected?.kind === 'obj' && TYPES[state.selected.obj.type]?.poseable;
addHint({
  id: 'pose', priority: 55, side: 'left',
  when: () => dollSelected() && !!shown('#btnEditPosture'),
  target: () => shown('#btnEditPosture'),
  title: 'Change the posture',
  text: () => 'Make the doll sit, point or turn. Its posture is added to your prompt.',
  step: '1 of 2', next: true,
  done: () => state.mode === 'edit',
});
addHint({
  id: 'details', priority: 50, side: 'left',
  // with a doll it waits for step 1; any other object gets it on its own
  when: () => inScene() && state.selected?.kind === 'obj' && $('#side').dataset.tab === 'scene' && !!emptyRequired() && (!dollSelected() || isAway('pose')),
  target: emptyRequired,
  step: () => (dollSelected() ? '2 of 2' : ''), back: () => (dollSelected() ? 'pose' : null),
  title: () => `Describe <b>${esc(state.selected.obj.details.name)}</b>`,
  text: () => 'Details are added to your prompt, the more you fill in the better.',
  done: () => !!document.activeElement?.closest?.('#context'),   // started filling in the details
});

/* ---------- Camera: once there is something in the scene and nothing is selected ---------- */
addHint({
  id: 'camera', priority: 40, side: 'top',
  when: () => inScene() && !state.selected && state.objects.some((o) => !o.hidden) && !!shown('#inset'),
  target: () => shown('#inset'),
  title: 'Frame your image',
  text: () => 'The camera in your world decides how your image is framed. Move it, or click here to adjust it.',
  done: () => !!state.cameraView,
});

/* ---------- World tab: the first time it opens ---------- */
addHint({
  id: 'world', priority: 45, side: 'left',
  when: () => inScene() && $('#side').dataset.tab === 'env',
  target: () => $('#imageSection h2'),
  title: 'World details',
  text: () => 'In this tab you can decide the world, surroundings and style in your prompt.',
  done: () => !!document.activeElement?.closest?.('#imageSection'),   // started filling in the world
});

/* ---------- Posing: the first time edit mode opens, two steps: posing by hand (1 of 2), then with the webcam (2 of 2) ---------- */
// on screen: a box's corners, projected
const v = new THREE.Vector3(), box = new THREE.Box3();
function onScreen(obj) {
  box.setFromObject(obj);
  const r = $('#viewport').getBoundingClientRect();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(editCam);
    if (v.z > 1 || v.z < -1) return null;
    const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return new DOMRect(x0, y0, x1 - x0, y1 - y0);
}
// beside the doll (clear of its arms), at the height of its head
function besideDoll() {
  const o = state.editing, head = o?.root.getObjectByName('head');
  const doll = o && onScreen(o.root), h = head && onScreen(head);
  return doll && h ? new DOMRect(doll.left, h.top, doll.width, h.height) : null;
}
addHint({
  id: 'posing', priority: 70, side: 'left',
  when: () => state.mode === 'edit' && !state.cameraView,
  target: besideDoll,
  title: 'Pose the doll',
  text: () => 'Drag body parts or click the joints to pose the doll.',
  step: '1 of 2', next: true,
  done: () => !!state.joint,
});

/* ---------- Body tracking: the button, after posing by hand (2 of 2) ---------- */
addHint({
  id: 'body-tracking', priority: 65, side: 'left',
  when: () => state.mode === 'edit' && !state.cameraView && isAway('posing') && !!shown('#btnBodyTracking') && !shown('#bodyTrackingPreview'),
  step: '2 of 2', back: 'posing',
  target: () => shown('#btnBodyTracking'),
  title: 'Copy your own pose',
  text: () => 'Track your own body using your webcam to pose the doll.',
  done: () => !!shown('#bodyTrackingPreview'),
});

