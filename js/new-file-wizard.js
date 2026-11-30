import { SHORTCUT_PRESETS, setShortcutPreset, shortcutPreset } from './shortcut-presets.js';

/* =====================================================================
   WELCOME MODAL (Figma "Welcome to Dollhaus!"): one step with the project name and the tool people know best
   (sets the keyboard shortcut preset). Shown for a new file and on the first visit; a file that already has a name
   only gets the tool question. Other code checks for #navAsk to leave the keyboard alone while it is open.
   ===================================================================== */
const DEFAULT_NAME = 'Untitled-1';
const TOOL_ORDER = ['blender', 'figma', 'sketchup'];   // order in the design
// the pink bird from the logo
const BIRD = `<svg class="welcomeBird" viewBox="9.4 -0.1 22.1 16.2" aria-hidden="true"><path fill="#FE7FC9" d="M31.14 5.84C31.16 5.8 31.19 5.75 31.21 5.71C31.25 5.63 31.3 5.56 31.34 5.48C31.18 5.4 31.01 5.31 30.84 5.22C30.7 5.15 30.57 5.09 30.44 5.02C30.19 4.9 29.98 4.79 29.87 4.7C29.72 4.64 29.55 4.55 29.4 4.48L29.42 4.46C29.02 4.25 28.82 4.14 28.32 3.88L28.43 3.92C28.16 3.77 28.05 3.8 27.79 3.67L27.73 3.59C27.24 3.34 26.76 3.05 26.26 2.83C26.27 2.83 26.29 2.83 26.37 2.86C26.14 2.74 25.49 2.38 25.55 2.47C25.55 2.46 25.55 2.45 25.51 2.43C25.46 2.4 25.39 2.37 25.32 2.33C25.28 2.4 25.24 2.48 25.2 2.56C25.17 2.62 25.14 2.67 25.11 2.72C25.06 2.83 25.01 2.95 24.96 3.04V2.98C24.88 3.22 24.88 3.23 24.72 3.54C24.68 3.62 24.67 3.6 24.72 3.5C24.58 3.74 24.64 3.71 24.47 3.99L24.52 3.88C24.38 4.13 24.4 4.11 24.34 4.26C24.27 4.42 24.08 4.74 24.04 4.77C24.04 4.81 23.98 4.95 23.89 5.1C23.87 5.11 23.89 5.06 23.91 5.03C23.67 5.45 23.61 5.67 23.43 5.95C23.42 5.95 23.4 5.97 23.39 5.99C23.57 5.66 23.72 5.39 23.7 5.41C23.68 5.4 23.53 5.67 23.62 5.44C23.52 5.67 23.36 6.05 23.21 6.31C23.2 6.33 23.19 6.34 23.18 6.34L23.19 6.31C23.19 6.31 23.18 6.34 23.17 6.36L23.16 6.38C23.16 6.38 23.13 6.36 23.12 6.36C23.08 6.33 23.05 6.32 23.01 6.3C22.99 6.27 22.7 6.14 22.57 6.07C22.57 6.1 22.39 6 22.55 6.1C22.53 6.09 22.57 6.12 22.66 6.16C22.68 6.16 22.71 6.18 22.72 6.18H22.71C22.8 6.23 22.91 6.29 23.05 6.35C22.93 6.31 22.82 6.26 22.68 6.17C22.6 6.15 22.51 6.12 22.47 6.11C22.3 5.99 21.94 5.79 21.9 5.75C21.48 5.55 20.92 5.26 20.64 5.17C20.52 5.12 20.51 5.09 20.47 5.07C20.54 5.09 20.62 5.13 20.66 5.15C20.42 5.04 19.96 4.8 19.89 4.8C19.59 4.64 20.07 4.85 19.66 4.66L19.72 4.68C18.94 4.23 18.37 4.1 17.51 3.59C17.57 3.63 17.6 3.65 17.61 3.65C16.61 3.12 15.5 2.63 14.52 2.08C14.24 1.93 14.2 1.93 14.01 1.87L13.97 1.81L13.65 1.69C13.22 1.5 12.95 1.26 12.4 1.03L12.46 1.08C12.27 0.98 11.85 0.79 11.89 0.78C11.87 0.77 11.82 0.77 11.75 0.72V0.71L11.26 0.49C10.9 0.3 11.35 0.47 10.82 0.21C10.61 0.11 10.23 -0.04 10.31 0.01C10.39 0.05 10.51 0.12 10.51 0.13L10.33 0.05C10.33 0.05 10.32 0.05 10.31 0.05L10.29 0.04C10.29 0.04 10.29 0.05 10.28 0.06C10.27 0.06 10.25 0.07 10.27 0.08C9.92 0.83 9.95 1.66 10.3 2.35C10.3 2.35 10.29 2.34 10.29 2.33C10.29 2.34 10.31 2.36 10.31 2.38C10.36 2.47 10.42 2.57 10.48 2.66C10.48 2.66 10.46 2.63 10.42 2.58C10.53 2.78 10.54 2.74 10.65 2.9C10.67 2.92 10.65 2.92 10.64 2.9C10.69 2.96 10.74 3.01 10.8 3.06C10.78 3.04 10.79 3.07 10.77 3.06C11.02 3.32 11.24 3.4 11.35 3.49L11.32 3.48C11.68 3.67 11.54 3.58 11.59 3.59L11.81 3.71L11.96 3.84H12.02C12.07 3.88 12.16 3.93 12.14 3.93C12.33 4.02 12.11 3.91 12.23 3.95C12.34 4.03 12.48 4.1 12.62 4.18C12.74 4.25 12.85 4.31 12.76 4.29C12.94 4.37 12.64 4.2 12.94 4.36C12.83 4.32 12.96 4.39 13.13 4.47C13.09 4.46 13.02 4.44 12.9 4.41C12.83 4.37 13.06 4.44 12.76 4.34C12.83 4.38 12.71 4.34 12.6 4.31C12.49 4.27 12.38 4.24 12.32 4.23C12.34 4.25 12.27 4.23 12.13 4.2C11.98 4.16 11.79 4.1 11.62 4.06C11.64 4.06 10.99 3.87 10.67 3.78H10.69C10.62 3.79 10.29 3.69 10.06 3.64C10.07 3.63 10.12 3.63 10.25 3.65L10.02 3.59C9.97 3.59 9.89 3.57 9.75 3.54H9.81C9.72 3.5 9.62 3.48 9.53 3.46C9.49 3.43 9.5 3.48 9.49 3.5L9.48 3.59C9.47 3.64 9.47 3.69 9.46 3.73C9.44 3.91 9.43 4.08 9.43 4.29C9.45 4.3 9.47 4.15 9.49 4.19C9.49 4.26 9.49 4.33 9.5 4.4C9.49 4.4 9.48 4.37 9.47 4.31C9.47 4.35 9.49 4.44 9.5 4.51C9.49 4.46 9.47 4.4 9.46 4.35C9.47 4.53 9.48 4.44 9.51 4.59C9.49 4.59 9.51 4.7 9.5 4.68C9.49 4.64 9.48 4.55 9.47 4.49C9.48 4.57 9.49 4.66 9.51 4.74C9.53 4.82 9.53 4.89 9.54 4.92C9.55 4.9 9.55 4.92 9.6 5.03C9.72 5.32 9.62 5.14 9.69 5.31C9.73 5.38 9.83 5.56 9.85 5.54C9.9 5.62 9.91 5.64 9.92 5.67C9.97 5.74 10.09 5.88 10.2 5.99C10.31 6.08 10.39 6.15 10.33 6.08L10.3 6.05C10.3 6.05 10.31 6.07 10.32 6.08C10.52 6.25 10.75 6.4 11 6.52C11.26 6.62 11.49 6.74 11.73 6.85C12.01 6.98 12.34 7.15 12.55 7.23C12.64 7.27 12.74 7.34 12.7 7.33C12.92 7.43 12.95 7.43 13.25 7.6C13.03 7.5 13.31 7.64 13.02 7.5C13.15 7.57 13.23 7.61 13.31 7.65C13.33 7.67 13.36 7.67 13.38 7.69C13.41 7.69 13.38 7.7 13.38 7.71C13.36 7.73 13.35 7.74 13.33 7.75C13.34 7.74 13.33 7.74 13.32 7.74C13.3 7.75 13.31 7.74 13.26 7.77C13.19 7.82 13.08 7.9 13.03 7.94L13.21 7.83C13.08 7.92 12.96 8.01 12.84 8.09L12.89 8.02C12.36 8.35 12 8.72 11.58 8.95C11.45 9.07 11.86 8.77 11.75 8.87C11.52 9.04 11.24 9.18 11.17 9.23C10.84 9.45 10.89 9.47 10.55 9.71C10.6 9.69 10.66 9.68 10.41 9.86C10.17 10.03 10.1 10.03 10.24 9.92C10.29 9.88 10.33 9.86 10.32 9.86C10.4 9.81 10.49 9.73 10.4 9.79L10.37 9.81C10.25 9.89 9.92 10.12 9.99 10.05C9.82 10.19 9.92 10.12 10.06 10.03C9.97 10.09 9.9 10.14 9.83 10.18C9.73 10.26 9.64 10.33 9.53 10.39C9.62 10.45 9.72 10.51 9.81 10.57C9.87 10.61 9.94 10.65 10.01 10.7C9.96 10.66 9.92 10.63 9.97 10.65C10.43 10.97 10.19 10.77 10.51 10.97C10.68 11.1 10.42 10.96 10.76 11.15C10.95 11.29 10.78 11.2 10.7 11.16C11.01 11.33 11.24 11.52 11.41 11.63L11.24 11.54C11.34 11.6 11.42 11.64 11.5 11.69L11.42 11.62C11.52 11.68 11.6 11.73 11.59 11.73C11.7 11.77 11.53 11.66 11.74 11.75C11.87 11.82 12.16 11.9 12.21 11.92C11.77 11.78 12.25 11.97 11.87 11.85C11.94 11.88 12.03 11.9 12.13 11.94C12.15 11.94 12.12 11.94 12.09 11.94C12.3 12.01 12.36 12.01 12.41 12.01C12.47 12.01 12.52 12.01 12.75 12.01C12.69 12.03 12.86 12.04 12.93 12.04C12.74 12.04 12.85 12.02 13.02 12C13.31 11.98 13.34 11.95 13.48 11.92C13.42 11.93 13.37 11.94 13.31 11.95C13.37 11.92 13.51 11.9 13.71 11.83C13.73 11.83 13.53 11.9 13.61 11.88C13.81 11.79 14.1 11.72 14.35 11.52C14.48 11.44 14.38 11.53 14.49 11.47C14.74 11.23 14.79 11.24 15.06 11C14.96 11.05 14.96 11.06 15.14 10.88L14.69 11.27L14.97 11C14.84 11.12 14.69 11.26 14.6 11.32C14.73 11.19 14.72 11.21 14.65 11.25C14.86 11.11 15.01 10.92 15.24 10.75L15.27 10.8C15.62 10.54 15.84 10.29 16.27 9.94L16.13 10.05C16.18 9.99 16.4 9.82 16.53 9.7C16.53 9.73 16.61 9.66 16.68 9.61C16.67 9.61 17 9.34 17.01 9.29L17.04 9.27L17.08 9.3L17.16 9.34C17.57 9.52 17.65 9.49 18.05 9.67C17.92 9.64 18.09 9.73 17.82 9.62C17.96 9.68 18.07 9.73 18.08 9.73C18.16 9.77 18.46 9.86 18.58 9.93C18.64 9.94 18.66 9.94 18.81 10.01C18.82 10.01 18.81 10.01 18.81 10.01C18.81 10.01 19.04 10.1 18.92 10.03C19.31 10.25 20.07 10.51 20.41 10.7C20.62 10.78 20.86 10.89 21.05 10.96C21.02 10.97 20.99 10.99 20.97 11C20.97 11 20.95 11 20.99 10.99C20.93 11.01 20.9 11.02 20.88 11.04C20.84 11.06 20.81 11.08 20.78 11.1C20.73 11.14 20.66 11.18 20.45 11.26C20.23 11.33 20.66 11.15 20.52 11.2C20.44 11.17 20.03 11.43 19.74 11.52L19.81 11.49C19.7 11.53 19.57 11.6 19.43 11.68C19.3 11.77 19.15 11.87 19 11.99C19 11.99 19.01 11.98 19 11.98C18.8 12.17 18.46 12.53 18.27 12.85C18.32 12.75 18.36 12.71 18.3 12.76C18.21 12.9 18.35 12.73 18.18 13.02C18.11 13.1 18.01 13.31 17.97 13.33C18.02 13.23 18.05 13.14 18.11 13.05C18.05 13.11 18.01 13.21 17.97 13.3C17.93 13.4 17.9 13.49 17.87 13.57V13.55C17.78 13.77 17.77 13.9 17.75 14.02C17.73 14.15 17.71 14.28 17.69 14.54L17.71 14.48C17.73 14.76 17.67 14.71 17.71 14.99L17.67 15.08C17.7 15.27 17.8 15.72 17.94 16.02C17.85 15.86 17.72 15.49 17.69 15.25C17.69 15.43 17.82 15.86 17.88 15.94C17.85 15.87 17.81 15.79 17.8 15.72C17.84 15.83 17.89 15.94 17.94 16.08V16.09C18.04 16.13 17.97 16.1 17.99 16.11L18.01 16.1L18.03 16.09L18.09 16.06C18.12 16.04 18.16 16.02 18.2 16.01C18.27 15.98 18.35 15.94 18.43 15.91C18.4 16 19.3 15.55 19.56 15.49C20.14 15.21 20.72 15 21.4 14.7C21.14 14.76 21.6 14.61 21.54 14.58C21.69 14.52 21.75 14.49 21.77 14.48L21.73 14.5C21.73 14.5 21.75 14.49 21.77 14.48L22.26 14.3C22.38 14.27 22.11 14.38 22.13 14.39C22.48 14.24 22.29 14.35 22.52 14.26C22.47 14.26 22.63 14.18 22.83 14.1L22.55 14.2C23.02 13.96 22.98 14.05 23.46 13.81L23.31 13.9C23.56 13.78 24.24 13.49 24.47 13.35C24.52 13.34 24.58 13.32 24.47 13.38C25.07 13.12 25.79 12.76 26.26 12.58L26.22 12.61C26.33 12.56 26.4 12.5 26.55 12.46C26.55 12.46 26.51 12.49 26.57 12.46C26.62 12.43 26.85 12.31 27.01 12.26L26.89 12.33C27.06 12.26 27.2 12.19 27.34 12.13C27.48 12.06 27.61 12 27.74 11.94C27.79 11.84 27.84 11.75 27.88 11.65C27.93 11.56 27.98 11.47 28.03 11.37C28.07 11.39 28.32 10.96 28.45 10.74V10.76C28.83 10.11 29.05 9.64 29.38 9.03C29.62 8.68 30.1 7.77 30.46 7.19C30.41 7.28 30.44 7.16 30.5 7.05C30.59 6.91 30.7 6.65 30.72 6.69L30.69 6.74C30.78 6.65 30.94 6.36 31.07 6.13L31.05 6.07C31.09 6 31.15 5.92 31.2 5.84H31.14Z"/></svg>`;
const SLIDES = 5;   // carousel on the pink side: pictures to come
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// resolves to { name } once "Let's build" is pressed (name: '' when it was not asked)
export function newFileWizard({ askName = true } = {}) {
  return new Promise((done) => {
    const el = document.createElement('div');
    el.id = 'navAsk';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'navAskTitle');
    let tool = Object.hasOwn(SHORTCUT_PRESETS, shortcutPreset()) ? shortcutPreset() : 'blender';
    const keys = [...TOOL_ORDER.filter((k) => SHORTCUT_PRESETS[k]), ...Object.keys(SHORTCUT_PRESETS).filter((k) => !TOOL_ORDER.includes(k))];
    el.innerHTML = `<form class="navAskBox welcomeBox">
        <div class="welcomeArt" aria-hidden="true">
          <div class="welcomeSlides">${Array.from({ length: SLIDES }, (_, i) => `<div class="welcomeSlide" data-slide="${i}"></div>`).join('')}</div>
          <div class="welcomeDots">${Array.from({ length: SLIDES }, (_, i) => `<button type="button" tabindex="-1" data-dot="${i}"></button>`).join('')}</div>
        </div>
        <div class="welcomeBody">
          <div class="welcomeHead">
            ${BIRD}
            <h1 id="navAskTitle">Welcome to Dollhaus!</h1>
            <p>Build the picture you have in mind,<br>then let your image generator paint it.</p>
          </div>
          <div class="welcomeFields">
            ${askName ? `<div class="welcomeField">
              <label for="wizName">Project name</label>
              <input type="text" id="wizName" maxlength="60" value="${esc(DEFAULT_NAME)}" spellcheck="false" autocomplete="off">
            </div>` : ''}
            <div class="welcomeField">
              <span id="wizToolLabel">Which tool are you most familiar with?</span>
              <div class="navAskOpts" role="radiogroup" aria-labelledby="wizToolLabel">
                ${keys.map((k) => `<button type="button" role="radio" data-preset="${k}">
                  <img src="assets/tool-logos/${k}.svg" width="24" height="24" alt=""><b>${SHORTCUT_PRESETS[k].label}</b>
                </button>`).join('')}
              </div>
            </div>
          </div>
          <button type="submit" class="primary" id="wizGo">Let's build${ARROW}</button>
        </div>
      </form>`;
    document.body.appendChild(el);
    const opts = [...el.querySelectorAll('[data-preset]')];
    const pickTool = (k) => {
      tool = k;
      opts.forEach((b) => { const on = b.dataset.preset === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    };
    opts.forEach((b) => { b.onclick = () => pickTool(b.dataset.preset); });
    pickTool(tool);
    // carousel: the dots switch slides, and it moves on by itself every few seconds
    let slide = 0;
    const showSlide = (i) => {
      slide = (i + SLIDES) % SLIDES;
      el.querySelectorAll('[data-slide]').forEach((s) => s.classList.toggle('on', +s.dataset.slide === slide));
      el.querySelectorAll('[data-dot]').forEach((d) => d.classList.toggle('on', +d.dataset.dot === slide));
    };
    el.querySelectorAll('[data-dot]').forEach((d) => { d.onclick = () => showSlide(+d.dataset.dot); });
    showSlide(0);
    const timer = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setInterval(() => showSlide(slide + 1), 5000);
    const inp = el.querySelector('#wizName');
    el.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      // an empty name falls back to the default one
      const name = askName ? (inp.value.trim() || DEFAULT_NAME) : '';
      clearInterval(timer);
      el.remove();
      setShortcutPreset(tool);
      done({ name });
    };

    el.addEventListener('keydown', (e) => {
      e.stopPropagation();   // no app shortcuts
      const at = opts.indexOf(document.activeElement);
      if (at >= 0 && /^Arrow/.test(e.key)) {
        e.preventDefault();
        const next = opts[(at + (/Right|Down/.test(e.key) ? 1 : -1) + opts.length) % opts.length];
        pickTool(next.dataset.preset); next.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll('input, button:not(:disabled)')].filter((b) => b.tabIndex >= 0);
      const i = all.indexOf(document.activeElement);
      e.preventDefault();
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    });
    if (inp) { inp.focus(); inp.select(); } else el.querySelector('#wizGo').focus();
  });
}
