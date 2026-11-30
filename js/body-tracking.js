import { $, state } from './state.js';
import { flushPendingSave, markDirty } from './prompt-panel.js';
import { BODY_LANDMARKS, canTrackBody, createBodyPose, visibleLandmark } from './body-pose.js';
import { listenForCapture, supportsVoiceCapture } from './voice-capture.js';
import { applyCapturedPose, createPoseHistory } from './pose-history.js';
import { enterEdit } from './selection.js';
import { markCustomPosture } from './left-panel.js';

const visionPackage = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const model = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
const button = $('#btnBodyTracking');
const voiceStatus = $('#bodyVoiceStatus');
const voiceHeard = $('#bodyVoiceHeard');
const status = $('#bodyTrackingStatus');
const preview = $('#bodyTrackingPreview');
const video = preview.querySelector('video');
const canvas = preview.querySelector('canvas');
const ctx = canvas.getContext('2d');
let session = null;
if (!supportsVoiceCapture) {
  voiceStatus.textContent = 'Voice recognition is unavailable in this browser. Click to capture.';
}

function message(text) {
  if (status.textContent !== text) status.textContent = text;
}

function panelOpen() {
  return state.mode === 'edit' && !state.cameraView && $('#side').dataset.tab === 'scene' && $('#exportModal').hidden;
}

function release(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

function updateButton() {
  button.textContent = session ? 'Capture' : 'Body tracking';
}

export function recordDisplayedBodyPose() {
  const current = session;
  if (!current || current.pendingPose == null) return;
  current.history.record(performance.now(), current.pendingPose);
  current.pendingPose = null;
}

function stop(text = '', pose = null) {
  const current = session;
  session = null;
  if (current) {
    cancelAnimationFrame(current.frame);
    if (pose) {
      applyCapturedPose(current.doll, pose);
    }
    release(current.stream);
    current.stopVoice?.();
    video.pause();
    video.srcObject = null;
    current.detector?.close();
    if (current.moved) {
      markDirty();
      flushPendingSave();
    }
  }
  preview.hidden = true;
  updateButton();
  if (supportsVoiceCapture) voiceStatus.textContent = '';
  voiceHeard.textContent = '';   // what was heard belongs to this tracking session only
  message(text);
}

function capturePose(current, pose) {
  if (!current || session !== current) return;
  if (!pose) {
    message('No pose detected. Try again.');
    return;
  }
  stop('', pose);   // the white flash shows it was captured
  document.dispatchEvent(new CustomEvent('bodyposecaptured'));   // body-timer.js plays the camera flash
}

function syncPanel() {
  const open = panelOpen();
  if (session && (!open || session.doll !== state.editing || state.editing.hidden)) stop();
  updateButton();
}

function draw(points, connections) {
  const w = video.videoWidth, h = video.videoHeight;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.clearRect(0, 0, w, h);
  if (!points) return;
  ctx.strokeStyle = '#fe7fc9';
  ctx.lineWidth = Math.max(2, w / 260);
  ctx.beginPath();
  for (const { start, end } of connections) {
    if (!BODY_LANDMARKS.has(start) || !BODY_LANDMARKS.has(end)) continue;
    const a = points[start], b = points[end];
    if (!visibleLandmark(a) || !visibleLandmark(b)) continue;
    ctx.moveTo(a.x * w, a.y * h);
    ctx.lineTo(b.x * w, b.y * h);
  }
  ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const index of BODY_LANDMARKS) {
    const p = points[index];
    if (!visibleLandmark(p)) continue;
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, Math.max(2, w / 190), 0, 2 * Math.PI);
    ctx.fill();
  }
}

function track(current, time) {
  if (session !== current) return;
  if (!panelOpen() || state.editing !== current.doll || current.doll.hidden) { stop(); return; }
  try {
    if (video.readyState >= 2 && video.currentTime !== current.videoTime && time - current.inferenceTime >= 32) {
      current.videoTime = video.currentTime;
      current.inferenceTime = time;
      const result = current.detector.detectForVideo(video, time);
      const tracked = current.pose(result.worldLandmarks[0], time);
      current.pendingPose = tracked;
      draw(result.landmarks[0], current.connections);
      if (tracked) {
        markCustomPosture(current.doll);
        current.moved = true;
        current.lastPose = time;
        if (status.textContent !== 'No pose detected. Try again.') message('');   // tracking fine: no message (the capture cards say what to do)
      } else if (time - current.lastPose > 350) {
        message('Pose lost. Move so both shoulders are in view.');
      }
    } else if (time - current.inferenceTime > 1500) {
      draw(null, []);
      message('Waiting for a camera frame…');
    }
    current.frame = requestAnimationFrame((next) => track(current, next));
  } catch (error) {
    console.error('Body tracking stopped', error);
    stop('Body tracking stopped unexpectedly. Try starting it again.');
  }
}

