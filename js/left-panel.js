import * as THREE from 'three';
import { $, DEG, ENV_FIELDS, SKIN_TONES, state } from './state.js';
import { floor, orbit, scene } from './scene.js';
import { imageStore, pickImage, rgbHex, withPixels } from './images.js';
import { applyLight, applyRoom, PATTERNS } from './room.js';
import { shotCam } from './camera.js';
import { applyMannequinPose, POSES } from './mannequin.js';
import { buildImageCard, IMG_H } from './image-card.js';
import { TYPES } from './types.js';
import { nextName, uniqueName } from './objects.js';
import { enterEdit, exitEdit, placePivot, selectMany, selectObject, selObjs, setTool, toggleInSelection, updateModeBadge } from './selection.js';
import { camel } from './relations.js';
import { canStretch, scaleLimits, sideRange, sizeOf } from './stretch.js';
import { markDirty } from './prompt-panel.js';
import { detailCount, incompleteDetail, panelFields, typeWord } from './details.js';
import { objectIcon } from './object-icons.js';
import { bindGrouping, groupHTML, ungroupHTML } from './grouping.js';
import { syncCameraLock } from './camera-lock.js';

/* =====================================================================
   UI — LEFT PANEL
   ===================================================================== */
const REQ = `<span class="req" aria-hidden="true">*</span>`;   // behind the name of a field that must be filled in
export function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

export function renderObjectList() {
  const ul = $('#objectList');
  ul.innerHTML = '';
  $('#emptyHint').style.display = state.objects.length ? 'none' : 'block';
  $('#objCount').textContent = state.objects.length ? state.objects.length : '';
  $('#camRow').classList.toggle('selected', state.selected?.kind === 'camera');
  syncCameraLock();
  for (const o of state.objects) {
    const li = document.createElement('li');
    if (selObjs().includes(o)) li.classList.add('selected');
    if (o.hidden) li.classList.add('hidden-obj');
    if (o.locked) li.classList.add('locked-obj');
    li.dataset.obj = o.id;
    li.innerHTML = `${objectIcon(o)}<span class="nameCol"><span class="name" title="Double-click to rename">${esc(o.details.name)}</span><span class="detailCount" title="${detailCountTitle(o)}">${detailCount(o)}</span></span>
      <button class="icon eye" data-act="eye" title="${o.hidden ? 'Show' : 'Hide'}">${o.hidden ? '◌' : '👁'}</button>
      <button class="icon lock" data-act="lock" title="${o.locked ? 'Unlock' : 'Lock'}" aria-pressed="${!!o.locked}"></button>`;
    li.addEventListener('click', (e) => {
      const act = e.target.closest('button')?.dataset.act;
      // locked: stays visible but can't be clicked, moved or deleted in the scene; the list still selects it for its details
      if (act === 'lock') { o.locked = !o.locked; if (state.selected?.kind === 'multi') selectMany(state.selected.objs); else if (state.selected?.obj === o) selectObject(o); renderObjectList(); markDirty(); return; }
      if (act === 'eye') { o.hidden = !o.hidden; o.root.visible = !o.hidden; if (o.hidden && state.editing === o) exitEdit(); if (state.selected?.obj === o) selectObject(o); else if (state.selected?.kind === 'multi') selectMany(state.selected.objs); renderObjectList(); markDirty(); return; }
      // the first click redraws the list, so a double-click is seen here as a second click on the new row
      if (e.detail === 2 && e.target.closest('.name') && !e.shiftKey && !e.ctrlKey && !e.metaKey) { startRename(li, o); return; }
      if (e.target.closest('input')) return;   // clicks inside the name being typed
      if (state.mode === 'edit' && state.editing !== o) exitEdit();
      if (state.mode !== 'compose') return;
      if (e.shiftKey) selectRange(o, e.ctrlKey || e.metaKey);
      else { if (e.ctrlKey || e.metaKey) toggleInSelection(o); else selectObject(o); listAnchor = o; }
    });
    ul.appendChild(li);
  }
  updateDetailCounts();
}
// Shift-click selects every row from the last clicked one (the anchor) to this one; Ctrl+Shift adds that range to the selection
let listAnchor = null;
function selectRange(o, add) {
  const cur = selObjs();
  const anchor = state.objects.includes(listAnchor) && (cur.includes(listAnchor) || !cur.length) ? listAnchor : cur[cur.length - 1];
  if (!anchor) { selectObject(o); listAnchor = o; return; }
  const a = state.objects.indexOf(anchor), b = state.objects.indexOf(o);
  const range = state.objects.slice(Math.min(a, b), Math.max(a, b) + 1);
  selectMany(add ? [...cur, ...range] : range);
}
function detailCountTitle(o) {   // the badge shows only the number; this says what it means
  const n = detailCount(o);
  return n ? `${n} detail${n === 1 ? '' : 's'}` : 'No details';
}
// Refresh the "n details" pills in the object list without re-rendering it
export function updateDetailCounts() {
  document.querySelectorAll('#objectList li[data-obj]').forEach((li) => {
    const o = state.objects.find((x) => String(x.id) === li.dataset.obj);
    const pill = li.querySelector('.detailCount');
    if (o && pill) { const t = String(detailCount(o)); if (pill.textContent !== t) { pill.textContent = t; pill.title = detailCountTitle(o); } }
  });
}
export function startRename(li, o) {
  const span = li.querySelector('.name');
  const inp = document.createElement('input');
  inp.type = 'text'; inp.value = o.details.name;
  span.replaceWith(inp);
  inp.focus(); inp.select();
  const done = () => { setName(o, inp.value); renderObjectList(); renderContext(); };
  inp.addEventListener('blur', done);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { inp.value = o.details.name; inp.blur(); } e.stopPropagation(); });
}
export function setName(o, raw) {
  raw = raw.trim();
  if (raw === o.details.name || (o.details.name && !camel(raw))) return;   // never ends without a name
  const base = TYPES[o.type].baseName;
  const defaultName = new RegExp('^' + base + '\\d+$', 'i');
  o.details.subject = defaultName.test(raw) ? '' : raw.replace(/([a-z])([A-Z])/g, '$1 $2');
  const name = camel(raw) || (defaultName.test(o.details.name) ? o.details.name : nextName(base));
  o.details.name = uniqueName(name, o);
  updateModeBadge(); markDirty();
}

