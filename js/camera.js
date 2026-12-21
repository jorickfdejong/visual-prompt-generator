import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, ASPECTS, DEG, state } from './state.js';
import { blenderControls, floor, orbit, renderer, scene, setHelper, detachGizmo } from './scene.js';
import { exitEdit, selectCamera, selectMany, selectObject, updateModeBadge } from './selection.js';
import { layoutInset } from './rendering.js';
import { markDirty } from './prompt-panel.js';
import { showTab } from './side-tabs.js';
import { lensFocal } from './lens-preview.js';

/* =====================================================================
   SHOT CAMERA
   ===================================================================== */
export const shotCam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 300);
scene.add(shotCam);
export const camModel = new THREE.Group();
const cameraBodyMaterial = new THREE.MeshStandardMaterial({ color: '#fe7fc9', roughness: .6 });
const cameraLensMaterial = new THREE.MeshStandardMaterial({ color: '#fe7fc9', roughness: .4 });
const frustumMaterial = new THREE.LineBasicMaterial({ color: '#fe7fc9' });
{
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.2), cameraBodyMaterial);
  body.position.z = 0.12;
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 20), cameraLensMaterial);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = -0.03;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.08), cameraBodyMaterial);
  top.position.set(0, 0.11, 0.12);
  camModel.add(body, lens, top);
  camModel.children.forEach((m) => { m.userData.isCamera = true; });
}
shotCam.add(camModel);
export function setCameraColor(color) {
  cameraBodyMaterial.color.set(color);
  cameraLensMaterial.color.copy(cameraBodyMaterial.color).multiplyScalar(.7);
  frustumMaterial.color.copy(cameraBodyMaterial.color);
}
export let frustum = null;
export function rebuildFrustum() {
  if (frustum) { shotCam.remove(frustum); frustum.geometry.dispose(); }
  const d = 1.4, h = Math.tan(shotCam.getEffectiveFOV() * DEG / 2) * d, w = h * shotCam.aspect;
  const c = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new THREE.Vector3(x, y, -d));
  const pts = [];
  c.forEach((p, i) => { pts.push(new THREE.Vector3(), p, p, c[(i + 1) % 4]); });
  frustum = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), frustumMaterial);
  shotCam.add(frustum);
  setHelper(camModel);
  setHelper(frustum);
}
export function applyCamera() {
  shotCam.aspect = ASPECTS[state.camera.aspect];
  shotCam.setFocalLength(lensFocal(state.camera.focal));   // a Fisheye or Ultra wide lens detail can widen it
  shotCam.updateProjectionMatrix();
  rebuildFrustum();
  layoutInset();
  $('#focal').value = state.camera.focal;
  $('#focalVal').textContent = state.camera.focal + ' mm';
  $('#aspect').value = state.camera.aspect;
  $('#camSummary').textContent = `${state.camera.focal}mm · ${state.camera.aspect}`;
}
export function resetCamera() {
  shotCam.position.set(0, 1.5, 6);
  shotCam.lookAt(0, 1, 0);
}

/* =====================================================================
   CAMERA VIEW (frame the shot)
   ===================================================================== */
export let pilot = null;
export function enterCameraView() {
  if (state.mode === 'edit') exitEdit();
  state.cameraView = true;
  document.body.classList.add('camview');
  showTab('env');   // framing the shot goes with the environment details, which stay usable
  detachGizmo();
  orbit.enabled = false;
  // read the direction BEFORE creating the controls: their constructor re-aims the camera at (0,0,0)
  const dir = shotCam.getWorldDirection(new THREE.Vector3());
  const startPos = shotCam.position.clone(), startQuat = shotCam.quaternion.clone();
  pilot = new OrbitControls(shotCam, renderer.domElement);
  shotCam.position.copy(startPos); shotCam.quaternion.copy(startQuat);
  // turn around what is in the middle of the shot (an object, else the floor), so the camera swings
  // around the scene instead of on the spot; looking at nothing: as far as the nearest object
  let d = 5;
  const vis = state.objects.filter((o) => !o.hidden);
  const hit = new THREE.Raycaster(startPos, dir).intersectObjects([...vis.flatMap((o) => o.meshes), floor], false)[0];
  if (hit) d = hit.distance;
  else if (vis.length) d = Math.min(...vis.map((o) => o.root.position.distanceTo(shotCam.position)));
  d = THREE.MathUtils.clamp(d, 1, 30);
  blenderControls(pilot);
  pilot.target.copy(shotCam.position).addScaledVector(dir, d);
  pilot.enableDamping = true;
  pilot.enabled = !state.cameraLocked;   // a locked camera keeps its framing (camera-lock.js)
  pilot.update();
  pilot.addEventListener('change', () => markDirty());
  updateModeBadge();
}
// the Objects tab belongs to the editor: opening it while framing the shot goes back there
$('#tabScene').addEventListener('click', () => { if (state.cameraView) exitCameraView(); });
export function exitCameraView() {
  state.cameraView = false;
  document.body.classList.remove('camview');
  pilot?.dispose(); pilot = null;
  orbit.enabled = true;
  if (state.selected?.kind === 'camera') selectCamera();
  else if (state.selected?.obj) selectObject(state.selected.obj);
  else if (state.selected?.kind === 'multi') selectMany(state.selected.objs);
  updateModeBadge(); markDirty();
}
