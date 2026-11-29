const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const supportsVoiceCapture = !!Recognition;

function clockTime(time) {
  if (!Number.isFinite(time) || time <= 0) return null;
  return time >= performance.timeOrigin ? time - performance.timeOrigin : time;
}

function captureCommand(transcript) {
  const word = transcript.normalize('NFKC').toLowerCase()
    .replaceAll('ك', 'ک').replace(/[\p{P}\p{M}\s\u200c\u200d]/gu, '');
  return word === 'capture' || word === 'کپچر';
}

export function listenForCapture({ capture, poseAt, status, heard, language }) {
  let recognition;
  try {
    recognition = new Recognition();
  } catch {
    status('Voice capture could not start. Use Capture Pose instead.');
    return;
  }
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;
  let closed = false;
  let restart;
  let utterance = null;
  let startedAt = 0;
  let briefSessions = 0;
  const cue = language === 'fa-IR' ? 'کپچر' : 'capture';
  const remember = (time) => ({ pose: poseAt(time) });

  function start() {
    if (closed) return;
    try {
      startedAt = performance.now();
      recognition.start();
    } catch {
      closed = true;
      status('Voice capture could not start. Use Capture Pose instead.');
    }
  }

  recognition.onstart = () => status(`Listening for “${cue}”.`);
  recognition.onsoundstart = (event) => {
    utterance ??= remember(clockTime(event.timeStamp) ?? performance.now());
  };
  recognition.onspeechstart = (event) => {
    utterance = remember(clockTime(event.timeStamp) ?? performance.now());
  };
  recognition.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result[0]?.transcript.trim();
      if (!transcript) continue;
      if (!result.isFinal) {
        utterance ??= remember(clockTime(event.timeStamp) ?? performance.now());
        continue;
      }
      briefSessions = 0;
      heard(transcript);
      const pose = utterance?.pose ?? null;
      utterance = null;
      if (captureCommand(transcript)) {
        // The standard result event's timeStamp measures result delivery, not audio.
        capture(clockTime(result.audioTimestamp ?? event.audioTimestamp), pose);
        return;
      }
    }
  };
  recognition.onerror = ({ error }) => {
    if (closed || error === 'no-speech') return;
    closed = true;
    const reason = {
      'not-allowed': 'The browser blocked speech recognition.',
      'service-not-allowed': 'The browser’s speech recognition service is blocked.',
      'audio-capture': 'Speech recognition could not open the microphone.',
      'language-not-supported': 'Speech recognition does not support this language.',
      network: 'The speech recognition service could not be reached.',
    }[error] || `Voice recognition stopped (${error}).`;
    status(reason + ' Use Capture Pose instead.');
  };
  recognition.onend = () => {
    utterance = null;
    if (closed) return;
    briefSessions = performance.now() - startedAt < 1000 ? briefSessions + 1 : 0;
    if (briefSessions >= 3) {
      closed = true;
      status('Speech recognition stopped repeatedly. Use Capture Pose instead.');
      return;
    }
    status('Restarting voice listening…');
    restart = setTimeout(start, 300);
  };
  start();

  return () => {
    closed = true;
    clearTimeout(restart);
    recognition.onstart = recognition.onsoundstart = recognition.onspeechstart = recognition.onresult = recognition.onerror = recognition.onend = null;
    try { recognition.abort(); } catch { /* the service may already be closed */ }
  };
}
