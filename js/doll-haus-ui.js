/* =====================================================================
   DOLL HAUS UI — Bright's Figma design ("MDD_Doll-house"), on top of design-system.css:
   the logo + file menu card, a light / dark theme switch, text labels on the tools,
   the "Export Prompt" header and a few renamed labels in the side panel.
   Only adds to the page: the app's own code keeps working the same way.
   ===================================================================== */
import { state } from './state.js';
import { scene, floor, vp } from './scene.js';
import { shotCam } from './camera.js';
import { grid } from './room.js';
import { camViewLook } from './rendering.js';
import { markDirty } from './prompt-panel.js';
import { updateDetailCounts } from './left-panel.js';
import { selObjs } from './selection.js';

const $ = (q) => document.querySelector(q);

const ICON = {
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5H21V7H3ZM3 19V17H21V19H3ZM3 13V11H21V13H3Z"/></svg>',
  pencil: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.17 15.83H5.35L13.5 7.69L12.31 6.5L4.17 14.65V15.83ZM2.5 17.5V13.96L14.69 1.81L18.17 5.38L6.04 17.5H2.5ZM12.9 7.1L12.31 6.5L13.5 7.69L12.9 7.1Z"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4"/><path d="M12 17.6v.01"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6.5" width="18" height="13" rx="2"/><path d="M8.5 6.5 10 4h4l1.5 2.5"/><circle cx="12" cy="13" r="3.5"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4.5H15"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z"/><path d="M19 2.5v5M16.5 5h5"/></svg>',
};
// logo: the letters take the text colour (dark in the light theme, white in the dark one), the bird stays pink
const LOGO = `<svg class="dhLogo" viewBox="0 0 39 40" role="img" aria-label="Doll Haus"><g fill="currentColor">
<path d="M13.25 25.7C12.43 26.54 11.29 27.03 10.04 27.11C7.19 27.29 4.86 25.24 4.67 22.3C4.49 19.36 6.55 17.01 9.42 16.82C10.8 16.74 12.09 17.2 12.87 18.09L12.58 13.25L14.45 13.13L15.22 25.57L13.25 25.7ZM13.21 21.74C13.1 19.85 11.57 18.42 9.68 18.54C7.78 18.67 6.45 20.27 6.56 22.15C6.68 24.04 8.22 25.46 10.1 25.35C11.97 25.23 13.33 23.62 13.21 21.74Z"/>
<path d="M26.43 22.71C26.43 25.6 24.15 27.88 21.26 27.88C18.37 27.88 16.09 25.58 16.09 22.71C16.09 19.84 18.37 17.57 21.26 17.57C24.15 17.57 26.43 19.82 26.43 22.71ZM24.54 22.71C24.54 20.77 23.14 19.32 21.26 19.32C19.38 19.32 17.98 20.77 17.98 22.71C17.98 24.66 19.38 26.12 21.26 26.12C23.14 26.12 24.54 24.68 24.54 22.71Z"/>
<path d="M27.8 14.17L29.66 14.24L29.17 27.71L27.31 27.64L27.8 14.17Z"/>
<path d="M31.41 13.34L33.26 13.46L32.39 26.91L30.54 26.79L31.41 13.34Z"/>
<path d="M6.99 30.33L2.46 30.68L3.08 38.8L1.22 38.95L0.2 25.5L2.05 25.36L2.32 28.91L7.18 28.54C8.14 28.46 8.75 29.02 8.82 29.96L9.46 38.31L7.61 38.45L6.99 30.33Z"/>
<path d="M20.93 32.95L20.76 37.99L18.89 37.93L18.93 36.64C18.17 37.56 16.91 38.06 15.51 38.01C12.64 37.91 10.51 35.63 10.61 32.68C10.71 29.72 13 27.62 16.04 27.72C19.09 27.82 21.03 30 20.93 32.95ZM19.11 32.97C19.17 31.06 17.76 29.51 15.92 29.44C14.08 29.38 12.56 30.84 12.49 32.74C12.43 34.64 13.85 36.2 15.69 36.26C17.53 36.32 19.04 34.85 19.1 32.97H19.11Z"/>
<path d="M24.73 36.6C24.75 37.6 25.38 38.28 26.3 38.26C27.23 38.24 27.82 37.54 27.8 36.54L27.67 29.87L29.53 29.84L29.67 36.73C29.7 38.58 28.3 39.97 26.34 40.01C24.39 40.05 22.93 38.71 22.89 36.86L22.75 29.97L24.61 29.94L24.74 36.6Z"/>
<path d="M35.33 32.2L36.02 32.35C37.99 32.76 39.19 34.48 38.8 36.34C38.41 38.21 36.58 39.27 34.57 38.85C32.43 38.4 31.11 36.48 31.56 34.33L33.34 34.71C33.06 36.04 33.9 37.01 34.93 37.23C35.96 37.44 36.8 36.89 37 35.99C37.19 35.09 36.57 34.19 35.58 33.98L34.9 33.83C33.4 33.51 32.51 32.17 32.81 30.75C33.1 29.33 34.46 28.48 35.94 28.79L39.09 29.46L38.73 31.17L35.67 30.52C35.09 30.4 34.66 30.67 34.56 31.15C34.46 31.64 34.74 32.06 35.33 32.18V32.2Z"/>
</g><path fill="#FE7FC9" d="M31.14 5.84C31.16 5.8 31.19 5.75 31.21 5.71C31.25 5.63 31.3 5.56 31.34 5.48C31.18 5.4 31.01 5.31 30.84 5.22C30.7 5.15 30.57 5.09 30.44 5.02C30.19 4.9 29.98 4.79 29.87 4.7C29.72 4.64 29.55 4.55 29.4 4.48L29.42 4.46C29.02 4.25 28.82 4.14 28.32 3.88L28.43 3.92C28.16 3.77 28.05 3.8 27.79 3.67L27.73 3.59C27.24 3.34 26.76 3.05 26.26 2.83C26.27 2.83 26.29 2.83 26.37 2.86C26.14 2.74 25.49 2.38 25.55 2.47C25.55 2.46 25.55 2.45 25.51 2.43C25.46 2.4 25.39 2.37 25.32 2.33C25.28 2.4 25.24 2.48 25.2 2.56C25.17 2.62 25.14 2.67 25.11 2.72C25.06 2.83 25.01 2.95 24.96 3.04V2.98C24.88 3.22 24.88 3.23 24.72 3.54C24.68 3.62 24.67 3.6 24.72 3.5C24.58 3.74 24.64 3.71 24.47 3.99L24.52 3.88C24.38 4.13 24.4 4.11 24.34 4.26C24.27 4.42 24.08 4.74 24.04 4.77C24.04 4.81 23.98 4.95 23.89 5.1C23.87 5.11 23.89 5.06 23.91 5.03C23.67 5.45 23.61 5.67 23.43 5.95C23.42 5.95 23.4 5.97 23.39 5.99C23.57 5.66 23.72 5.39 23.7 5.41C23.68 5.4 23.53 5.67 23.62 5.44C23.52 5.67 23.36 6.05 23.21 6.31C23.2 6.33 23.19 6.34 23.18 6.34L23.19 6.31C23.19 6.31 23.18 6.34 23.17 6.36L23.16 6.38C23.16 6.38 23.13 6.36 23.12 6.36C23.08 6.33 23.05 6.32 23.01 6.3C22.99 6.27 22.7 6.14 22.57 6.07C22.57 6.1 22.39 6 22.55 6.1C22.53 6.09 22.57 6.12 22.66 6.16C22.68 6.16 22.71 6.18 22.72 6.18H22.71C22.8 6.23 22.91 6.29 23.05 6.35C22.93 6.31 22.82 6.26 22.68 6.17C22.6 6.15 22.51 6.12 22.47 6.11C22.3 5.99 21.94 5.79 21.9 5.75C21.48 5.55 20.92 5.26 20.64 5.17C20.52 5.12 20.51 5.09 20.47 5.07C20.54 5.09 20.62 5.13 20.66 5.15C20.42 5.04 19.96 4.8 19.89 4.8C19.59 4.64 20.07 4.85 19.66 4.66L19.72 4.68C18.94 4.23 18.37 4.1 17.51 3.59C17.57 3.63 17.6 3.65 17.61 3.65C16.61 3.12 15.5 2.63 14.52 2.08C14.24 1.93 14.2 1.93 14.01 1.87L13.97 1.81L13.65 1.69C13.22 1.5 12.95 1.26 12.4 1.03L12.46 1.08C12.27 0.98 11.85 0.79 11.89 0.78C11.87 0.77 11.82 0.77 11.75 0.72V0.71L11.26 0.49C10.9 0.3 11.35 0.47 10.82 0.21C10.61 0.11 10.23 -0.04 10.31 0.01C10.39 0.05 10.51 0.12 10.51 0.13L10.33 0.05C10.33 0.05 10.32 0.05 10.31 0.05L10.29 0.04C10.29 0.04 10.29 0.05 10.28 0.06C10.27 0.06 10.25 0.07 10.27 0.08C9.92 0.83 9.95 1.66 10.3 2.35C10.3 2.35 10.29 2.34 10.29 2.33C10.29 2.34 10.31 2.36 10.31 2.38C10.36 2.47 10.42 2.57 10.48 2.66C10.48 2.66 10.46 2.63 10.42 2.58C10.53 2.78 10.54 2.74 10.65 2.9C10.67 2.92 10.65 2.92 10.64 2.9C10.69 2.96 10.74 3.01 10.8 3.06C10.78 3.04 10.79 3.07 10.77 3.06C11.02 3.32 11.24 3.4 11.35 3.49L11.32 3.48C11.68 3.67 11.54 3.58 11.59 3.59L11.81 3.71L11.96 3.84H12.02C12.07 3.88 12.16 3.93 12.14 3.93C12.33 4.02 12.11 3.91 12.23 3.95C12.34 4.03 12.48 4.1 12.62 4.18C12.74 4.25 12.85 4.31 12.76 4.29C12.94 4.37 12.64 4.2 12.94 4.36C12.83 4.32 12.96 4.39 13.13 4.47C13.09 4.46 13.02 4.44 12.9 4.41C12.83 4.37 13.06 4.44 12.76 4.34C12.83 4.38 12.71 4.34 12.6 4.31C12.49 4.27 12.38 4.24 12.32 4.23C12.34 4.25 12.27 4.23 12.13 4.2C11.98 4.16 11.79 4.1 11.62 4.06C11.64 4.06 10.99 3.87 10.67 3.78H10.69C10.62 3.79 10.29 3.69 10.06 3.64C10.07 3.63 10.12 3.63 10.25 3.65L10.02 3.59C9.97 3.59 9.89 3.57 9.75 3.54H9.81C9.72 3.5 9.62 3.48 9.53 3.46C9.49 3.43 9.5 3.48 9.49 3.5L9.48 3.59C9.47 3.64 9.47 3.69 9.46 3.73C9.44 3.91 9.43 4.08 9.43 4.29C9.45 4.3 9.47 4.15 9.49 4.19C9.49 4.26 9.49 4.33 9.5 4.4C9.49 4.4 9.48 4.37 9.47 4.31C9.47 4.35 9.49 4.44 9.5 4.51C9.49 4.46 9.47 4.4 9.46 4.35C9.47 4.53 9.48 4.44 9.51 4.59C9.49 4.59 9.51 4.7 9.5 4.68C9.49 4.64 9.48 4.55 9.47 4.49C9.48 4.57 9.49 4.66 9.51 4.74C9.53 4.82 9.53 4.89 9.54 4.92C9.55 4.9 9.55 4.92 9.6 5.03C9.72 5.32 9.62 5.14 9.69 5.31C9.73 5.38 9.83 5.56 9.85 5.54C9.9 5.62 9.91 5.64 9.92 5.67C9.97 5.74 10.09 5.88 10.2 5.99C10.31 6.08 10.39 6.15 10.33 6.08L10.3 6.05C10.3 6.05 10.31 6.07 10.32 6.08C10.52 6.25 10.75 6.4 11 6.52C11.26 6.62 11.49 6.74 11.73 6.85C12.01 6.98 12.34 7.15 12.55 7.23C12.64 7.27 12.74 7.34 12.7 7.33C12.92 7.43 12.95 7.43 13.25 7.6C13.03 7.5 13.31 7.64 13.02 7.5C13.15 7.57 13.23 7.61 13.31 7.65C13.33 7.67 13.36 7.67 13.38 7.69C13.41 7.69 13.38 7.7 13.38 7.71C13.36 7.73 13.35 7.74 13.33 7.75C13.34 7.74 13.33 7.74 13.32 7.74C13.3 7.75 13.31 7.74 13.26 7.77C13.19 7.82 13.08 7.9 13.03 7.94L13.21 7.83C13.08 7.92 12.96 8.01 12.84 8.09L12.89 8.02C12.36 8.35 12 8.72 11.58 8.95C11.45 9.07 11.86 8.77 11.75 8.87C11.52 9.04 11.24 9.18 11.17 9.23C10.84 9.45 10.89 9.47 10.55 9.71C10.6 9.69 10.66 9.68 10.41 9.86C10.17 10.03 10.1 10.03 10.24 9.92C10.29 9.88 10.33 9.86 10.32 9.86C10.4 9.81 10.49 9.73 10.4 9.79L10.37 9.81C10.25 9.89 9.92 10.12 9.99 10.05C9.82 10.19 9.92 10.12 10.06 10.03C9.97 10.09 9.9 10.14 9.83 10.18C9.73 10.26 9.64 10.33 9.53 10.39C9.62 10.45 9.72 10.51 9.81 10.57C9.87 10.61 9.94 10.65 10.01 10.7C9.96 10.66 9.92 10.63 9.97 10.65C10.43 10.97 10.19 10.77 10.51 10.97C10.68 11.1 10.42 10.96 10.76 11.15C10.95 11.29 10.78 11.2 10.7 11.16C11.01 11.33 11.24 11.52 11.41 11.63L11.24 11.54C11.34 11.6 11.42 11.64 11.5 11.69L11.42 11.62C11.52 11.68 11.6 11.73 11.59 11.73C11.7 11.77 11.53 11.66 11.74 11.75C11.87 11.82 12.16 11.9 12.21 11.92C11.77 11.78 12.25 11.97 11.87 11.85C11.94 11.88 12.03 11.9 12.13 11.94C12.15 11.94 12.12 11.94 12.09 11.94C12.3 12.01 12.36 12.01 12.41 12.01C12.47 12.01 12.52 12.01 12.75 12.01C12.69 12.03 12.86 12.04 12.93 12.04C12.74 12.04 12.85 12.02 13.02 12C13.31 11.98 13.34 11.95 13.48 11.92C13.42 11.93 13.37 11.94 13.31 11.95C13.37 11.92 13.51 11.9 13.71 11.83C13.73 11.83 13.53 11.9 13.61 11.88C13.81 11.79 14.1 11.72 14.35 11.52C14.48 11.44 14.38 11.53 14.49 11.47C14.74 11.23 14.79 11.24 15.06 11C14.96 11.05 14.96 11.06 15.14 10.88L14.69 11.27L14.97 11C14.84 11.12 14.69 11.26 14.6 11.32C14.73 11.19 14.72 11.21 14.65 11.25C14.86 11.11 15.01 10.92 15.24 10.75L15.27 10.8C15.62 10.54 15.84 10.29 16.27 9.94L16.13 10.05C16.18 9.99 16.4 9.82 16.53 9.7C16.53 9.73 16.61 9.66 16.68 9.61C16.67 9.61 17 9.34 17.01 9.29L17.04 9.27L17.08 9.3L17.16 9.34C17.57 9.52 17.65 9.49 18.05 9.67C17.92 9.64 18.09 9.73 17.82 9.62C17.96 9.68 18.07 9.73 18.08 9.73C18.16 9.77 18.46 9.86 18.58 9.93C18.64 9.94 18.66 9.94 18.81 10.01C18.82 10.01 18.81 10.01 18.81 10.01C18.81 10.01 19.04 10.1 18.92 10.03C19.31 10.25 20.07 10.51 20.41 10.7C20.62 10.78 20.86 10.89 21.05 10.96C21.02 10.97 20.99 10.99 20.97 11C20.97 11 20.95 11 20.99 10.99C20.93 11.01 20.9 11.02 20.88 11.04C20.84 11.06 20.81 11.08 20.78 11.1C20.73 11.14 20.66 11.18 20.45 11.26C20.23 11.33 20.66 11.15 20.52 11.2C20.44 11.17 20.03 11.43 19.74 11.52L19.81 11.49C19.7 11.53 19.57 11.6 19.43 11.68C19.3 11.77 19.15 11.87 19 11.99C19 11.99 19.01 11.98 19 11.98C18.8 12.17 18.46 12.53 18.27 12.85C18.32 12.75 18.36 12.71 18.3 12.76C18.21 12.9 18.35 12.73 18.18 13.02C18.11 13.1 18.01 13.31 17.97 13.33C18.02 13.23 18.05 13.14 18.11 13.05C18.05 13.11 18.01 13.21 17.97 13.3C17.93 13.4 17.9 13.49 17.87 13.57V13.55C17.78 13.77 17.77 13.9 17.75 14.02C17.73 14.15 17.71 14.28 17.69 14.54L17.71 14.48C17.73 14.76 17.67 14.71 17.71 14.99L17.67 15.08C17.7 15.27 17.8 15.72 17.94 16.02C17.85 15.86 17.72 15.49 17.69 15.25C17.69 15.43 17.82 15.86 17.88 15.94C17.85 15.87 17.81 15.79 17.8 15.72C17.84 15.83 17.89 15.94 17.94 16.08V16.09C18.04 16.13 17.97 16.1 17.99 16.11L18.01 16.1L18.03 16.09L18.09 16.06C18.12 16.04 18.16 16.02 18.2 16.01C18.27 15.98 18.35 15.94 18.43 15.91C18.4 16 19.3 15.55 19.56 15.49C20.14 15.21 20.72 15 21.4 14.7C21.14 14.76 21.6 14.61 21.54 14.58C21.69 14.52 21.75 14.49 21.77 14.48L21.73 14.5C21.73 14.5 21.75 14.49 21.77 14.48L22.26 14.3C22.38 14.27 22.11 14.38 22.13 14.39C22.48 14.24 22.29 14.35 22.52 14.26C22.47 14.26 22.63 14.18 22.83 14.1L22.55 14.2C23.02 13.96 22.98 14.05 23.46 13.81L23.31 13.9C23.56 13.78 24.24 13.49 24.47 13.35C24.52 13.34 24.58 13.32 24.47 13.38C25.07 13.12 25.79 12.76 26.26 12.58L26.22 12.61C26.33 12.56 26.4 12.5 26.55 12.46C26.55 12.46 26.51 12.49 26.57 12.46C26.62 12.43 26.85 12.31 27.01 12.26L26.89 12.33C27.06 12.26 27.2 12.19 27.34 12.13C27.48 12.06 27.61 12 27.74 11.94C27.79 11.84 27.84 11.75 27.88 11.65C27.93 11.56 27.98 11.47 28.03 11.37C28.07 11.39 28.32 10.96 28.45 10.74V10.76C28.83 10.11 29.05 9.64 29.38 9.03C29.62 8.68 30.1 7.77 30.46 7.19C30.41 7.28 30.44 7.16 30.5 7.05C30.59 6.91 30.7 6.65 30.72 6.69L30.69 6.74C30.78 6.65 30.94 6.36 31.07 6.13L31.05 6.07C31.09 6 31.15 5.92 31.2 5.84H31.14Z"/></svg>`;

