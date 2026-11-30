// Body tracking capture timer: set the seconds (10 by default), press Start timer and get
// into position. A big camera-style countdown runs over the view, and the pose is captured when it reaches zero.
// Also tells people plainly that they can say "capture" or click to capture.
import { $ } from './state.js';
import { captureNow, isTracking, startBodyTracking } from './body-tracking.js';

const box = $('#bodyTracking');
box.querySelector('.row').insertAdjacentHTML('afterend', `
  <div class="bodyTimer">
    <p class="captureWaysTitle">Capture the pose by</p>
    <div class="captureWays">
      <div class="captureCard">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg>
        <span><b>Say “capture”</b> out loud</span>
      </div>
      <div class="captureCard">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 7-6 2-2 6z"/></svg>
        <span><b>Click</b> anywhere in the view</span>
      </div>
    </div>
    <p class="captureWaysTitle">Or use a timer</p>
    <div class="timerRow" role="group" aria-label="Capture timer">
      <label class="timerField"><input type="number" min="1" max="60" step="1" value="10" aria-label="Timer in seconds"><span>s</span></label>
      <button type="button" class="timerStart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.4 5.3A10 10 0 1 1 4.9 5.9"/><circle cx="12.6" cy="2.4" r="1.9" fill="currentColor" stroke="none"/><path d="M6.05 1.4L13.55 11.56A1.9 1.9 0 1 1 10.25 13.44L5.35 1.8Z" fill="currentColor" stroke="none"/></svg>Start timer</button>
    </div>
  </div>`);
const timer = box.querySelector('.bodyTimer');
timer.querySelector('.captureWays').after($('#bodyVoiceStatus'), $('#bodyVoiceHeard'));   // a microphone problem takes the place of “Listening…”   // “Heard: …” sits right under the two cards
const input = timer.querySelector('input');

const seconds = () => Math.min(60, Math.max(1, Math.round(+input.value) || 10));
input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') start(); });   // typing must not trigger shortcuts
timer.querySelector('.timerStart').addEventListener('click', () => start());

// the countdown over the view: a ring that empties, a hand that sweeps once a second, and the seconds left
const R = 54, C = 2 * Math.PI * R;
let run = null;

function stopCountdown() {
  if (!run) return;
  cancelAnimationFrame(run.frame);
  run.el.remove();
  run = null;
}

function start() {
  stopCountdown();
  startBodyTracking();
  if (!isTracking()) return;   // no camera support: body-tracking.js already says why
  const total = seconds();
  const el = document.createElement('div');
  el.className = 'countdown';
  el.setAttribute('role', 'timer');
  el.innerHTML = `<div class="countdownDial">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="cdTrack" cx="60" cy="60" r="${R}"/>
        <circle class="cdRing" cx="60" cy="60" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="0"/>
        <line class="cdHand" x1="60" y1="60" x2="60" y2="14"/>
      </svg>
      <b class="cdNum">${total}</b>
    </div>
    <p class="cdHint">Get into position… <button type="button" class="cdCancel">Cancel</button></p>`;
  $('#viewport').append(el);
  el.querySelector('.cdCancel').addEventListener('click', stopCountdown);
  const ring = el.querySelector('.cdRing'), hand = el.querySelector('.cdHand'), num = el.querySelector('.cdNum');
  const t0 = performance.now();
  run = { el, frame: 0 };
  const tick = (now) => {
    if (!run || run.el !== el) return;
    if (!isTracking()) { stopCountdown(); return; }   // tracking stopped (Done, Stop, panel closed)
    const gone = (now - t0) / 1000, left = total - gone;
    if (left <= 0) {
      stopCountdown();
      captureNow();
      return;
    }
    ring.setAttribute('stroke-dashoffset', String(C * (gone / total)));
    hand.setAttribute('transform', `rotate(${(gone % 1) * 360} 60 60)`);
    const shown = String(Math.ceil(left));
    if (num.textContent !== shown) { num.textContent = shown; num.classList.remove('tick'); void num.offsetWidth; num.classList.add('tick'); }
    run.frame = requestAnimationFrame(tick);
  };
  run.frame = requestAnimationFrame(tick);
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && run) stopCountdown(); });

// when the pose is captured, the view flashes white and fades back, like a photo being taken
document.addEventListener('bodyposecaptured', () => {
  $('#viewport .snapFlash')?.remove();
  const el = document.createElement('div');
  el.className = 'snapFlash';
  el.setAttribute('aria-hidden', 'true');
  $('#viewport').append(el);
  el.addEventListener('animationend', () => el.remove());
});

// the how-to line and the timer belong to body tracking: only shown while it is on
// (body-tracking.js rewrites the button's text whenever tracking starts or stops)
const trackButton = $('#btnBodyTracking');
function syncShown() {
  timer.hidden = !isTracking();
  document.body.classList.toggle('bodyTrackingOn', isTracking());   // the posing panel then shows only body tracking
}
new MutationObserver(syncShown).observe(trackButton, { childList: true, characterData: true, subtree: true });
syncShown();
