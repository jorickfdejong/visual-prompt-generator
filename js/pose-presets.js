// Own pose presets: while posing, "Save as preset" stores the doll's current pose under a name.
// Saved presets show next to Sit and Walk and apply with one click (× removes one). They are kept in this browser
// (localStorage), so they are available in every file.
import { $, state } from './state.js';
import { markDirty } from './prompt-panel.js';
import { markCustomPosture } from './left-panel.js';

const KEY = 'dollhaus.posePresets';
const controls = $('#postureControls');

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function store(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function capture(doll) {
  const joints = {};
  for (const [k, g] of Object.entries(doll.joints)) joints[k] = [g.rotation.x, g.rotation.y, g.rotation.z];
  return { joints, pelvisY: doll.joints.pelvis.position.y };
}

function apply(doll, preset) {
  for (const [k, g] of Object.entries(doll.joints)) {
    const r = preset.joints[k];
    if (r) g.rotation.set(r[0], r[1], r[2]); else g.rotation.set(0, 0, 0);
  }
  doll.joints.pelvis.position.y = preset.pelvisY;
  markCustomPosture(doll);
  markDirty();
}

function nextName(list) {
  let i = list.length + 1;
  while (list.some((p) => p.name === `Pose ${i}`)) i++;
  return `Pose ${i}`;
}

function render() {
  const box = controls.querySelector('.postureApply');
  if (!box || !state.editing) return;
  box.querySelectorAll('.ownPreset, .savePreset, .presetName').forEach((n) => n.remove());
  load().forEach((p, i) => box.insertAdjacentHTML('beforeend',
    `<button type="button" class="ownPreset" data-preset="${i}" title="${esc(p.name)}"><span>${esc(p.name)}</span><span class="presetDel" data-del="${i}" role="button" aria-label="Remove preset ${esc(p.name)}" title="Remove preset">×</span></button>`));
  box.insertAdjacentHTML('beforeend', '<button type="button" class="savePreset">+ Save as preset</button>');
}

function askName(box) {
  const list = load();
  box.querySelector('.savePreset').remove();
  box.insertAdjacentHTML('beforeend', `<form class="presetName"><input type="text" maxlength="24" aria-label="Preset name" value="${nextName(list)}"><button type="submit" class="primary">Save</button></form>`);
  const form = box.querySelector('.presetName'), input = form.querySelector('input');
  input.select();
  input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') render(); });   // typing must not trigger shortcuts
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = input.value.trim() || nextName(list);
    if (state.editing) store([...load(), { name, ...capture(state.editing) }]);
    render();
  });
}

controls.addEventListener('click', (e) => {
  const box = e.target.closest('.postureApply');
  if (!box || !state.editing) return;
  const del = e.target.closest('[data-del]');
  if (del) {
    const list = load();
    list.splice(+del.dataset.del, 1);
    store(list);
    render();
    return;
  }
  const own = e.target.closest('[data-preset]');
  if (own) { const p = load()[+own.dataset.preset]; if (p) apply(state.editing, p); return; }
  if (e.target.closest('.savePreset')) askName(box);
});

// left-panel.js redraws the posture controls when posing starts: add the saved presets each time
new MutationObserver(render).observe(controls, { childList: true });
render();