export function renderContext() {
  const el = $('#context');
  const editing = state.mode === 'edit';
  const side = $('#editSide');
  const sel = state.selected;
  const doll = sel?.kind === 'obj' && !sel.obj.hidden && TYPES[sel.obj.type].poseable ? sel.obj : null;
  side.hidden = !doll;
  $('#camSection').hidden = editing || sel?.kind !== 'camera';
  renderTools();
  const postureControls = $('#postureControls');
  if (doll) renderEditPanel(postureControls, doll); else postureControls.innerHTML = '';
  if (sel?.kind === 'camera') {
    el.innerHTML = `<p class="hint" style="margin-top:0">Move or rotate the camera with the gizmo or type exact values, or open <b>Camera view</b> to frame the shot by orbiting.</p>${transformHTML(sel)}`;
    bindTransformInputs(el);
    return;
  }
  const objs = selObjs();
  if (sel?.kind === 'multi') {
    const multi = multiDetails(objs);
    el.innerHTML = `<h2>${objs.length} objects selected</h2>
      <p class="hint" style="margin-top:0">${objs.map((o) => esc(o.details.name)).join(', ')}. The gizmo moves, rotates and scales them together. Ctrl-click to add or remove one, Shift-click to select a range.</p>${groupHTML(objs)}${transformHTML(sel)}${multi.html}`;
    multi.bind(el);
  } else if (sel?.kind === 'obj') {
    const o = sel.obj;
    el.innerHTML = `${o.type === 'group' ? ungroupHTML(o) : ''}${transformHTML(sel)}
      ${o.type === 'image' ? imagePanelHTML(o) : ''}
      ${detailsHTML(o, { showPosture: !doll })}`;
    if (o.type === 'image') bindImagePanel(el, o);
    bindDetails(el, o);
  } else {
    el.innerHTML = `<p class="hint" style="margin:0">Select the camera or an object in the scene list above. Shift + drag over empty space to select several objects.</p>`;
    return;
  }
  bindTransformInputs(el);
  bindGrouping(el);
}

/* Numeric transform fields for the selection.
   Position in metres (Y = up), rotation in degrees, scale as a factor.
   For several objects the position is the group's centre and moving it shifts them all. */
