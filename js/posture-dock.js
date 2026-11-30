// While posing a doll, the posture controls (mirror, reset, Sit/Walk, body tracking, Done) move out of the side panel
// into a floating bar at the bottom of the view, in place of the Add / Move / Scale toolbar. When posing ends they go back.
import { $ } from './state.js';

const side = $('#editSide');
const controls = $('#postureControls');
const viewport = $('#viewport');
const home = document.createComment('editSide home');   // marks where the section lives in the side panel
side.before(home);

function sync() {
  const posing = !!controls.querySelector('#postureTitle');   // left-panel.js only draws the title while posing
  const docked = side.parentElement === viewport;
  if (posing === docked) return;
  if (posing) viewport.append(side);
  else home.after(side);
  document.body.classList.toggle('postureDocked', posing);
}

new MutationObserver(sync).observe(controls, { childList: true });
sync();