/* ---------- theme: light (default) or dark, remembered in this browser ---------- */
const THEME_KEY = 'dollhaus-theme';
let theme = 'light';
try { theme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch { /* not remembered */ }

/* ---------- file menu: one card with the menu icon, the logo, the file name and a rename pencil ---------- */
const fileMenu = $('#fileMenu'), btnFile = $('#btnFile');
btnFile.querySelector(':scope > svg')?.remove();   // the chevron: the menu icon opens the menu now
const btnMenu = document.createElement('button');
btnMenu.type = 'button';
btnMenu.id = 'btnFileIcon';
btnMenu.setAttribute('aria-label', 'File menu');
btnMenu.innerHTML = ICON.menu;
let viaMenuIcon = false;
btnMenu.addEventListener('click', (e) => { e.stopPropagation(); viaMenuIcon = true; btnFile.click(); viaMenuIcon = false; });
// clicking the file name renames it (like the pencil); only the menu icon opens the menu
fileMenu.addEventListener('click', (e) => {
  if (viaMenuIcon || !e.target.closest('#btnFile')) return;
  e.stopPropagation();
  $('#btnRename').click();
}, true);
const brand = document.createElement('span');
brand.className = 'dhBrand';
brand.innerHTML = LOGO;
const btnPencil = document.createElement('button');
btnPencil.type = 'button';
btnPencil.id = 'btnFileRename';
btnPencil.title = 'Rename';
btnPencil.setAttribute('aria-label', 'Rename the file');
btnPencil.innerHTML = ICON.pencil;
btnPencil.addEventListener('click', (e) => { e.stopPropagation(); $('#btnRename').click(); });
fileMenu.prepend(btnMenu, brand);
$('#nameInput').after(btnPencil);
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
label($('#btnAdd'), 'Add');
label($('#toolToggle [data-tool="transform"]'), 'Move');
label($('#toolToggle [data-tool="scale"]'), 'Scale');

/* ---------- side panel ---------- */
const btnExport = $('#btnExport');
btnExport.insertAdjacentHTML('beforebegin', '<span class="dhHeadTitle">Export prompt</span>');
btnExport.innerHTML = `Generate${ICON.sparkle}`;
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
    else if (t === 'Show') l.textContent = 'Show walls';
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

/* ---------- colour picker card (Figma "Color picker"): saturation / brightness square, hue bar, recent colours ---------- */
const RECENT_KEY = 'dollhaus-recent-colours';
const DEFAULT_RECENT = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#2dd4bf', '#3b82f6', '#6366f1', '#ec4899', '#f43f5e', '#d946ef', '#8b5cf6', '#0ea5e9', '#10b981', '#84cc16'];
let recent = DEFAULT_RECENT;
try { const r = JSON.parse(localStorage.getItem(RECENT_KEY)); if (Array.isArray(r) && r.length) recent = r.slice(0, 14); } catch { /* defaults */ }
const picker = document.createElement('div');
picker.id = 'dhPicker';
picker.hidden = true;
picker.setAttribute('role', 'dialog');
picker.setAttribute('aria-label', 'Color picker');
picker.innerHTML = `<header><span>Color picker</span><button type="button" class="dhPickClose" aria-label="Close">✕</button></header>
  <div class="dhSV"><span class="dhKnob"></span></div>
  <input type="range" class="dhHue" min="0" max="360" step="1" aria-label="Hue">
  <div class="dhRecentTitle">Recent colors:</div><div class="dhRecent"></div>`;
document.body.append(picker);
const sv = picker.querySelector('.dhSV'), knob = picker.querySelector('.dhKnob'), hueIn = picker.querySelector('.dhHue');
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
  picker.querySelector('.dhRecent').innerHTML = recent.map((c) => `<button type="button" style="background:${c}" data-c="${c}" aria-label="${c}"></button>`).join('');
}
function pick(c, remember) {
  onPick?.(c);
  if (remember) {
    recent = [c, ...recent.filter((x) => x !== c)].slice(0, 14);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch { /* not remembered */ }
  }
}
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
  drawPicker(); pick(hsv2hex(...hsv), false);
}
sv.addEventListener('pointerdown', (e) => { sv.setPointerCapture(e.pointerId); svAt(e); });
sv.addEventListener('pointermove', (e) => { if (sv.hasPointerCapture(e.pointerId)) svAt(e); });
sv.addEventListener('pointerup', () => pick(hsv2hex(...hsv), true));
hueIn.addEventListener('input', () => { hsv[0] = +hueIn.value; drawPicker(); pick(hsv2hex(...hsv), false); });
hueIn.addEventListener('change', () => pick(hsv2hex(...hsv), true));
picker.querySelector('.dhRecent').addEventListener('click', (e) => { const c = e.target.dataset?.c; if (c) { hsv = hex2hsv(c); drawPicker(); pick(c, true); } });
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