export function transformTarget(sel = state.selected) {
  if (!sel) return null;
  if (sel.kind === 'camera') return shotCam;
  if (sel.kind === 'obj') return sel.obj.root;
  return null;
}
export function groupCentre() {
  const c = new THREE.Vector3();
  const objs = selObjs();
  objs.forEach((o) => c.add(o.root.position));
  return objs.length ? c.divideScalar(objs.length) : c;
}
export function transformValues(sel = state.selected) {
  const t = transformTarget(sel);
  if (t) {
    const v = { px: t.position.x, py: t.position.y, pz: t.position.z, rx: t.rotation.x / DEG, ry: t.rotation.y / DEG, rz: t.rotation.z / DEG };
    if (sel.kind === 'obj') { v.s = sizeOf(sel.obj); if (canStretch(sel.obj)) { v.sx = t.scale.x; v.sy = t.scale.y; v.sz = t.scale.z; } }
    return v;
  }
  if (sel?.kind === 'multi') { const c = groupCentre(); return { px: c.x, py: c.y, pz: c.z, s: groupScale ? groupScale.f : 1 }; }
  return {};
}
let transformOpen = false;   // collapsed until opened, then as left
export function transformHTML(sel) {
  const v = transformValues(sel);
  // each field: axis letter inside (drag it sideways to scrub the value, like Figma) + the number
  const field = (k, ax, step) => `<label class="tfField"><span class="ax" data-scrub="${k}" title="Drag to adjust">${ax}</span><input type="number" data-tf="${k}" step="${step}" value="${fmtNum(v[k])}"></label>`;
  const trio = (p, step) => `<div class="tfRow">${field(p + 'x', 'X', step)}${field(p + 'y', 'Y', step)}${field(p + 'z', 'Z', step)}</div>`;
  const group = (label, unit, body) => `<div class="tfGroup"><div class="tfLabel">${label}<span class="unit">${unit}</span></div>${body}</div>`;
  let html = group(sel.kind === 'multi' ? 'Centre' : 'Position', 'm', trio('p', 0.05));
  if ('rx' in v) html += group('Rotation', '°', trio('r', 5));
  if ('sx' in v) html += group('Stretch', '× per side', trio('s', 0.05));
  if ('s' in v) html += group('Scale', '×', `<div class="tfRow">${field('s', '↔', 0.05)}</div>`);
  return `<details class="sec transform" ${transformOpen ? 'open' : ''}><summary><h2><span><span class="chev">▸</span> Transform</span></h2></summary>${(sel.kind === 'obj' && sel.obj.locked) || (sel.kind === 'camera' && state.cameraLocked) ? `<div class="tfLocked" inert title="Locked">${html}</div>` : html}</details>`;
}
export function fmtNum(n) { return n == null ? '' : String(+(+n).toFixed(3)); }
export function bindTransformInputs(el) {
  el.querySelector('details.transform')?.addEventListener('toggle', (e) => { if (e.target.isConnected) transformOpen = e.target.open; });
  el.querySelectorAll('[data-tf]').forEach((inp) => {
    inp.addEventListener('change', () => applyTransformInput(inp.dataset.tf, parseFloat(inp.value)));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { syncTransformInputs(); inp.blur(); } });
  });
  // drag the axis letter left/right to change the value (one step per 4 px; Shift = 10x finer)
  el.querySelectorAll('[data-scrub]').forEach((ax) => {
    ax.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || document.body.classList.contains('scrubbing')) return;
      e.preventDefault();   // no text selection / focus change while dragging
      const k = ax.dataset.scrub;
      const inp = el.querySelector(`[data-tf="${k}"]`);
      if (!inp) return;
      const act = document.activeElement;
      if (act && act !== document.body && act.matches?.('[data-tf]')) act.blur();   // commit any typed value first
      const step = parseFloat(inp.step) || 1;
      const start = k === 's' && state.selected?.kind === 'multi' ? 1 : (transformValues()[k] ?? (parseFloat(inp.value) || 0));
      const x0 = e.clientX, pid = e.pointerId;
      let moved = false, last = null, done = false;
      if (k === 's') beginGroupScale();
      try { ax.setPointerCapture(pid); } catch { /* not capturable: the move listeners below still work while the pointer is over the letter */ }
      document.body.classList.add('scrubbing');
      const move = (ev) => {
        if (ev.pointerId !== pid) return;
        const fine = ev.shiftKey ? 0.1 : 1;
        const n = start + Math.round((ev.clientX - x0) / 4) * step * fine;
        if (n === last) return;
        if (Math.abs(ev.clientX - x0) > 3) moved = true;
        last = n;
        applyTransformInput(k, +n.toFixed(4));
      };
      const end = () => {
        if (done) return;
        done = true;
        ax.removeEventListener('pointermove', move);
        for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) ax.removeEventListener(t, end);
        try { if (ax.hasPointerCapture(pid)) ax.releasePointerCapture(pid); } catch { /* already released */ }
        if (moved && last != null) applyTransformInput(k, +last.toFixed(4));   // commit the final value
        if (k === 's') endGroupScale();
        document.body.classList.remove('scrubbing');
        ax._dragged = moved;   // swallows the click that follows a drag, so the label does not focus the field
        syncTransformInputs();
      };
      ax.addEventListener('pointermove', move);
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) ax.addEventListener(t, end);
    });
    // a plain click on the letter focuses the field (label default); a click that ends a drag does not
    ax.addEventListener('click', (e) => { if (ax._dragged) { e.preventDefault(); ax._dragged = false; } });
  });
}
// Multi-selection scale: a factor relative to the sizes at the start (shown as 1, reset to 1 afterwards)
let groupScale = null;   // { centre, items: [{ o, p, s }], lo, hi, f } while a relative scale is in progress
export function beginGroupScale() {
  if (groupScale || state.selected?.kind !== 'multi') return;
  const objs = selObjs();
  let lo = 0, hi = Infinity;
  const items = objs.map((o) => { const s = o.root.scale.clone(), [a, b] = scaleLimits(o); lo = Math.max(lo, a); hi = Math.min(hi, b); return { o, p: o.root.position.clone(), s }; });
  groupScale = { centre: groupCentre(), items, lo, hi, f: 1 };
}
export function endGroupScale() {
  if (!groupScale) return;
  groupScale = null;
  placePivot();
  syncTransformInputs();
}
export function applyTransformInput(k, n) {
  const sel = state.selected;
  if (!sel || !Number.isFinite(n)) { syncTransformInputs(); return; }
  const axis = k[1];
  const t = transformTarget(sel);
  if (t) {
    if (k === 's') t.scale.multiplyScalar(THREE.MathUtils.clamp(n / sizeOf(sel.obj), ...scaleLimits(sel.obj)));
    else if (k[0] === 's') t.scale[axis] = THREE.MathUtils.clamp(n, ...sideRange(sel.obj));
    else if (k[0] === 'p') t.position[axis] = n;
    else t.rotation[axis] = n * DEG;
    t.updateMatrixWorld(true);
  } else if (sel.kind === 'multi' && k === 's') {
    const typed = !groupScale;
    beginGroupScale();
    const g = groupScale;
    if (g) {
      const f = THREE.MathUtils.clamp(n, g.lo, g.hi);
      g.f = f;
      for (const { o, p, s } of g.items) {
        o.root.position.copy(g.centre).addScaledVector(p.clone().sub(g.centre), f);
        o.root.scale.copy(s).multiplyScalar(f);
        o.root.updateMatrixWorld(true);
      }
      placePivot();
    }
    if (typed) { groupScale = null; placePivot(); }
  } else if (sel.kind === 'multi' && k[0] === 'p') {
    const d = n - groupCentre()[axis];
    selObjs().forEach((o) => { o.root.position[axis] += d; });
    if (groupScale) groupScale.items.forEach((it) => { it.p[axis] += d; });
    if (groupScale) groupScale.centre[axis] += d;
    placePivot();
  }
  markDirty();
  syncTransformInputs();
}
// keep the fields in step while the gizmo drags (skip the one being typed in, but not while scrubbing)
export function syncTransformInputs() {
  const fields = document.querySelectorAll('#context [data-tf]');
  if (!fields.length) return;
  const v = transformValues();
  const scrubbing = document.body.classList.contains('scrubbing');
  fields.forEach((inp) => { if (scrubbing || inp !== document.activeElement) inp.value = fmtNum(v[inp.dataset.tf]); });
  const sizeEl = $('#imgSize');
  if (sizeEl && state.selected?.obj?.type === 'image') sizeEl.textContent = imageSizeText(state.selected.obj);
}
// Left tool strip state (Move / Rotate / Scale)
export function renderTools() {
  // left tool strip: always visible in compose mode
  document.querySelectorAll('#toolStrip [data-tool]').forEach((b) => {
    b.classList.toggle('active', state.tool === b.dataset.tool);
    b.setAttribute('aria-pressed', state.tool === b.dataset.tool);
    b.disabled = b.dataset.tool === 'scale' && state.selected?.kind === 'camera';
  });
}
document.querySelectorAll('#toolStrip [data-tool]').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });

