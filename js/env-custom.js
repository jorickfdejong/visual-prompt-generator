import { state } from './state.js';
import { markDirty } from './prompt-panel.js';

/* Detail dropdowns with a "Custom…" choice (ENV_FIELDS with custom: true).
   Choosing Custom shows a text field under the dropdown; what is typed there becomes the value.
   The Custom option carries the typed text as its value, so the dropdown's value is always the real one. */
const details = document.getElementById('envDetails');

function enhance() {
  for (const select of details.querySelectorAll('select[data-env]')) {
    const custom = select.querySelector('option[data-custom]');
    if (!custom || select.nextElementSibling?.classList.contains('envCustomText')) continue;
    const text = document.createElement('input');
    text.type = 'text';
    text.className = 'envCustomText';
    text.style.gridColumn = '2';   // under the dropdown, not under the label
    text.placeholder = 'Describe it, e.g. warm sunset glow';
    text.setAttribute('aria-label', `Custom ${select.closest('.field')?.querySelector('label')?.textContent.replace('*', '').trim().toLowerCase() || 'value'}`);
    text.value = custom.value;
    const show = () => { text.hidden = !custom.selected; };
    show();
    select.after(text);
    select.addEventListener('change', () => { show(); if (custom.selected) text.focus(); });
    text.addEventListener('input', () => {
      custom.value = text.value;
      state.environment[select.dataset.env] = text.value;
      markDirty();
    });
  }
}

new MutationObserver(enhance).observe(details, { childList: true });
enhance();
