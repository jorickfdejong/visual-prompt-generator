import * as THREE from 'three';
import { editCam, gizmo, renderer, vp } from './scene.js';

/* The move/rotate gizmo is drawn on its own see-through layer just above the name tags,
   so a tag goes behind the arrows instead of covering them. The 3D view itself draws everything else.
   The layer ignores the mouse: clicks still reach the 3D view, which handles the gizmo. */
const over = new THREE.WebGLRenderer({ antialias: true, alpha: true });
over.setPixelRatio(renderer.getPixelRatio());
over.setClearColor(0x000000, 0);
const layer = over.domElement;
layer.id = 'gizmoLayer';
layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1';
const inset = document.getElementById('inset');

function place() {
  // right after the name tags, so it paints above them (same z-index, later in the page)
  const names = document.getElementById('nameLayer');
  if (names && layer.previousElementSibling !== names) names.after(layer);
  else if (!names && !layer.parentNode) vp.append(layer);
}

// draw the 3D view without the gizmo (the gizmo goes on the layer afterwards)
export function withoutGizmo(fn) {
  const v = gizmo.visible;
  gizmo.visible = false;
  fn();
  gizmo.visible = v;
}

export function clearGizmo() {
  over.clear();
}

export function drawGizmo(w, h) {
  place();
  const size = over.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) over.setSize(w, h);
  if (!gizmo.visible) { over.clear(); return; }
  over.render(gizmo, editCam);
  // keep the camera preview (top right) free of the gizmo, as before
  const vr = layer.getBoundingClientRect(), ir = inset.getBoundingClientRect();
  if (ir.width > 0 && ir.height > 0) {
    over.setScissorTest(true);
    over.setScissor(ir.left - vr.left, vr.bottom - ir.bottom, ir.width, ir.height);
    over.clear();
    over.setScissorTest(false);
  }
}
