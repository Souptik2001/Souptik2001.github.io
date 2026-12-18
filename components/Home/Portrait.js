import { Image } from '@chakra-ui/react';
import { useEffect, useRef } from 'react';
import styles from '../../styles/Home.module.css';

// Twice the largest displayed size.
const SIZE = 600;
const FADE_MS = 950;

// Group the bristles into uneven tufts and reuse this tip so it never flickers.
function makeBrush() {
  const brush = document.createElement('canvas');
  brush.width = 240;
  brush.height = 190;
  const ctx = brush.getContext('2d');
  for (let y = 0; y < brush.height; y += 6) {
    const edge = Math.abs(y - 95) / 95;
    const center = 120 + (95 - y) * 0.18;
    const length = 72 + Math.random() * 22 - edge ** 3 * 47;
    for (let j = 0; j < 6; j++) {
      if (Math.random() < edge ** 5 * 0.8) continue;
      const left = center - length + (Math.random() - 0.6) * 38;
      const right = center + length + (Math.random() - 0.4) * 38;
      ctx.globalAlpha = 1 - Math.random() * edge ** 2;
      ctx.fillRect(left, y + j, right - left, 1);
      ctx.fillRect(right + Math.random() * 14, y + j, Math.random() * 9, 1);
    }
  }
  return brush;
}

function attachBrush(image, canvas) {
  const media = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Keep facial detail when the darkest part of the background passes behind it.
  const x = SIZE * 0.49, y = SIZE * 0.39;
  const face = ctx.createRadialGradient(x, y, SIZE * 0.04, x, y, SIZE * 0.19);
  face.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
  face.addColorStop(1, 'transparent');

  let brush, tip, frame;
  let trail = [];

  function paint(now) {
    frame = null;
    trail = trail.filter(mark => now - mark.time < FADE_MS);
    if (!trail.length && !tip) return clear();

    ctx.clearRect(0, 0, SIZE, SIZE);

    function stamp(mark, opacity) {
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.angle);
      ctx.scale(mark.stretch, 1 / Math.sqrt(mark.stretch));
      ctx.globalAlpha = opacity;
      ctx.drawImage(brush, -brush.width / 2, -brush.height / 2);
      ctx.restore();
    }

    for (const mark of trail) {
      stamp(mark, (1 - Math.max(0, now - mark.time) / FADE_MS) ** 2);
    }
    if (tip) stamp(tip, 1);

    // The full-color photo covers everything except the brush path. Under it
    // CSS blends the same image with the moving page, even while the tip rests.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.globalCompositeOperation = 'source-out';
    ctx.drawImage(image, 0, 0, SIZE, SIZE);
    ctx.globalCompositeOperation = 'source-over';
    if (!image.hasAttribute('data-brushing')) image.setAttribute('data-brushing', '');
    if (trail.length) frame = requestAnimationFrame(paint);
  }

  function move(event) {
    if (!media.matches || event.pointerType !== 'mouse' || !image.naturalWidth) return;
    if (!brush) brush = makeBrush();
    const rect = image.getBoundingClientRect();
    const x = (event.clientX - rect.left) * SIZE / rect.width;
    const y = (event.clientY - rect.top) * SIZE / rect.height;
    const time = performance.now();
    let angle = -0.4;
    let stretch = 1;
    if (tip) {
      const dx = x - tip.x, dy = y - tip.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 4) return;
      const speed = distance / Math.max(8, time - tip.time);
      stretch += Math.min(0.65, speed * 0.18);
      // A brush has two ends. Take the shorter turn when changing direction.
      const turn = Math.atan2(dy, dx) - tip.angle;
      angle = tip.angle + Math.atan2(Math.sin(2 * turn), Math.cos(2 * turn)) * 0.22;
      trail.push({ ...tip, time });
      // Bridge sparse pointer events during fast sweeps.
      for (let step = 72; step < distance; step += 72) {
        trail.push({ x: tip.x + dx * step / distance, y: tip.y + dy * step / distance, angle, stretch, time });
      }
    }
    tip = { x, y, angle, stretch, time };
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function leave() {
    if (!tip) return;
    trail.push({ ...tip, time: performance.now() });
    tip = null;
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = tip = null;
    trail = [];
    image.removeAttribute('data-brushing');
    ctx.clearRect(0, 0, SIZE, SIZE);
  }

  image.addEventListener('pointermove', move);
  image.addEventListener('pointerleave', leave);
  image.addEventListener('pointercancel', clear);
  window.addEventListener('scroll', leave, { passive: true });
  window.addEventListener('blur', clear);
  media.addEventListener('change', clear);
  return () => {
    image.removeEventListener('pointermove', move);
    image.removeEventListener('pointerleave', leave);
    image.removeEventListener('pointercancel', clear);
    window.removeEventListener('scroll', leave);
    window.removeEventListener('blur', clear);
    media.removeEventListener('change', clear);
    clear();
  };
}

export default function Portrait() {
  const image = useRef(null);
  const canvas = useRef(null);
  useEffect(() => attachBrush(image.current, canvas.current), []);

  return (
    <>
      <Image ref={image} src="/souptik-portrait.webp?v=3732d280" alt="Souptik Datta" className={styles.portrait} />
      <canvas ref={canvas} className={styles.portraitReveal} width={SIZE} height={SIZE} aria-hidden="true" />
    </>
  );
}
