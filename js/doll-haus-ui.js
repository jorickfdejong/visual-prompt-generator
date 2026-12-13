/* =====================================================================
   DOLL HAUS UI — Bright's Figma design ("MDD_Doll-house"), on top of design-system.css:
   the logo + file menu card, a light / dark theme switch, text labels on the tools,
   the "Export Prompt" header and a few renamed labels in the side panel.
   Only adds to the page: the app's own code keeps working the same way.
   ===================================================================== */
import { state } from './state.js';
import { scene, floor, vp } from './scene.js';
import { setCameraColor, shotCam } from './camera.js';
import { grid } from './room.js';
import { camViewLook } from './rendering.js';
import { markDirty } from './prompt-panel.js';
import { updateDetailCounts } from './left-panel.js';
import { selObjs } from './selection.js';

const $ = (q) => document.querySelector(q);

const ICON = {
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5H21V7H3ZM3 19V17H21V19H3ZM3 13V11H21V13H3Z"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4"/><path d="M12 17.6v.01"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6.5" width="18" height="13" rx="2"/><path d="M8.5 6.5 10 4h4l1.5 2.5"/><circle cx="12" cy="13" r="3.5"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4.5H15"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z"/><path d="M19 2.5v5M16.5 5h5"/></svg>',
};
// logo: the horizontal text-only version from Figma (node 40000443:10695); it takes the text colour (dark in the light theme, white in the dark one)
const LOGO = `<svg class="dhLogo" viewBox="0 0 263.728 60" role="img" aria-label="Doll Haus"><g fill="currentColor">
<path d="M30.7862 0.453083L31.9548 19.1971C28.9023 15.7393 23.8705 13.9507 18.5048 14.2846C7.34427 15 -0.668452 24.0858 0.0469693 35.461C0.762391 46.8362 9.84824 54.7774 20.9373 54.0858C25.7783 53.7758 30.2139 51.868 33.4333 48.6009L41.0883 48.124L38.0835 -1.71661e-05L30.7862 0.453083ZM21.1757 47.2893C13.8784 47.7424 7.86891 42.2098 7.41581 34.9364C6.96271 27.6391 12.2568 21.4149 19.5303 20.9618C25.5637 20.5803 30.5955 24.2528 32.4794 29.5946L32.861 37.4165C31.5255 42.806 27.0184 46.9316 21.1519 47.2893H21.1757Z"/>
<path d="M89.2939 4.03231L87.4275 56.177L94.6486 56.4355L96.5151 4.29079L89.2939 4.03231Z"/>
<path d="M103.363 0.815851L99.9869 52.8846L107.198 53.3521L110.574 1.2834L103.363 0.815851Z"/>
<path d="M142.752 17.0031L123.865 18.4578L122.815 4.72172L115.613 5.27021L119.596 57.3052L126.798 56.7567L124.389 25.3258L142.013 23.9665L144.421 55.3974L151.623 54.8489L149.143 22.5119C148.857 18.8632 146.448 16.7408 142.752 17.027V17.0031Z"/>
<path d="M221.305 20.7473L221.805 46.5263C221.853 48.7679 221.066 50.5803 219.755 51.7727C218.777 52.655 217.489 53.1797 215.987 53.2035C212.41 53.2751 209.977 50.628 209.906 46.7647L209.405 20.9857L202.179 21.1288L202.704 47.814C202.847 54.9682 208.546 60.1431 216.13 60C219.015 59.9523 221.591 59.1177 223.665 57.7584C227.076 55.5167 229.174 51.7488 229.079 47.3132L228.554 20.628L221.328 20.7711L221.305 20.7473Z"/>
<path d="M176.781 13.8553C164.929 13.4499 156.01 21.5818 155.629 33.0524C155.247 44.4514 163.522 53.2988 174.707 53.6804C180.144 53.8712 185.056 51.9395 188.013 48.3863L187.847 53.3704L195.144 53.6088L195.788 34.1017C196.169 22.7026 188.323 14.2368 176.781 13.8553ZM175.446 46.9077C168.292 46.6692 162.759 40.6597 162.998 33.2909C163.236 25.922 169.174 20.294 176.328 20.5325C183.482 20.771 188.943 26.7805 188.705 34.1494C188.467 41.4467 182.6 47.1462 175.446 46.9077Z"/>
<path d="M251.781 25.8268L249.086 25.2544C246.821 24.7775 245.724 23.1797 246.105 21.2719C246.511 19.3641 248.18 18.3625 250.422 18.8395L262.322 21.3434L263.729 14.7139L251.471 12.1384C245.7 10.9221 240.453 14.1654 239.285 19.698C238.14 25.159 241.598 30.3816 247.441 31.6217L250.064 32.1702C253.927 32.981 256.36 36.3196 255.573 39.9682C254.833 43.4738 251.423 45.5724 247.56 44.7616C243.554 43.9269 240.287 40.1829 241.384 35.008L234.444 33.5533C232.703 41.876 237.83 49.2687 246.153 51.0334C253.951 52.6789 261.081 48.5295 262.584 41.3037C264.11 34.0779 259.412 27.4484 251.757 25.8506L251.781 25.8268Z"/>
<path d="M64.1012 18.1239C53.1075 18.1239 44.4509 26.6374 44.4509 37.5595C44.4509 48.4816 53.1075 57.0667 64.1012 57.0667C75.0948 57.0667 83.7514 48.4816 83.7514 37.5595C83.7514 26.6374 75.1664 18.1239 64.1012 18.1239ZM64.1012 50.4371C56.9708 50.4371 51.6528 44.9761 51.6528 37.5595C51.6528 30.143 56.9708 24.7535 64.1012 24.7535C71.2315 24.7535 76.5495 30.2146 76.5495 37.5595C76.5495 44.9045 71.2315 50.4371 64.1012 50.4371Z"/>
</g></svg>`;

