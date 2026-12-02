import { state } from './state.js';
import { selectCamera } from './selection.js';
import { markDirty } from './prompt-panel.js';

/* =====================================================================
   CAMERA LOCK — the lock button on the Camera row (same as the object lock in the list).
   A locked camera can't be clicked, dragged or nudged in the scene and can't be moved in camera view;
   its lens can still be changed. Saved with the camera (persistence.js).
   ===================================================================== */
const row = document.querySelector('#camRow');
const btn = document.createElement('button');
btn.className = 'icon lock';
btn.dataset.act = 'lock';
row.appendChild(btn);

btn.addEventListener('click', (e) => {
  e.stopPropagation();   // only lock, don't select the camera
  state.cameraLocked = !state.cameraLocked;
  if (state.selected?.kind === 'camera') selectCamera();   // drops or brings back the move handles
  syncCameraLock();
  markDirty();
});

export function syncCameraLock() {
  const locked = !!state.cameraLocked;
  row.classList.toggle('locked-obj', locked);
  btn.title = locked ? 'Unlock' : 'Lock';
  btn.setAttribute('aria-pressed', String(locked));
  const reset = document.querySelector('#btnCamReset');   // "Reset camera" would move it too
  if (reset) { reset.disabled = locked; reset.title = locked ? 'Unlock the camera to reset it' : ''; }
}
syncCameraLock();