// Environment settings: labels, room dimensions, lighting and walls

export function renderWorldPanel() {
  const R = state.settings.room, W = R.walls;
  const wallOptions = Object.entries(PATTERNS.walls).map(([k, p]) => `<option value="${k}" ${k === W.pattern ? 'selected' : ''}>${p.label}</option>`).join('');
  const wallImageRow = W.pattern !== 'image' ? '' : `<div class="field"><label></label><div class="row" style="flex-wrap:nowrap">
      <span class="hint" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(imageStore[W.imageId]?.name || 'no image')}</span>
      <button id="replaceWallImage">Replace…</button></div></div>`;
  const num = (k, v) => `<input type="number" data-wnum="${k}" min="0.5" max="40" step="0.5" value="${v}">`;
  const el = $('#worldSection');
  $('#envDetails').innerHTML = ENV_FIELDS.map((f) => `<div class="field"><label>${f.label}${f.optional ? "" : REQ}</label><input type="text" ${f.optional ? "" : `aria-required="true"`} data-env="${f.key}" value="${esc(state.environment[f.key] || '')}" placeholder="${esc(f.placeholder || '')}"></div>`).join('');
  el.innerHTML = `<h2>Room</h2>
    <div class="field"><label>Size (m)</label><div class="tfRow">
      <label class="tfField" title="Width (X): floor and back wall"><span class="ax" data-wscrub="width" title="Drag to adjust">W</span>${num('width', W.width)}</label>
      <label class="tfField" title="Depth (Z): floor and side walls"><span class="ax" data-wscrub="depth" title="Drag to adjust">D</span>${num('depth', W.depth)}</label>
      <label class="tfField" title="Wall height"><span class="ax" data-wscrub="height" title="Drag to adjust">H</span>${num('height', W.height)}</label>
    </div></div>
    <h3 class="sub">Light</h3>
    <div class="field"><label for="lightDir">Direction</label><div class="row" style="flex-wrap:nowrap"><input type="range" id="lightDir" min="0" max="360" step="1" value="${R.light.direction}" title="Turn the light around the scene"><span id="lightDirVal" style="width:38px;text-align:right">${Math.round(R.light.direction)}°</span></div></div>
    <div class="field"><label>Shadows</label><label class="checkRow"><input type="checkbox" id="lightShadows" ${R.light.shadows !== false ? 'checked' : ''}> Cast shadows</label></div>
    <h3 class="sub">Walls</h3>
    <div class="field"><label>Show</label><div class="row">
      ${['back', 'left', 'right'].map((k) => `<label class="checkRow"><input type="checkbox" data-wall="${k}" ${W[k] ? 'checked' : ''}> ${k[0].toUpperCase() + k.slice(1)}</label>`).join('')}
    </div></div>
    <div class="field"><label for="wallLook">Look</label><select id="wallLook">${wallOptions}</select></div>
    ${wallImageRow}
    <p class="hint" style="margin:4px 0 0">The floor and walls share the same size. The back wall stands at −Z, behind the default camera view. Walls disappear when you orbit behind them.</p>`;
  const changed = (rerender) => { applyRoom(); markDirty(); if (rerender) renderWorldPanel(); };
  el.querySelector('#lightDir').addEventListener('input', (e) => {
    R.light.direction = +e.target.value;
    el.querySelector('#lightDirVal').textContent = `${e.target.value}°`;
    applyLight(); markDirty();
  });
  el.querySelector('#lightShadows').addEventListener('change', (e) => { R.light.shadows = e.target.checked; applyLight(); markDirty(); });
  $('#envDetails').querySelectorAll('[data-env]').forEach((inp) => inp.addEventListener('input', () => { state.environment[inp.dataset.env] = inp.value; markDirty(); }));
  el.querySelectorAll('[data-wall]').forEach((inp) => inp.addEventListener('change', () => { W[inp.dataset.wall] = inp.checked; changed(false); }));
  el.querySelectorAll('[data-wnum]').forEach((inp) => inp.addEventListener('change', () => {
    const v = parseFloat(inp.value);
    if (Number.isFinite(v)) W[inp.dataset.wnum] = THREE.MathUtils.clamp(v, 0.5, 40);
    inp.value = W[inp.dataset.wnum];
    changed(false);
  }));
  // drag the W / D / H letter sideways to change the size (0.5 m per 4 px; Shift = 0.05 m steps), like the transform fields
  el.querySelectorAll('[data-wscrub]').forEach((ax) => {
    ax.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const k = ax.dataset.wscrub, inp = el.querySelector(`[data-wnum="${k}"]`);
      const start = +W[k] || 0, x0 = e.clientX;
      ax.setPointerCapture(e.pointerId);
      document.body.classList.add('scrubbing');
      const move = (ev) => {
        const step = ev.shiftKey ? 0.05 : 0.5;
        const v = THREE.MathUtils.clamp(+(start + Math.round((ev.clientX - x0) / 4) * step).toFixed(2), 0.5, 40);
        if (v === W[k]) return;
        W[k] = v;
        inp.value = v;
        changed(false);
      };
      const up = () => { ax.removeEventListener('pointermove', move); document.body.classList.remove('scrubbing'); };
      ax.addEventListener('pointermove', move);
      ax.addEventListener('pointerup', up, { once: true });
      ax.addEventListener('pointercancel', up, { once: true });
    });
  });
  const showWall = () => { if (!W.back && !W.left && !W.right) W.back = true; };
  const chooseWallImage = async () => {
    const id = await pickImage();
    if (id) { W.pattern = 'image'; W.imageId = id; showWall(); }
    changed(true);
  };
  el.querySelector('#wallLook').addEventListener('change', (e) => {
    if (e.target.value === 'image' && !imageStore[W.imageId]) { chooseWallImage(); return; }
    W.pattern = e.target.value;
    showWall();
    changed(true);
  });
  el.querySelector('#replaceWallImage')?.addEventListener('click', chooseWallImage);
}

