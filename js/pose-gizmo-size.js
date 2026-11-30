import * as THREE from 'three';
import { state } from './state.js';
import { editCam, rc } from './scene.js';

/* =====================================================================
   POSING: the joint rings keep one size relative to the doll.
   TransformControls normally keeps its gizmo the same size on screen, so zooming out made the
   rings grow compared to the doll. While posing, the size is set every frame so the rings stay
   RING_SCALE (in doll heights at scale 1) in the 3D world, whatever the zoom.
   ===================================================================== */
const RING_SCALE = 0.235;   // half the size the rings used to have when posing starts
const at = new THREE.Vector3(), dollScale = new THREE.Vector3();

// the rings are half as big while posing, so their lines (and the invisible grab area) are made twice as thick:
// they look as bold as before and stay as easy to grab. Same shape as scene.js buildGizmo (radius 0.5, half rings).
const ring = (tube) => new THREE.TorusGeometry(0.5, tube, 6, 48, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI / 2);
const ringAxis = { X: (g) => g, Y: (g) => g.rotateZ(-Math.PI / 2), Z: (g) => g.rotateY(Math.PI / 2) };
const thick = { line: {}, pick: {} };
for (const a of ['X', 'Y', 'Z']) { thick.line[a] = ringAxis[a](ring(0.022)); thick.pick[a] = ringAxis[a](ring(0.12)); }
const normal = new Map();   // mesh → its own (thin) geometry
let posingLook = false;
function setPosingLook(on) {
  if (on === posingLook) return;
  posingLook = on;
  for (const [group, kind] of [[rc._gizmo.gizmo.rotate, 'line'], [rc._gizmo.picker.rotate, 'pick']]) {
    for (const m of group.children) {
      if (!thick[kind][m.name]) continue;
      if (!normal.has(m)) normal.set(m, m.geometry);
      m.geometry = on ? thick[kind][m.name] : normal.get(m);
    }
  }
}

const update = rc.updateMatrixWorld.bind(rc);
rc.updateMatrixWorld = (force) => {
  const posing = state.mode === 'edit' && !!state.editing && !!rc.object;
  setPosingLook(posing);
  if (posing) {
    rc.object.getWorldPosition(at);
    state.editing.root.getWorldScale(dollScale);
    // the same screen factor TransformControls uses (perspective and orthographic camera)
    const factor = editCam.isOrthographicCamera
      ? (editCam.top - editCam.bottom) / editCam.zoom
      : at.distanceTo(editCam.position) * Math.min(1.9 * Math.tan(Math.PI * editCam.fov / 360) / editCam.zoom, 7);
    if (factor > 0) rc.size = (4 * RING_SCALE * Math.max(dollScale.x, dollScale.y, dollScale.z)) / factor;
  }
  update(force);
};
