import * as THREE from 'three';
import { $, state } from './state.js';
import { editCam, vp } from './scene.js';
import { TYPES } from './types.js';
import { enterEdit } from './selection.js';

/* =====================================================================
   CHANGE POSTURE — a big button under the feet of the selected doll
   ===================================================================== */
const btn = document.createElement('button');
btn.id = 'btnPose';
btn.type = 'button';
btn.hidden = true;
btn.title = 'Change the posture (Enter)';
btn.textContent = 'Change posture';
vp.appendChild(btn);
const done = $('#btnEditDone');
btn.addEventListener('click', () => { if (state.selected?.kind === 'obj') enterEdit(state.selected.obj); btn.blur(); });

const bb = new THREE.Box3(), v = new THREE.Vector3();
export function updatePoseButton() {
  const o = state.selected?.kind === 'obj' && state.selected.obj;
  const editing = state.mode === 'edit';
  const activeButton = editing ? done : btn;
  let show = !!o && !o.hidden && TYPES[o.type].poseable && !state.cameraView;
  let inView = false;
  if (show) {
    bb.setFromObject(o.root);
    v.set((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2).project(editCam);
    inView = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.4;
    show = editing || inView;
  }
  btn.hidden = !show || editing;
  done.hidden = !show || !editing;
  if (!show) return;
  const w = vp.clientWidth, h = vp.clientHeight, hw = activeButton.offsetWidth / 2, bh = activeButton.offsetHeight;
  const bottom = w <= 480 ? 132 : w <= 710 ? 94 : 52;
  const x = THREE.MathUtils.clamp(inView ? (v.x + 1) / 2 * w : w / 2, hw + 8, w - hw - 8);
  const y = THREE.MathUtils.clamp(inView ? (1 - v.y) / 2 * h + 16 : h, 8, Math.max(8, h - bh - bottom));
  activeButton.style.transform = `translate(${(x - hw).toFixed(1)}px, ${y.toFixed(1)}px)`;
}