// Image card: the picture, its stand and its real size
export function imageSizeText(o) {
  const e = imageStore[o.imageId], s = o.root.scale;
  const h = IMG_H * s.y, w = IMG_H * s.x * (e ? e.w / e.h : 1);
  return `${w.toFixed(2)} × ${h.toFixed(2)} m`;
}
export function imagePanelHTML(o) {
  const e = imageStore[o.imageId], c = o.cutout;
  const src = c.on && o._cut?.url ? o._cut.url : e?.src;
  return `<h2 style="margin-top:14px">Image</h2>
    <div class="imgCard${c.on ? ' picking' : ''}">
      ${e ? `<img id="imgPreview" data-obj="${o.id}" src="${src}" alt="" ${c.on ? 'title="Click to pick the background colour"' : ''}>` : '<div class="imgMissing">Image missing</div>'}
      <div class="imgMeta"><div class="imgName" title="${esc(e?.name || '')}">${esc(e?.name || 'No image')}</div>
        <div class="hint">${e ? `${e.w} × ${e.h} px · ` : ''}<span id="imgSize">${imageSizeText(o)}</span></div>
        <button id="btnReplaceImg">Replace image…</button></div>
    </div>
    <label class="checkRow"><input type="checkbox" id="hideStand" ${o.hideStand ? 'checked' : ''}> Hide stand <span class="hint">(the picture stays where it is)</span></label>
    ${e ? `<label class="checkRow" style="margin-top:6px"><input type="checkbox" id="cutOn" ${c.on ? 'checked' : ''}> Remove background <span class="hint">(by colour)</span></label>` : ''}
    ${e && c.on ? `<div class="cutOpts">
      <div class="field"><label>Background colour <span class="hint">— or click the picture</span></label><input type="color" id="cutColor" value="${c.color}"></div>
      <div class="field"><label>Tolerance</label><div class="row" style="flex-wrap:nowrap"><input type="range" id="cutTol" min="0" max="100" step="1" value="${c.tol}"><span id="cutTolV" style="width:38px;text-align:right">${c.tol}</span></div></div>
      <label class="checkRow"><input type="checkbox" id="cutEdges" ${c.edges ? 'checked' : ''}> Only from the edges <span class="hint">(keeps matching colours inside the picture)</span></label>
    </div>` : ''}`;
}
export function bindImagePanel(el, o) {
  const c = o.cutout;
  let cutTimer;
  const recut = (delay = 0) => { clearTimeout(cutTimer); cutTimer = setTimeout(() => { buildImageCard(o); markDirty(); }, delay); };
  el.querySelector('#cutOn')?.addEventListener('change', (e) => {
    c.on = e.target.checked;
    if (c.on && !c.picked) {
      // first time: preset the colour to the top-left pixel, shown and changeable in the panel
      withPixels(o.imageId, (p) => {
        c.color = rgbHex(p.data[0], p.data[1], p.data[2]);
        buildImageCard(o); markDirty(); renderContext();
      });
    }
    buildImageCard(o); markDirty(); renderContext();
  });
  el.querySelector('#cutColor')?.addEventListener('input', (e) => { c.color = e.target.value; c.picked = true; recut(80); });
  el.querySelector('#cutTol')?.addEventListener('input', (e) => { c.tol = +e.target.value; el.querySelector('#cutTolV').textContent = c.tol; recut(80); });
  el.querySelector('#cutEdges')?.addEventListener('change', (e) => { c.edges = e.target.checked; recut(); });
  // eyedropper: click the preview to take the colour of the original pixel under the cursor
  const prev = el.querySelector('#imgPreview');
  if (prev && c.on) prev.addEventListener('click', (ev) => {
    const r = prev.getBoundingClientRect(), img = imageStore[o.imageId];
    const k = Math.min(r.width / img.w, r.height / img.h);
    const x = Math.floor((ev.clientX - r.left - (r.width - img.w * k) / 2) / k);
    const y = Math.floor((ev.clientY - r.top - (r.height - img.h * k) / 2) / k);
    if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
    withPixels(o.imageId, (p) => {
      const i = (y * img.w + x) * 4;
      c.color = rgbHex(p.data[i], p.data[i + 1], p.data[i + 2]); c.picked = true;
      el.querySelector('#cutColor').value = c.color;
      recut();
    });
  });
  el.querySelector('#hideStand').addEventListener('change', (e) => {
    o.hideStand = e.target.checked;
    buildImageCard(o);
    markDirty();
  });
  el.querySelector('#btnReplaceImg').onclick = async () => {
    const id = await pickImage();
    if (!id) return;
    o.imageId = id;
    if (o.cutout.on) {
      // a new picture probably has a different background: sample its corner again
      o.cutout.picked = false;
      withPixels(id, (p) => { o.cutout.color = rgbHex(p.data[0], p.data[1], p.data[2]); buildImageCard(o); markDirty(); renderContext(); });
    }
    buildImageCard(o);
    markDirty(); renderContext();
  };
}

const QUICK_POSES = ['Sit', 'Walk'];   // applied with a button while posing
const DETAIL_POSES = ['Stand', 'Sit', 'Walk', 'Point'];   // T-pose is left out of the choices (mannequin.js keeps it, so older scenes still load)
const postureLabel = (name) => name === 'Stand' ? 'default' : name;
function posturePreset(o) {
  if (o.details.customPosture) return 'Custom';
  if (!o.details.pose) return 'Stand';
  return DETAIL_POSES.find((name) => POSES[name].label === o.details.pose) || 'Custom';
}

function postureOptions(choices, selected) {
  return choices.map((name) => `<label class="checkRow"><input type="radio" name="posturePreset" value="${name}" ${name === selected ? 'checked' : ''}>${postureLabel(name)}</label>`).join('');
}

