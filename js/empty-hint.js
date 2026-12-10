import { $, state } from './state.js';
import { addHint } from './hints.js';
import { shortcutKeys } from './shortcut-presets.js';

/* =====================================================================
   EMPTY SCENE — "Add your first object", above the + button, while nothing is visible.
   Not a seen-once hint: it comes back whenever the scene is empty again.
   It stays while the + button is hovered, and stands in for that button's own tooltip (hints.css).
   ===================================================================== */
// the add keys of the chosen shortcut preset, as in the + tooltip (Shift + A → Shift + A)
const keys = () => shortcutKeys('add').map((k) => k.split(' + ').map((x) => `<kbd>${x}</kbd>`).join(' + ')).join(' or ');
addHint({
  id: 'empty', kind: 'always', priority: 100, side: 'top', overTips: true,   // stays when other toolbar buttons are hovered
  when: () => state.mode === 'compose' && !state.cameraView && !state.objects.some((o) => !o.hidden),
  target: () => $('#btnAdd'),
  title: 'Add your first object',
  text: () => `Click <b>+</b> or press ${keys()} to add a doll, prop or shape.`,
});
