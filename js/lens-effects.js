import * as THREE from 'three';
import { lensLook } from './lens-preview.js';
import { shotCam } from './camera.js';

/* =====================================================================
   LENS EFFECTS — the "Camera lens" detail, done for real on the final images (Check step and downloads).
   The live preview only shows a light hint (lens-preview.js); here the finished picture is changed:
   - Fisheye: full-frame fisheye, straight lines bend and the middle gets bigger; the corners stay the same
   - Anamorphic: 2.39:1 cinema bars, slight barrel bend, blue streaks coming out of bright lights
   - Helios: the out-of-focus background swirls around the middle (uses the depth map), dark edges
   - Soft focus: stays sharp, with a glow around bright areas
   - Ultra wide: darker corners
   The bending and the bars change what is in the picture, so the Example and Depth map get them too
   (all images line up); the looks (streaks, swirl, glow, dark corners) only go on the colour image.
   ===================================================================== */
const MODES = { fisheye: 1, anamorphic: 2, helios: 3, softfocus: 4, ultrawide: 5 };
const SHAPE_ONLY = ['fisheye', 'anamorphic'];   // lenses that change the shape of the picture

const material = new THREE.ShaderMaterial({
  uniforms: {
    src: { value: null }, depth: { value: null }, mode: { value: 0 }, full: { value: true },
    aspect: { value: 1 }, tanHalf: { value: 1 }, focus: { value: 0.6 }, texel: { value: new THREE.Vector2() },
  },
  depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D src, depth; uniform int mode; uniform bool full;
    uniform float aspect, tanHalf, focus; uniform vec2 texel;
    varying vec2 vUv;
    float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    void main() {
      vec2 S = vec2(max(aspect, 1.0), max(1.0 / aspect, 1.0));   // picture size in short-side units
      vec2 q = (vUv - 0.5) * 2.0 * S;                             // position, the short side runs -1..1
      float r = length(q), corner = r / length(S);                 // corner: 1 in the corners
      vec2 uv = vUv;
      float mask = 1.0;

      if (mode == 1) {           // full-frame fisheye: angle grows evenly with distance from the middle,
        float tanDiag = tanHalf * length(S), diag = atan(tanDiag);   // corners stay where they are
        float rd = corner;
        float k = rd > 0.0001 ? tan(rd * diag) / (rd * tanDiag) : diag / tanDiag;
        uv = q * k / S * 0.5 + 0.5;
      } else if (mode == 2) {    // anamorphic: slight barrel bend, then the bars
        vec2 d = q / length(S);
        uv = d * (1.0 + 0.06 * dot(d, d)) / 1.06 * length(S) / S * 0.5 + 0.5;
        if (aspect < 2.39 && abs(vUv.y - 0.5) * 2.0 > aspect / 2.39) mask = 0.0;
      }
      vec3 c = texture2D(src, uv).rgb;

      if (full && mode == 2) {   // horizontal blue streaks from bright spots
        vec3 streak = vec3(0.0);
        for (int i = -80; i <= 80; i++) {
          vec3 s = texture2D(src, uv + vec2(float(i) * 3.0 * texel.x, 0.0)).rgb;
          streak += max(lum(s) - 0.96, 0.0) * 25.0 * exp(-abs(float(i)) / 25.0);   // only near-white spots, not a light background
        }
        c += streak * 0.03 * vec3(0.35, 0.6, 1.0);
      } else if (full && mode == 3) {   // Helios: swirl the out-of-focus parts along circles around the middle
        float d = texture2D(depth, vUv).r;
        float blur = d < 0.01 ? 1.0 : clamp((focus - d) * 3.0, 0.0, 1.0) + clamp((d - focus) * 1.5, 0.0, 0.5);
        vec2 t = r > 0.0001 ? vec2(-q.y, q.x) / r : vec2(0.0);
        vec2 step = t / S * 0.5 * blur * (0.01 + 0.05 * r) / 12.0;
        vec3 sum = vec3(0.0);
        for (int i = -12; i <= 12; i++) sum += texture2D(src, uv + step * float(i)).rgb;
        c = sum / 25.0;
        c *= 1.0 - 0.4 * smoothstep(0.45, 1.05, corner);
      } else if (full && mode == 4) {   // soft focus: a glow that only brightens
        vec3 glow = vec3(0.0); float wsum = 0.0;
        for (int x = -4; x <= 4; x++) for (int y = -4; y <= 4; y++) {
          float w = exp(-float(x * x + y * y) / 8.0);
          glow += texture2D(src, uv + vec2(float(x), float(y)) * texel * 3.5).rgb * w; wsum += w;
        }
        glow /= wsum;
        c = mix(c, max(c, glow), 0.7);
        c = mix(c, vec3(1.0), 0.03);
      } else if (full && mode == 5) {   // ultra wide: darker corners
        c *= 1.0 - 0.35 * smoothstep(0.55, 1.0, corner);
      }
      if (full && mode == 1) c *= 1.0 - 0.25 * smoothstep(0.6, 1.0, corner);   // fisheye: darker corners
      gl_FragColor = vec4(c * mask, 1.0);
    }`,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
quad.frustumCulled = false;
const quadScene = new THREE.Scene().add(quad);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// copy what the renderer just drew into a texture
function grab(renderer) {
  const cv = document.createElement('canvas');
  cv.width = renderer.domElement.width; cv.height = renderer.domElement.height;
  cv.getContext('2d').drawImage(renderer.domElement, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return { tex, cv };
}

// where Helios is focused: the nearest thing in the middle of the picture (light is near in the depth map)
function focusOf(cv) {
  const g = cv.getContext('2d', { willReadFrequently: true });
  const x = Math.round(cv.width * 0.3), y = Math.round(cv.height * 0.3);
  const d = g.getImageData(x, y, Math.max(1, Math.round(cv.width * 0.4)), Math.max(1, Math.round(cv.height * 0.4))).data;
  let near = 0;
  for (let i = 0; i < d.length; i += 4) near = Math.max(near, d[i]);
  return near ? near / 255 : 0.6;
}

/* Draw one final image at w × h with the lens applied. draw() renders the picture into renderer at its
   current size, drawDepth() the depth map (only Helios needs it). full: false for the Example and Depth map. */
export function drawWithLens(renderer, w, h, full, draw, drawDepth) {
  const look = lensLook();
  if (!MODES[look] || (!full && !SHAPE_ONLY.includes(look))) {
    renderer.setSize(w, h, false);
    draw();
    return;
  }
  const scale = look === 'fisheye' ? 1.75 : 1;   // fisheye enlarges the middle: render sharper first
  renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
  draw();
  const color = grab(renderer);
  let depth = null;
  if (full && look === 'helios') {
    drawDepth();
    depth = grab(renderer);
    material.uniforms.focus.value = focusOf(depth.cv);
  }
  const a = shotCam.aspect, tanV = Math.tan(shotCam.getEffectiveFOV() * Math.PI / 360);
  const tanHalf = a >= 1 ? tanV : tanV * a;   // half the view along the short side
  const u = material.uniforms;
  u.src.value = color.tex; u.depth.value = depth?.tex ?? color.tex;
  u.mode.value = MODES[look]; u.full.value = full; u.aspect.value = a;
  u.tanHalf.value = tanHalf;
  u.texel.value.set(1 / w, 1 / h);
  renderer.setSize(w, h, false);
  const shadows = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  try { renderer.render(quadScene, quadCam); } finally {
    renderer.shadowMap.autoUpdate = shadows;
    color.tex.dispose(); depth?.tex.dispose();
  }
}