export function markCustomPosture(doll) {
  doll.details.customPosture = true;
  doll.details.pose = 'custom posture';
  if (state.editing === doll) {
    const custom = $('#postureControls input[value="Custom"]');
    if (custom) custom.checked = true;
    const value = $('#postureControls .postureValue');
    if (value && value.textContent !== 'Custom') value.textContent = 'Custom';
  }
}

// Details of one object. Fields come from the object's type.
export function detailsHTML(o, { showPosture = true } = {}) {
  const d = o.details;
  const fields = panelFields(o).filter((f) => !f.asNoun).map((f) => {
    if (f.key === 'pose') return showPosture ? `<div class="field"><span>Posture</span><span class="postureValue hint">${postureLabel(posturePreset(o))}</span></div>` : '';
    if (f.type === 'select') return `<div class="field"><label>${f.label}</label><select data-k="${f.key}">${f.options.map((v) => `<option value="${v}" ${d[f.key] === v ? 'selected' : ''}>${v || '—'}</option>`).join('')}</select></div>`;
    if (f.type === 'skin') return `<div class="field"><label>${f.label}</label><div><input type="text" data-k="skin" value="${esc(d.skin)}" placeholder="e.g. olive">
      <div class="swatches">${SKIN_TONES.map(([n, c]) => `<button class="swatch ${d.skin === n ? 'on' : ''}" data-skin="${n}" title="${n}" style="background:${c}"></button>`).join('')}</div></div></div>`;
    return `<div class="field"><label>${f.label}${f.required ? REQ : ''}</label><input type="text" ${f.required ? 'aria-required="true"' : ''} data-k="${f.key}" value="${esc(d[f.key])}" placeholder="${f.placeholder || ''}"></div>`;
  }).join('');
  const custom = d.custom.map((c, i) => `<div class="customItem" data-i="${i}"><div class="customRow"><input type="text" data-ck="${i}" value="${esc(c.key)}" placeholder="detail (e.g. glasses)"><input type="text" data-cv="${i}" value="${esc(c.value)}" placeholder="value (e.g. round)"><button class="icon danger" data-crm="${i}">✕</button></div></div>`).join('');
  return `${detailsHead()}
    <div class="field"><label for="objKind">Object type</label><input type="text" id="objKind" readonly value="${esc(typeWord(o)[0].toUpperCase() + typeWord(o).slice(1))}" aria-describedby="objKindTip"><span id="objKindTip" role="tooltip">The object type can't be changed</span></div>
    <div class="field"><label for="objName">Name${REQ}</label><input aria-required="true" type="text" id="objName" value="${esc(d.name)}"></div>
    ${fields}
    <div style="margin-top:4px">${d.custom.length ? CUSTOM_HEAD : ''}${custom}</div>
    <button id="btnAddDetail">+ Add your own detail</button>`;
}
const detailsHead = () => `<h2 style="margin-top:14px">Details</h2>
    <p class="hint detailsHint">Anything you fill in is added to the prompt. Fields marked <span class="req" aria-hidden="true">*</span> are required.</p>`;
const CUSTOM_HEAD = '<div class="customHead"><span>Detail</span><span>Value</span><span class="gap">✕</span></div>';

/* Error handling for custom detail rows (shared by one object and several).
   status(i) -> { k, v }: is the name / value of row i empty (judged on the real entries).
   `fresh` = index of a row that was just added (no error until focus leaves it).
   Returns a function that reveals the error of row i and focuses its empty field. */
let freshEntry = null;   // custom entry added by the last "+ Add your own detail" click
function wireRowErrors(el, status, fresh) {
  const refresh = (item) => {
    const { k, v } = status(+item.dataset.i), bad = k || v;
    const [ki, vi] = item.querySelectorAll('.customRow input');
    for (const [inp, on] of [[ki, k], [vi, v]]) {
      inp.classList.toggle('invalid', on);
      if (on) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
    }
    let p = item.querySelector('.fieldError');
    if (!bad) { p?.remove(); return; }
    if (!p) { p = document.createElement('p'); p.className = 'fieldError'; p.setAttribute('role', 'alert'); item.appendChild(p); }
    const msg = k && v ? 'Fill in both fields, or remove this detail with ✕.' : v ? 'Fill in the value, or remove this detail with ✕.' : 'Fill in the detail name, or remove this detail with ✕.';
    if (p.textContent !== msg) p.textContent = msg;
  };
  el.querySelectorAll('.customItem').forEach((item) => {
    if (+item.dataset.i !== fresh) { const { k, v } = status(+item.dataset.i); if (k || v) { item.dataset.touched = '1'; refresh(item); } }
    item.addEventListener('input', () => { if (item.dataset.touched) refresh(item); });   // clears (or updates) live while typing
    item.addEventListener('focusout', (e) => {
      const to = e.relatedTarget;
      if (to && item.contains(to)) return;
      if (to?.closest?.('[data-crm],[data-mcrm],#btnAddDetail')) return;   // let that click land; it handles errors itself
      item.dataset.touched = '1'; refresh(item);
    });
  });
  return (i) => {
    const item = el.querySelector(`.customItem[data-i="${i}"]`);
    if (!item) return;
    item.dataset.touched = '1'; refresh(item);
    const { k } = status(i);
    item.querySelector(k ? '.customRow input:first-child' : '.customRow input:nth-child(2)')?.focus();
  };
}
export function bindDetails(el, o) {
  const d = o.details;
  const nameInput = el.querySelector('#objName');
  const applyName = () => {
    setName(o, nameInput.value);
    nameInput.value = d.name;
    const rowName = $('#objectList').querySelector(`li[data-obj="${CSS.escape(o.id)}"] .name`);
    if (rowName) rowName.textContent = d.name;
    const postureName = $('#postureDollName');
    if (postureName) postureName.textContent = d.name;
    updateDetailCounts();
  };
  nameInput.addEventListener('change', applyName);
  nameInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    applyName();
    nameInput.blur();
  });
  const fresh = d.custom.indexOf(freshEntry);
  freshEntry = null;
  const reveal = wireRowErrors(el, (i) => ({ k: !d.custom[i].key.trim(), v: !d.custom[i].value.trim() }), fresh);
  el.querySelectorAll('[data-k]').forEach((inp) => {
    inp.addEventListener('input', () => {
      d[inp.dataset.k] = inp.value;
      if (inp.dataset.k === 'skin') el.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('on', s.dataset.skin === inp.value));
      markDirty(); updateDetailCounts();
    });
  });
  el.querySelectorAll('[data-skin]').forEach((b) => { b.onclick = () => { d.skin = d.skin === b.dataset.skin ? '' : b.dataset.skin; markDirty(); renderContext(); }; });
  el.querySelectorAll('[data-ck]').forEach((inp) => inp.addEventListener('input', () => { d.custom[+inp.dataset.ck].key = inp.value; markDirty(); updateDetailCounts(); }));
  el.querySelectorAll('[data-cv]').forEach((inp) => inp.addEventListener('input', () => { d.custom[+inp.dataset.cv].value = inp.value; markDirty(); updateDetailCounts(); }));
  el.querySelectorAll('[data-crm]').forEach((b) => { b.onclick = () => { d.custom.splice(+b.dataset.crm, 1); markDirty(); renderContext(); }; });
  el.querySelector('#btnAddDetail').onclick = () => {
    const bad = d.custom.findIndex(incompleteDetail);
    if (bad >= 0) { reveal(bad); return; }   // finish the open row first
    const e = { key: '', value: '' };
    d.custom.push(e); freshEntry = e;
    renderContext(); el.querySelector(`[data-ck="${d.custom.length - 1}"]`)?.focus();
  };
  updateDetailCounts();
}

