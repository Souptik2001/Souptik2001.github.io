import { useEffect, useRef } from 'react';
import { createFluidTrail, FLUID_MEDIA } from './pointerFluid';
import styles from './SiteBackground.module.css';

function attachBackground(canvas) {
  const media = window.matchMedia(FLUID_MEDIA);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let trail, bounds, scaleX, scaleY;

  function createTrail() {
    // Keep cells square and cap the work even on large, high-DPI displays.
    bounds = canvas.getBoundingClientRect();
    const { width, height } = bounds;
    if (!width || !height) return;
    const scale = Math.min(256 / Math.max(width, height), Math.sqrt(24576 / (width * height)));
    const cols = Math.max(3, Math.round(width * scale));
    const rows = Math.max(3, Math.round(height * scale));
    canvas.width = cols;
    canvas.height = rows;
    scaleX = cols / width;
    scaleY = rows / height;
    const light = ctx.createImageData(cols, rows);

    function draw(dye, strength) {
      const pixels = light.data;
      for (let i = cols; i < dye.length - cols; i++) {
        // Catch the light along the folds without brightening the entire wake.
        const amount = dye[i];
        const slope = Math.abs(dye[i + 1] - dye[i - 1]) + Math.abs(dye[i + cols] - dye[i - cols]);
        const sun = Math.min(1, amount * 0.7 + slope * 1.8);
        const offset = i * 4;
        pixels[offset] = 218 + 37 * sun;
        pixels[offset + 1] = 84 + 102 * sun;
        pixels[offset + 2] = 38 + 64 * sun;
        pixels[offset + 3] = 255 * strength * Math.min(1, amount * 1.3 + slope * 0.85);
      }
      ctx.putImageData(light, 0, 0);
    }

    return createFluidTrail(cols, rows, draw, () => ctx.clearRect(0, 0, cols, rows));
  }

  function move(event) {
    if (!media.matches || event.pointerType !== 'mouse') return;
    if (!trail) trail = createTrail();
    if (trail) trail.move((event.clientX - bounds.left) * scaleX, (event.clientY - bounds.top) * scaleY);
  }

  function leave() {
    trail?.leave();
  }

  function reset() {
    trail?.clear();
    trail = null;
  }

  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('pointercancel', reset);
  window.addEventListener('resize', reset);
  window.addEventListener('blur', reset);
  media.addEventListener('change', reset);
  return () => {
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
    window.removeEventListener('pointercancel', reset);
    window.removeEventListener('resize', reset);
    window.removeEventListener('blur', reset);
    media.removeEventListener('change', reset);
    reset();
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
