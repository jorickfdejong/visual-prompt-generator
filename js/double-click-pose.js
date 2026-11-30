import { state } from './state.js';
import { renderer } from './scene.js';
import { enterEdit, objsInBox, pickCompose, pickJoint } from './selection.js';

/* =====================================================================
   DOUBLE-CLICK A DOLL to change its posture (edit mode).
   Restored from before the body tracking update (commit 199be36 removed it from selection.js).
   ===================================================================== */
renderer.domElement.addEventListener('dblclick', (e) => {
  if (state.cameraView) return;
  if (state.mode === 'edit' && pickJoint(e)) return;
  const hit = pickCompose(e);
  // the gizmo covers much of a selected doll: near it counts as on it
  const sel = !hit && state.selected?.kind === 'obj' && state.selected.obj;
  const near = sel && objsInBox(e.clientX, e.clientY, e.clientX, e.clientY).includes(sel) ? sel : null;
  if (hit?.obj || near) enterEdit(hit?.obj || near);
});