// Details of several objects at once. Fields = those every selected object's type has; "Mixed" where values differ.
let multiFocusEntry = null;   // custom entry to focus after the next render
export function multiDetails(objs) {
  const defs = panelFields(objs[0]).filter((f) => !f.asNoun && objs.every((o) => (TYPES[o.type].fields || []).some((g) => g.key === f.key)));
  const val = (o, k) => o.details[k] ?? '';
  const fields = defs.map((f) => {
    const vals = objs.map((o) => val(o, f.key)), same = vals.every((v) => v === vals[0]), cur = same ? vals[0] : '';
    if (f.key === 'pose') return `<fieldset class="postureChoices"><legend>Posture</legend>${postureOptions(DETAIL_POSES, same ? posturePreset(objs[0]) : '')}<button type="button" id="applyGroupPosture">Submit</button></fieldset>`;
    if (f.type === 'select') return `<div class="field"><label>${f.label}</label><select data-mk="${f.key}">${same ? '' : '<option value="__mixed" disabled selected>Mixed</option>'}${f.options.map((v) => `<option value="${v}" ${same && cur === v ? 'selected' : ''}>${v || '—'}</option>`).join('')}</select></div>`;
    if (f.type === 'skin') return `<div class="field"><label>${f.label}</label><div><input type="text" data-mk="skin" value="${esc(cur)}" placeholder="${same ? 'e.g. olive' : 'Mixed'}">
      <div class="swatches">${SKIN_TONES.map(([n, c]) => `<button class="swatch ${same && cur === n ? 'on' : ''}" data-mskin="${n}" title="${n}" style="background:${c}"></button>`).join('')}</div></div></div>`;
    return `<div class="field"><label>${f.label}${f.required ? REQ : ''}</label><input type="text" ${f.required ? 'aria-required="true"' : ''} data-mk="${f.key}" value="${esc(cur)}" placeholder="${same ? (f.placeholder || '') : 'Mixed'}"></div>`;
  }).join('');
  // custom rows: named details match across objects by trimmed lower-case key; blank ones by order within each object.
  // Each row keeps the real entries it edits, so typing never has to re-match or re-render.
  const groups = new Map();
  for (const o of objs) {
    for (const c of o.details.custom) {
      const base = (c.key || '').trim().toLowerCase();
      let k = base, n = 0;
      while (groups.get(k)?.has(o)) k = base + '\u0000' + (++n);
      if (!groups.has(k)) groups.set(k, new Map());
      groups.get(k).set(o, c);
    }
  }
  const rows = [...groups.values()];
  const rowHTML = rows.map((m, i) => {
    const es = [...m.values()], full = es.length === objs.length && es.every((e) => e.value === es[0].value);
    return `<div class="customItem" data-i="${i}"><div class="customRow"><input type="text" data-mck="${i}" value="${esc(es[0].key)}" placeholder="detail (e.g. glasses)"><input type="text" data-mcv="${i}" value="${full ? esc(es[0].value) : ''}" placeholder="${full ? 'value (e.g. round)' : 'Mixed'}"><button class="icon danger" data-mcrm="${i}">✕</button></div></div>`;
  }).join('');
  const html = `${detailsHead()}
    ${fields}
    <div style="margin-top:4px">${rows.length ? CUSTOM_HEAD : ''}${rowHTML}</div>
    <button id="btnAddDetail">+ Add your own detail</button>`;
  // judge a row by its real entries: "Mixed" values that merely differ are fine
  const rowBad = (i) => [...rows[i].values()].some(incompleteDetail);
  const bind = (el) => {
    el.querySelector('#applyGroupPosture')?.addEventListener('click', () => {
      const chosen = el.querySelector('input[name="posturePreset"]:checked');
      if (!chosen) return;
      objs.forEach((o) => setPose(o, chosen.value));
      markDirty(); updateDetailCounts();
    });
    const fresh = rows.findIndex((m) => [...m.values()].includes(multiFocusEntry));
    const reveal = wireRowErrors(el, (i) => { const es = [...rows[i].values()]; return { k: es.some((e) => !e.key.trim()), v: es.some((e) => !e.value.trim()) }; }, fresh);
    el.querySelectorAll('[data-mk]').forEach((inp) => inp.addEventListener('input', () => {
      if (inp.value === '__mixed') return;
      objs.forEach((o) => { o.details[inp.dataset.mk] = inp.value; });
      if (inp.dataset.mk === 'skin') el.querySelectorAll('[data-mskin]').forEach((s) => s.classList.toggle('on', s.dataset.mskin === inp.value));
      markDirty(); updateDetailCounts();
    }));
    el.querySelectorAll('[data-mskin]').forEach((b) => {
      b.onclick = () => {
        const allOn = objs.every((o) => o.details.skin === b.dataset.mskin);
        objs.forEach((o) => { o.details.skin = allOn ? '' : b.dataset.mskin; });
        markDirty(); renderContext();
      };
    });
    el.querySelectorAll('[data-mck]').forEach((inp) => inp.addEventListener('input', () => {
      for (const e of rows[+inp.dataset.mck].values()) e.key = inp.value;
      markDirty(); updateDetailCounts();
    }));
    el.querySelectorAll('[data-mcv]').forEach((inp) => inp.addEventListener('input', () => {
      const m = rows[+inp.dataset.mcv], key = el.querySelector(`[data-mck="${inp.dataset.mcv}"]`).value;
      for (const o of objs) {
        let e = m.get(o);
        if (!e) { e = { key, value: '' }; o.details.custom.push(e); m.set(o, e); }
        e.value = inp.value;
      }
      markDirty(); updateDetailCounts();
    }));
    el.querySelectorAll('[data-mcrm]').forEach((b) => {
      b.onclick = () => {
        for (const [o, e] of rows[+b.dataset.mcrm]) { const j = o.details.custom.indexOf(e); if (j >= 0) o.details.custom.splice(j, 1); }
        markDirty(); renderContext();
      };
    });
    el.querySelector('#btnAddDetail').onclick = () => {
      const bad = rows.findIndex((_, i) => rowBad(i));
      if (bad >= 0) { reveal(bad); return; }   // finish the open row first
      objs.forEach((o) => { const e = { key: '', value: '' }; o.details.custom.push(e); if (o === objs[0]) multiFocusEntry = e; });
      markDirty(); renderContext();
    };
    if (multiFocusEntry) {
      const i = rows.findIndex((m) => [...m.values()].includes(multiFocusEntry));
      multiFocusEntry = null;
      if (i >= 0) el.querySelector(`[data-mck="${i}"]`)?.focus();
    }
    updateDetailCounts();
  };
  return { html, bind };
}

