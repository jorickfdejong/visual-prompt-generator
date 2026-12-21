import { state } from './state.js';
import { renderer } from './scene.js';
import { applyCamera, shotCam } from './camera.js';

/* =====================================================================
   LENS PREVIEW — the "Camera lens" detail (Environment tab) shows in the camera preview.
   Fisheye and Ultra wide widen the view and Helios makes it 58 mm (camera.js, lensFocal); the rest is a
   light see-through hint over the shot, so the framing is right: anamorphic cinema bars,
   darker edges. The real look (bent lines, streaks, swirl, glow) is made on the final images, in lens-effects.js.
   ===================================================================== */
const inset = document.getElementById('inset');
const LOOKS = ['fisheye', 'anamorphic', 'helios', 'softfocus', 'ultrawide'];
const lookOf = () => (state.environment?.lens || '').toLowerCase().replace(/[^a-z]/g, '');

function makeLayer(extraClass) {
  const layer = document.createElement('div');
  layer.className = `lensLayer ${extraClass}`;
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}
const insetLayer = makeLayer('lensInset');
inset.prepend(insetLayer);
const camLayer = makeLayer('lensCamView');
document.body.append(camLayer);

let shownLook = null, shownCamera = '';
function update() {
  const look = LOOKS.includes(lookOf()) ? lookOf() : '';
  if (look !== shownLook) {
    shownLook = look;
    for (const layer of [insetLayer, camLayer]) {
      layer.dataset.lens = look;
      layer.hidden = !look;
    }
  }
  // the wider lenses change the camera itself: apply again when the lens or the camera settings change
  const cameraKey = `${look}|${state.camera.focal}`;
  if (cameraKey !== shownCamera) { shownCamera = cameraKey; applyCamera(); }

  // anamorphic: bars that make the frame 2.39:1 (only when the frame is taller than that)
  const bar = Math.max(0, (1 - shotCam.aspect / 2.39) / 2) * 100;
  for (const layer of [insetLayer, camLayer]) layer.style.setProperty('--lens-bar', bar + '%');

  // in camera view the shot sits in the middle of the canvas (same sums as render() in rendering.js)
  camLayer.hidden = !look || !state.cameraView;
  if (state.cameraView && look) {
    const r = renderer.domElement.getBoundingClientRect(), w = r.width, h = r.height, a = shotCam.aspect;
    let vw = w - 40, vh = vw / a;
    if (vh > h - 150) { vh = h - 150; vw = vh * a; }
    const top = Math.min(80, 50 + (h - 150 - vh) / 2);
    Object.assign(camLayer.style, { left: r.left + (w - vw) / 2 + 'px', top: r.top + top + 'px', width: vw + 'px', height: vh + 'px' });
  }
  requestAnimationFrame(update);
}
requestAnimationFrame(update);

// the focal length the camera uses: Fisheye and Ultra wide take over when the set lens is longer;
// a Helios 44 only exists as a 58 mm lens
const LENS_FOCAL = { fisheye: 12, ultrawide: 14 };   // fisheye: 12 mm at the corners, the middle looks like about 20 mm
export function lensFocal(focal) {
  if (lookOf() === 'helios') return 58;
  return Math.min(focal, LENS_FOCAL[lookOf()] ?? Infinity);
}
// the chosen lens look ('fisheye', 'anamorphic', …), used for the final images (lens-effects.js)
export const lensLook = () => (LOOKS.includes(lookOf()) ? lookOf() : '');
