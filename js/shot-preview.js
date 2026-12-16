import { $, state } from './state.js';
import { enterCameraView } from './camera.js';
import { closeExport, openExport } from './export-modal.js';
import { objectIcon } from './object-icons.js';
import { toast } from './clipboard.js';

/* =====================================================================
   CHECK STEP: the final shot beside the object cards. The pencil on it
   goes to the camera view; leaving that view comes back to the window.
   ===================================================================== */
const WORLD = '<svg class="objIcon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>';
export function cardIcon(card) {
  const o = card.objectId && state.objects.find((x) => x.id === card.objectId);
  return o ? objectIcon(o) : WORLD;
}

let returning = false;
const backLabel = (text) => {
  const node = [...$('#btnBackEditor').childNodes].find((n) => n.nodeType === 3 && n.textContent.includes('Back'));
  if (node) node.textContent = text;
};

$('#btnEditShot').onclick = () => {
  if (state.cameraLocked) { toast('The camera is locked. Unlock it in the Objects list to change the angle.'); return; }
  closeExport();
  $('#btnExport').blur();
  enterCameraView();
  backLabel('Back to prompt');
  returning = true;
};

// the camera view can be left with its button or Esc: both drop this class
new MutationObserver(() => {
  if (!returning || document.body.classList.contains('camview')) return;
  returning = false;
  backLabel('Back to editor');
  openExport();
}).observe(document.body, { attributes: true, attributeFilter: ['class'] });

/* four cards fit beside the picture; more than that fold away until asked for */
const SHOWN = 4;
const cards = $('#promptCards');
const more = document.createElement('button');
more.type = 'button';
more.id = 'btnMoreCards';
more.setAttribute('aria-controls', 'promptCards');
cards.after(more);
function syncMore() {
  const extra = cards.children.length - SHOWN, all = cards.classList.contains('all');
  more.hidden = extra <= 0;
  more.textContent = all ? 'Show less' : `Show ${extra} more`;
  more.setAttribute('aria-expanded', String(all));
}
more.onclick = () => { cards.classList.toggle('all'); syncMore(); };
new MutationObserver(syncMore).observe(cards, { childList: true });
syncMore();