const cameraErrors = {
  NotAllowedError: 'Camera access was denied. Allow camera access in your browser settings and try again.',
  SecurityError: 'This browser has disabled camera access for this page.',
  NotFoundError: 'No camera was found. Connect a camera and try again.',
  NotReadableError: 'The camera could not start. Close other apps using it and try again.',
  OverconstrainedError: 'No camera supports the requested settings.',
};

async function startVoice(current) {
  if (!supportsVoiceCapture) return;
  voiceStatus.textContent = 'Waiting for microphone permission…';
  try {
    const microphone = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    // SpeechRecognition opens its own microphone input after permission is granted.
    release(microphone);
  } catch (error) {
    if (session !== current) return;
    const reason = error.name === 'NotAllowedError' ? 'Microphone access was denied.'
      : error.name === 'NotFoundError' ? 'No microphone was found.' : 'The microphone could not start.';
    voiceStatus.textContent = reason + ' Click to capture.';
    return;
  }
  if (session !== current) return;
  voiceStatus.textContent = '';   // the “Listening for capture…” line already covers this
  current.stopVoice = listenForCapture({
    language: /^fa(?:-|$)/i.test(navigator.language ?? '') ? 'fa-IR' : 'en-US',
    poseAt: (time) => current.history.at(time),
    capture: (audioTime, spokenPose) => capturePose(current, audioTime === null ? spokenPose : current.history.at(audioTime)),
    status: (text) => { if (session === current) voiceStatus.textContent = text; },
    heard: (text) => { if (session === current) voiceHeard.textContent = `Heard: “${text}”`; },
  });
}

async function start() {
  const doll = state.selected?.obj;
  if (!doll || doll.hidden) return;
  if (!canTrackBody(doll)) { message('This doll is missing joints required for body tracking.'); return; }
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    message('Camera tracking needs a supported browser on HTTPS or localhost.');
    return;
  }
  if (state.editing !== doll) enterEdit(doll);
  if (!panelOpen()) return;
  const current = { doll, pose: createBodyPose(doll), history: createPoseHistory(doll), videoTime: -1, inferenceTime: -Infinity, lastPose: -Infinity };
  session = current;
  voiceHeard.textContent = '';
  updateButton();
  message('Waiting for camera permission…');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
    });
    if (session !== current) { release(stream); return; }
    current.stream = stream;
    startVoice(current);
    stream.getVideoTracks().forEach((track) => track.addEventListener('ended', () => {
      if (session === current) stop('The camera disconnected. Reconnect it and try again.');
    }, { once: true }));
    video.srcObject = stream;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    preview.hidden = false;
    await video.play();
    if (session !== current) return;
    message('Loading the pose model…');
    const { FilesetResolver, PoseLandmarker } = await import(visionPackage + '/vision_bundle.mjs');
    if (session !== current) return;
    const files = await FilesetResolver.forVisionTasks(visionPackage + '/wasm');
    if (session !== current) return;
    const detector = await PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: model, delegate: 'CPU' },
      runningMode: 'VIDEO', numPoses: 1,
    });
    if (session !== current) { detector.close(); return; }
    current.detector = detector;
    current.connections = PoseLandmarker.POSE_CONNECTIONS;
    message('Keep both shoulders in view to start tracking.');
    current.frame = requestAnimationFrame((time) => track(current, time));
  } catch (error) {
    if (session !== current) return;
    const problem = cameraErrors[error.name];
    if (!problem) console.error('Could not start body tracking', error);
    stop(problem || 'Could not load body tracking. Check your connection and try again.');
  }
}

button.addEventListener('click', () => {
  if (session) captureNow();   // while tracking, the button captures the pose (which also ends tracking)
  else start();
});
// Esc stops tracking without capturing (the doll keeps its last pose); with a countdown running, Esc only cancels that
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !session || document.querySelector('.countdown')) return;
  stop(session.moved ? 'Tracking stopped. The doll keeps its last pose.' : 'Tracking stopped.');
});
function isCaptureClick(event) {
  return session && event.button === 0 && !button.contains(event.target) && !event.target.closest?.('.bodyTimer, .countdown');   // the timer has its own clicks
}
// used by the capture timer (body-timer.js)
export const isTracking = () => !!session;
export const startBodyTracking = () => { if (!session) start(); };
export function captureNow() {
  if (session) capturePose(session, session.history.at(performance.now()));
}

// Prevent the same gesture from orbiting, changing selection or activating a control.
for (const type of ['pointerdown', 'pointerup']) {
  window.addEventListener(type, (event) => {
    if (isCaptureClick(event)) event.stopImmediatePropagation();
  }, true);
}
window.addEventListener('click', (event) => {
  if (!isCaptureClick(event)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const current = session;
  capturePose(current, current.history.at(performance.now()));
}, true);
const observer = new MutationObserver(syncPanel);
observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
observer.observe($('#side'), { attributes: true, attributeFilter: ['data-tab'] });
observer.observe($('#exportModal'), { attributes: true, attributeFilter: ['hidden'] });
observer.observe($('#postureControls'), { childList: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && session) stop(); });
window.addEventListener('pagehide', () => { if (session) stop(); });
syncPanel();
