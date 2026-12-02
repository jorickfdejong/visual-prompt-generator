/* =====================================================================
   WELCOME COMPARE (Figma "dialog-content"): the picture in the welcome window shows the doll scene and the AI result
   on top of each other. Dragging left and right moves the cut between them. Pictures in assets/welcome/.
   ===================================================================== */
const START = 0.515;   // where the cut starts (share of the width), as in the design
const HINT = { delay: 700, every: 4500, length: 1600, reach: 0.08 };   // the cut sways a little until someone drags it

// fills `slide` with the comparison
export function welcomeCompare(slide) {
  slide.classList.add('welcomeCompare');
  slide.innerHTML = `
    <div class="wcLayer"><img class="wcResult" src="assets/welcome/compare-result.jpg" alt="" draggable="false"></div>
    <div class="wcLayer wcSceneLayer"><div class="wcScene"><img src="assets/welcome/compare-scene.jpg" alt="" draggable="false"></div></div>
    <div class="wcHandle"><span></span></div>`;
  const setCut = (p) => slide.style.setProperty('--cut', `${(Math.min(1, Math.max(0, p)) * 100).toFixed(2)}%`);
  setCut(START);
  // hint: sway left and right around the start, every few seconds, until the first drag
  let hintTimer = 0, hintFrame = 0;
  const sway = () => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / HINT.length);
      setCut(START + Math.sin(k * Math.PI * 2) * HINT.reach * Math.sin(k * Math.PI));   // eases in and out
      if (k < 1) hintFrame = requestAnimationFrame(step);
    };
    hintFrame = requestAnimationFrame(step);
  };
  const stopHint = () => { clearTimeout(hintTimer); clearInterval(hintTimer); cancelAnimationFrame(hintFrame); slide.classList.add('used'); };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hintTimer = setTimeout(() => { sway(); hintTimer = setInterval(sway, HINT.every); }, HINT.delay);
  }
  const follow = (e) => {
    const r = slide.getBoundingClientRect();
    setCut((e.clientX - r.left) / r.width);
  };
  slide.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    slide.setPointerCapture(e.pointerId);
    slide.classList.add('dragging');
    stopHint();
    follow(e);
  });
  slide.addEventListener('pointermove', (e) => { if (slide.hasPointerCapture(e.pointerId)) follow(e); });
  const stop = (e) => { if (slide.hasPointerCapture(e.pointerId)) slide.releasePointerCapture(e.pointerId); slide.classList.remove('dragging'); };
  slide.addEventListener('pointerup', stop);
  slide.addEventListener('pointercancel', stop);
}
