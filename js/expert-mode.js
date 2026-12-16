/* Generate prompt, step 1: the fold-out sections (prompt text, what to include, tuples) stay hidden
   until "Expert mode" is clicked. The choice is remembered. */
const KEY = 'vpg.expertMode';
const page = document.querySelector('#exportModal .wizPage[data-step="1"]');
const btn = document.getElementById('btnExpert');

function set(on) {
  page.classList.toggle('expert', on);
  btn.setAttribute('aria-expanded', String(on));
  btn.textContent = on ? 'Hide full prompt' : 'Show full prompt';
  try { localStorage.setItem(KEY, on ? '1' : ''); } catch { /* not remembered */ }
}

let stored = false;
try { stored = !!localStorage.getItem(KEY); } catch { /* not remembered */ }
set(stored);
btn.onclick = () => {
  const on = !page.classList.contains('expert');
  set(on);
  // the sections open below the window's fold (the top part keeps its full height), so scroll down to them
  if (on) {
    const body = page.closest('.modalBody');
    body.scrollTo({ top: body.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
};