function renderEditPanel(el, o) {
  const editing = state.editing === o;
  const side = el.closest('#editSide');
  // not posing yet: only one big Change posture button (body tracking, presets and Done show once posing starts)
  side.querySelector('#bodyTracking').hidden = !editing;
  side.querySelector('#btnSubmitPosture')?.remove();
  if (!editing) {
    side.removeAttribute('aria-labelledby');
    side.setAttribute('aria-label', 'Posture');
    el.innerHTML = `<button id="btnEditPosture" class="postureStart" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 12-12 4 4L8 20H4zM14 6l4 4"/></svg>Change posture</button>`;
    el.querySelector('#btnEditPosture').addEventListener('click', () => enterEdit(o));
    return;
  }
  side.removeAttribute('aria-label');
  side.setAttribute('aria-labelledby', 'postureTitle');
  const actions = `<div class="postureActions">
    <button id="btnMirror" class="icon" type="button" aria-label="Mirror left to right" title="Mirror left to right"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M9 6l-6 12h6zM15 6l6 12h-6z"/></svg>Mirror</button>
    <button id="btnResetPose" class="icon" type="button" aria-label="Reset posture" title="Reset posture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7"/></svg>Reset</button>
  </div>`;
  // quick poses are buttons that apply once (Reset goes back to standing); Start body tracking follows right under them
  el.innerHTML = `<h2 id="postureTitle">Changing posture <span id="postureDollName" style="color:var(--accent);text-transform:none;letter-spacing:0">${esc(o.details.name)}</span></h2>
    <div class="field"><span>Posture</span><div class="row postureValueRow">${actions}</div></div>
    <div class="postureApply" role="group" aria-label="Quick poses">${QUICK_POSES.map((name) => `<button type="button" data-pose="${name}">${name}</button>`).join('')}</div>`;
  el.querySelector('.postureApply').addEventListener('click', ({ target }) => {
    const name = target.closest('[data-pose]')?.dataset.pose;
    if (!name) return;
    setPose(o, name);
    markDirty();
    updateDetailCounts();
  });
  // while posing: a big Done button under body tracking finishes editing
  side.insertAdjacentHTML('beforeend', '<button id="btnSubmitPosture" class="primary" type="button">Done</button>');
  side.querySelector('#btnSubmitPosture').addEventListener('click', () => exitEdit());
  el.querySelector('#btnMirror').onclick = () => { mirrorPose(o); renderContext(); };
  el.querySelector('#btnResetPose').onclick = () => { setPose(o, 'Stand'); markDirty(); renderContext(); updateDetailCounts(); };
}

function setPose(o, name) {
  const p = POSES[name];
  applyMannequinPose(o.joints, p);
  o.details.pose = p.label;
  delete o.details.customPosture;
}
export function mirrorPose(o) {
  const saved = {};
  for (const [k, g] of Object.entries(o.joints)) saved[k] = g.rotation.clone();
  for (const k of Object.keys(o.joints)) {
    const src = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k;
    const r = saved[src];
    o.joints[k].rotation.set(r.x, -r.y, -r.z);
  }
  markCustomPosture(o);
  markDirty();
}