/* ---------- theme: light (default) or dark, remembered in this browser ---------- */
const THEME_KEY = 'dollhaus-theme';
let theme = 'light';
try { theme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch { /* not remembered */ }

/* ---------- file menu: one card with the menu icon, the logo and the file name (click it to rename) ---------- */
const fileMenu = $('#fileMenu'), btnFile = $('#btnFile');
btnFile.querySelector(':scope > svg')?.remove();   // the chevron: the menu icon opens the menu now
const btnMenu = document.createElement('button');
btnMenu.type = 'button';
btnMenu.id = 'btnFileIcon';
btnMenu.setAttribute('aria-label', 'File menu');
btnMenu.innerHTML = ICON.menu;
let viaMenuIcon = false;
btnMenu.addEventListener('click', (e) => { e.stopPropagation(); viaMenuIcon = true; btnFile.click(); viaMenuIcon = false; });
// clicking the file name renames it; only the menu icon opens the menu
fileMenu.addEventListener('click', (e) => {
  if (viaMenuIcon || !e.target.closest('#btnFile')) return;
  e.stopPropagation();
  $('#btnRename').click();
}, true);
const brand = document.createElement('span');
brand.className = 'dhBrand';
brand.innerHTML = LOGO;
fileMenu.prepend(btnMenu, brand);
// keep the menu icon in step with the menu (main.js marks #btnFile)
new MutationObserver(() => btnMenu.classList.toggle('active', btnFile.classList.contains('active')))
  .observe(btnFile, { attributes: true, attributeFilter: ['class'] });

const newHint = $('#btnNewScene .hint');
if (newHint) newHint.textContent = 'Open new tab';
const drop = $('#fileDrop');
const sep = document.createElement('div');
sep.className = 'dhSep';
sep.setAttribute('role', 'separator');
const btnTheme = document.createElement('button');
btnTheme.type = 'button';
btnTheme.id = 'btnTheme';
btnTheme.setAttribute('role', 'menuitemcheckbox');
btnTheme.innerHTML = '<span>Theme: <span class="dhThemeName">Light</span></span><span class="dhSwitch" aria-hidden="true"></span>';
btnTheme.addEventListener('click', (e) => { e.stopPropagation(); setTheme(theme === 'dark' ? 'light' : 'dark'); });
drop.append(sep, btnTheme);

function setTheme(t) {
  theme = t;
  document.documentElement.dataset.theme = t;
  setCameraColor(getComputedStyle(document.documentElement).getPropertyValue('--ds-highlight').trim());
  btnTheme.setAttribute('aria-checked', t === 'dark');   // switch on = dark
  btnTheme.querySelector('.dhThemeName').textContent = t === 'dark' ? 'Dark' : 'Light';
  camViewLook.background = t === 'dark' ? '#121212' : '#ffffff';   // around the shot in camera view
  try { localStorage.setItem(THEME_KEY, t); } catch { /* not remembered */ }
}
setTheme(theme);

// while renaming, the name field grows with the text (up to the card's maximum width, see the CSS)
const nameInput = $('#nameInput');
const measure = document.createElement('span');
measure.className = 'dhMeasure';
fileMenu.append(measure);
function fitName() {
  if (nameInput.hidden) return;
  measure.textContent = nameInput.value || nameInput.placeholder;
  nameInput.style.width = `${Math.ceil(measure.getBoundingClientRect().width) + 14}px`;
}
nameInput.addEventListener('input', fitName);
new MutationObserver(fitName).observe(nameInput, { attributes: true, attributeFilter: ['hidden'] });

/* ---------- 3D view colours: background, floor and grid follow the theme (only on screen: the
   exported reference images keep their own neutral look, see rendering.js) ---------- */
const VIEW = {
  light: { background: 0xe2e8eb, floor: 0xcbd1d3, line: 0xd3d8d9, centre: 0xdbdfe0 },
  dark: { background: 0x252525, floor: 0x616365, line: 0x797a7c, centre: 0x909293 },
};
let paintedGrid = null, paintedTheme = null;
function paintView() {
  const v = VIEW[theme];
  if (scene.background?.isColor && scene.background.getHex() !== v.background) scene.background.setHex(v.background);
  if (state.settings.room?.floor?.pattern === 'plain' && floor.material.color.getHex() !== v.floor) floor.material.color.setHex(v.floor);
  if (grid && (grid !== paintedGrid || paintedTheme !== theme)) {
    // the centre lines are the darker ones in room.js: keep them apart
    const col = grid.geometry.getAttribute('color'), pos = grid.geometry.getAttribute('position');
    for (let i = 0; i < col.count; i += 2) {
      const centre = Math.abs(pos.getX(i) - pos.getX(i + 1)) < 1e-6 ? Math.abs(pos.getX(i)) < 1e-6 : Math.abs(pos.getZ(i)) < 1e-6;
      const c = centre ? v.centre : v.line;
      for (const k of [i, i + 1]) col.setXYZ(k, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
    }
    col.needsUpdate = true;
    paintedGrid = grid; paintedTheme = theme;
  }
  requestAnimationFrame(paintView);
}
requestAnimationFrame(paintView);

/* ---------- over the 3D view ---------- */
const insetTag = $('#inset > span');
if (insetTag) insetTag.textContent = 'Camera';
const helpSvg = $('#btnHelp svg');
if (helpSvg) helpSvg.outerHTML = ICON.help;
// Add / Move / Scale: words instead of icons only
const label = (b, text) => { if (b && !b.querySelector('.dhLabel')) b.insertAdjacentHTML('beforeend', `<span class="dhLabel">${text}</span>`); };
label($('#toolToggle [data-tool="transform"]'), 'Move');
label($('#toolToggle [data-tool="scale"]'), 'Scale');

/* ---------- side panel ---------- */
const btnExport = $('#btnExport');
btnExport.innerHTML = `Generate prompt${ICON.sparkle}`;
const camIcon = $('#camRow > span:first-child');
if (camIcon) { camIcon.className = 'dhCamIcon'; camIcon.innerHTML = ICON.camera; }

// labels the panels draw again and again: renamed each time they are drawn
const once = (el, fn) => { if (el && !el.dataset.dh) { el.dataset.dh = '1'; fn(el); } };
function relabel() {
  // the transform section starts open (the design shows it open), once; after that it stays as left
  once($('#context details.transform'), (d) => { if (!relabel.opened) { relabel.opened = true; d.open = true; d.dispatchEvent(new Event('toggle')); } });
  document.querySelectorAll('.tfLabel .unit').forEach((u) => once(u, () => {
    const t = u.textContent.trim();
    if (t === 'm') u.textContent = 'Meter';
    else if (t === '°') u.textContent = 'Degree';
  }));
  // sliders show their value as a pink fill
  document.querySelectorAll('#side input[type=range]').forEach((r) => once(r, () => {
    const fill = () => r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min || 1)) * 100}%`);
    r.addEventListener('input', fill);
    fill();
  }));
  const world = $('#worldSection');
  if (!world) return;
  for (const l of world.querySelectorAll('.field > label')) once(l, () => {
    const t = l.textContent.trim();
    if (t === 'Size (m)') l.innerHTML = 'Size<span class="unit">Meter</span>';
    else if (t === 'Direction') l.textContent = 'Light direction';
  });
}
relabel();
// skin: the colour dots plus a colour picker as the last dot (js below)
function skinPickers() {
  document.querySelectorAll('#context .swatches').forEach((sw) => once(sw, () => {
    const inp = sw.parentElement.querySelector('input[data-k="skin"], input[data-mk="skin"]');
    if (!inp) return;
    sw.closest('.field')?.classList.add('dhSkin');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch dhPickSwatch';
    b.title = 'Pick any colour';
    b.setAttribute('aria-label', 'Pick any colour');
    const hex = /^#[0-9a-f]{6}$/i.test(inp.value.trim()) ? inp.value.trim() : null;
    if (hex) { b.classList.add('on'); b.style.setProperty('--pick', hex); }
    b.onclick = (e) => { e.stopPropagation(); openPicker(b, hex || '#c99067', (c) => { inp.value = c; inp.dispatchEvent(new Event('input', { bubbles: true })); b.classList.add('on'); b.style.setProperty('--pick', c); sw.querySelectorAll('.swatch:not(.dhPickSwatch)').forEach((s) => s.classList.remove('on')); }); };
    sw.append(b);
  }));
}
skinPickers();
new MutationObserver(skinPickers).observe($('#sideBody'), { childList: true, subtree: true });

/* ---------- colour picker card (Figma "Color picker"): saturation / brightness square, hue bar, saturation bar ---------- */
const CROSS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>';
const picker = document.createElement('div');
picker.id = 'dhPicker';
picker.hidden = true;
picker.setAttribute('role', 'dialog');
picker.setAttribute('aria-label', 'Color picker');
picker.innerHTML = `<header><span>Color picker</span><button type="button" class="dhPickClose" aria-label="Close">${CROSS}</button></header>
  <div class="dhSV"><span class="dhKnob"></span></div>
  <input type="range" class="dhHue" min="0" max="360" step="1" aria-label="Hue">
  <input type="range" class="dhSat" min="0" max="100" step="1" aria-label="Saturation">`;
document.body.append(picker);
const sv = picker.querySelector('.dhSV'), knob = picker.querySelector('.dhKnob'), hueIn = picker.querySelector('.dhHue'), satIn = picker.querySelector('.dhSat');
let hsv = [0, 0, 1], onPick = null;
const hsv2hex = (h, s, v) => {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
};
const hex2hsv = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, max ? d / max : 0, max];
};
function drawPicker() {
  sv.style.setProperty('--hue', `hsl(${hsv[0]} 100% 50%)`);
  knob.style.left = `${hsv[1] * 100}%`; knob.style.top = `${(1 - hsv[2]) * 100}%`;
  hueIn.value = hsv[0];
  satIn.value = Math.round(hsv[1] * 100);
  // the saturation bar runs from grey to the full colour at this hue and brightness
  satIn.style.setProperty('--from', hsv2hex(hsv[0], 0, hsv[2]));
  satIn.style.setProperty('--to', hsv2hex(hsv[0], 1, hsv[2]));
}
const pick = (c) => onPick?.(c);
function openPicker(anchor, hex, cb) {
  onPick = cb; hsv = hex2hsv(hex);
  picker.hidden = false; drawPicker();
  const r = anchor.getBoundingClientRect(), pw = picker.offsetWidth, ph = picker.offsetHeight;
  picker.style.left = `${Math.max(8, Math.min(r.right - pw, innerWidth - pw - 8))}px`;
  picker.style.top = `${r.bottom + 8 + ph > innerHeight ? Math.max(8, r.top - ph - 8) : r.bottom + 8}px`;
}
const closePicker = () => { if (!picker.hidden) { picker.hidden = true; onPick = null; } };
function svAt(e) {
  const r = sv.getBoundingClientRect();
  hsv[1] = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  hsv[2] = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  drawPicker(); pick(hsv2hex(...hsv));
}
sv.addEventListener('pointerdown', (e) => { sv.setPointerCapture(e.pointerId); svAt(e); });
sv.addEventListener('pointermove', (e) => { if (sv.hasPointerCapture(e.pointerId)) svAt(e); });
hueIn.addEventListener('input', () => { hsv[0] = +hueIn.value; drawPicker(); pick(hsv2hex(...hsv)); });
satIn.addEventListener('input', () => { hsv[1] = +satIn.value / 100; drawPicker(); pick(hsv2hex(...hsv)); });
picker.querySelector('.dhPickClose').onclick = closePicker;
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#dhPicker, .dhPickSwatch')) closePicker(); });
picker.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closePicker(); } });

new MutationObserver(relabel).observe($('#sideBody'), { childList: true, subtree: true });

/* ---------- "Additional details": one text box instead of the "+ Add your own detail" rows.
   Saved with the object as details.note and added to the prompt (relations.js). Rows from older files still show. ---------- */
function noteBoxes() {
  const add = $('#context #btnAddDetail');
  if (!add || add.dataset.dh) return;
  add.dataset.dh = '1';
  add.hidden = true;
  const objs = selObjs();
  if (!objs.length) return;
  const notes = objs.map((o) => o.details.note || ''), same = notes.every((n) => n === notes[0]);
  const field = document.createElement('div');
  field.className = 'field dhNote';
  field.innerHTML = '<label for="dhNote">Additional details</label><textarea id="dhNote" rows="5"></textarea>';
  const ta = field.querySelector('textarea');
  ta.value = same ? notes[0] : '';
  ta.placeholder = same ? 'Anything else about this object, e.g. wearing round glasses' : 'Mixed';
  ta.addEventListener('input', () => {
    for (const o of objs) o.details.note = ta.value;
    markDirty(); updateDetailCounts();
  });
  add.after(field);
}
noteBoxes();
new MutationObserver(noteBoxes).observe($('#sideBody'), { childList: true, subtree: true });

/* ---------- shot camera panel: "Reset camera" next to the title; the camera view opens from the camera preview ---------- */
const camHead = document.createElement('div');
camHead.className = 'dhCamHead';
const camTitle = $('#camSection > h2'), btnReset = $('#btnCamReset');
camTitle.before(camHead);
camHead.append(camTitle, btnReset);
btnReset.innerHTML = `${ICON.refresh}Reset camera`;

/* ---------- camera view: the shortcut row sits under the shot (same frame maths as rendering.js) ---------- */
// back button: an arrow icon instead of the "←" character
const btnBack = $('#btnBackEditor');
const backText = [...btnBack.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes('Back'));
if (backText) { backText.textContent = 'Back to editor'; btnBack.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3.5M8 3.5 3.5 8 8 12.5"/></svg>'); }
const camHint = $('#camHint');
// each mouse / trackpad icon goes inside its key pill, after the word
camHint.querySelectorAll('kbd').forEach((k) => { const ic = k.previousElementSibling; if (ic?.tagName === 'svg') k.append(ic); });
function placeCamHint() {
  if (state.cameraView) {
    const w = vp.clientWidth, h = vp.clientHeight, ar = shotCam.aspect;
    let vw = w - 40, vh = vw / ar;
    if (vh > h - 150) { vh = h - 150; vw = vh * ar; }
    const top = Math.min(80, 50 + (h - 150 - vh) / 2);
    camHint.style.top = `${top + vh + 24}px`;
  }
  requestAnimationFrame(placeCamHint);
}
requestAnimationFrame(placeCamHint);
