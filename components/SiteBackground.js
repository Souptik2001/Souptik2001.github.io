import { useEffect, useRef } from 'react';
import { makeFluid } from './pointerFluid';
import styles from './SiteBackground.module.css';

function attachBackground(canvas) {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let scene, frame, lastFrame, pointer;
  let lastMove = -Infinity;
  // Start just before two of the paths cross.
  let time = 20;

  function createScene() {
    const bounds = canvas.getBoundingClientRect();
    const { width, height } = bounds;
    if (!width || !height) return;
    // Limit continuous work on smaller screens and keep the cells square.
    const budget = Math.min(24576, Math.max(8192, width * height / 48));
    const scale = Math.min(256 / Math.max(width, height), Math.sqrt(budget / (width * height)));
    const cols = Math.max(3, Math.round(width * scale));
    const rows = Math.max(3, Math.round(height * scale));
    canvas.width = cols;
    canvas.height = rows;
    const light = ctx.createImageData(cols, rows);
    const fluid = makeFluid(cols, rows, { turbulence: 1.5, wakeLifetime: 1.4 });
    const sources = Array.from({ length: 4 }, (_, i) => ({ phase: (i + 0.5) * Math.PI / 2 }));
    const radius = 0.75 * Math.min(1.65, Math.max(1, Math.min(cols, rows) / 54));

    function advance(dt) {
      // Independent, crossing paths feed the same velocity and dye as the mouse.
      for (const [i, source] of sources.entries()) {
        const p = source.phase;
        // Let each source ease ahead and fall back without changing its path.
        const t = time + 0.5 * Math.sin(time * 0.24 + p);
        const x = cols * (0.5 + 0.35 * Math.sin(t * (0.069 + i * 0.008) + p) + 0.09 * Math.sin(t * 0.127 + 2 * p));
        const y = rows * (0.5 + 0.35 * Math.cos(t * (0.139 - i * 0.011) + p) + 0.09 * Math.sin(t * 0.171 + 3 * p));
        const amount = 0.46 + 0.07 * Math.sin(time * 0.31 + p);
        fluid.stir(x, y, x - (source.x ?? x), y - (source.y ?? y), amount, radius);
        source.x = x;
        source.y = y;
      }
      draw(fluid.advance(dt));
    }

    function draw(dye) {
      const pixels = light.data;
      for (let i = cols; i < dye.length - cols; i++) {
        // Catch the light along the folds without brightening the entire wake.
        const amount = dye[i];
        const gradient = Math.abs(dye[i + 1] - dye[i - 1]) + Math.abs(dye[i + cols] - dye[i - cols]);
        // A steep drop at the boundary must not create a bright outline.
        const slope = Math.min(gradient, amount * 0.38);
        const sun = Math.min(1, amount * 0.7 + slope * 3.6);
        const offset = i * 4;
        pixels[offset] = 218 + 37 * sun;
        pixels[offset + 1] = 84 + 102 * sun;
        pixels[offset + 2] = 38 + 64 * sun;
        pixels[offset + 3] = 255 * Math.min(1, amount * 1.3 + slope * 0.85);
      }
      ctx.putImageData(light, 0, 0);
    }

    function stirPointer(event) {
      const x = (event.clientX - bounds.left) * cols / width;
      const y = (event.clientY - bounds.top) * rows / height;
      fluid.stir(x, y, pointer ? x - pointer.x : 0, pointer ? y - pointer.y : 0);
      pointer = { x, y };
    }

    return { advance, stirPointer };
  }

  function paint(now) {
    frame = requestAnimationFrame(paint);
    const elapsed = now - lastFrame;
    // Run the slow currents at a lower cadence between mouse strokes.
    if (elapsed < (now - lastMove < 1500 ? 15 : 32)) return;
    lastFrame = now;
    const dt = Math.min(elapsed / 1000, 0.05);
    time += dt * 1.3;
    scene.advance(dt * 0.64);
  }

  function move(event) {
    if (!scene || event.pointerType !== 'mouse') return;
    lastMove = performance.now();
    scene.stirPointer(event);
  }

  function leave() {
    pointer = null;
  }

  function stop() {
    cancelAnimationFrame(frame);
    scene = pointer = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function start() {
    stop();
    if (!motion.matches || document.hidden) return;
    scene = createScene();
    if (!scene) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(paint);
  }

  start();
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('pointercancel', leave);
  window.addEventListener('blur', leave);
  window.addEventListener('resize', start);
  document.addEventListener('visibilitychange', start);
  motion.addEventListener('change', start);
  return () => {
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
    window.removeEventListener('pointercancel', leave);
    window.removeEventListener('blur', leave);
    window.removeEventListener('resize', start);
    document.removeEventListener('visibilitychange', start);
    motion.removeEventListener('change', start);
    stop();
  };
}

export default function SiteBackground() {
  const canvas = useRef(null);
  useEffect(() => attachBackground(canvas.current), []);

  return (
    <div className={styles.background} aria-hidden="true">
      <canvas className={styles.flow} ref={canvas} />
    </div>
  );
}
