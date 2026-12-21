import { Image } from '@chakra-ui/react';
import { useEffect, useRef } from 'react';
import styles from '../../styles/Home.module.css';

// Twice the largest displayed size.
const SIZE = 600;
const FADE_MS = 950;

// Simulate in display pixels, then smooth the fine grains on the retina canvas.
const FIELD = SIZE / 2;
const MAX_GRAINS = 30000;

function attachGrainReveal(image, canvas) {
  const media = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const mask = document.createElement('canvas');
  mask.width = mask.height = FIELD;
  const ink = mask.getContext('2d');
  if (!ink) return;
  const density = ink.createImageData(FIELD, FIELD);
  const grains = [];
  let next = 0, tip, frame, lastFrame;

  // Preserve the sunlight and facial detail in the underlying portrait.
  const x = SIZE * 0.49, y = SIZE * 0.39;
  const face = ctx.createRadialGradient(x, y, SIZE * 0.04, x, y, SIZE * 0.19);
  face.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
  face.addColorStop(1, 'transparent');

  function paint(now) {
    frame = null;
    const dt = Math.min(0.04, Math.max(0, now - lastFrame) / 1000);
    lastFrame = now;
    const phase = now * 0.0015;
    const drag = Math.exp(-5 * dt);
    const alpha = density.data;
    alpha.fill(0);
    let alive = false;

    for (const grain of grains) {
      const age = Math.max(0, now - grain.born) / FADE_MS;
      if (age >= 1) continue;
      alive = true;

      // Two scales of crosswise currents curl the wake as pointer momentum fades.
      const { x, y } = grain;
      grain.x += dt * (grain.vx + 46 * Math.sin(y / 14 + phase) + 22 * Math.cos(y / 5 - phase));
      grain.y += dt * (grain.vy + 46 * Math.cos(x / 16 - phase) - 22 * Math.sin(x / 6 + phase) - 9);
      grain.vx *= drag;
      grain.vy *= drag;

      if (grain.x < 0 || grain.y < 0 || grain.x >= FIELD - 1 || grain.y >= FIELD - 1) continue;
      // Share each grain between its four neighbours for smooth subpixel motion.
      const col = Math.floor(grain.x), row = Math.floor(grain.y);
      const u = grain.x - col, v = grain.y - row;
      const i = 4 * (row * FIELD + col) + 3;
      const weight = 320 * (1 - age * age * (3 - 2 * age));
      alpha[i] += weight * (1 - u) * (1 - v);
      alpha[i + 4] += weight * u * (1 - v);
      alpha[i + FIELD * 4] += weight * (1 - u) * v;
      alpha[i + FIELD * 4 + 4] += weight * u * v;
    }
    if (!alive) return clear();

    ink.putImageData(density, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(mask, 0, 0, SIZE, SIZE);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, SIZE, SIZE);
    // The gaps in the full-color photo reveal the live amber CSS blend.
    ctx.globalCompositeOperation = 'source-out';
    ctx.drawImage(image, 0, 0, SIZE, SIZE);
    ctx.globalCompositeOperation = 'source-over';
    if (!image.hasAttribute('data-brushing')) image.setAttribute('data-brushing', '');
    frame = requestAnimationFrame(paint);
  }

  function move(event) {
    if (!media.matches || event.pointerType !== 'mouse' || !image.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    const x = (event.clientX - rect.left) * FIELD / rect.width;
    const y = (event.clientY - rect.top) * FIELD / rect.height;
    const now = performance.now();
    const dx = tip ? x - tip.x : 0, dy = tip ? y - tip.y : 0;
    const distance = Math.hypot(dx, dy);
    if (tip && distance < 0.5) return;
    const momentum = tip ? Math.min(120 / distance, 180 / Math.max(8, now - tip.time)) : 0;

    // Emit along the whole stroke, reusing the oldest grains during long sweeps.
    const count = tip ? Math.ceil(distance * 80) : 4800;
    for (let i = 0; i < count; i++) {
      const grain = grains[next] || (grains[next] = {});
      next = (next + 1) % MAX_GRAINS;
      const t = Math.random();
      const angle = Math.random() * 2 * Math.PI;
      const radius = 16 * Math.sqrt(-2 * Math.log(1 - Math.random()));
      grain.x = x - dx * t + Math.cos(angle) * radius;
      grain.y = y - dy * t + Math.sin(angle) * radius;
      grain.vx = dx * momentum;
      grain.vy = dy * momentum;
      grain.born = now;
    }
    tip = { x, y, time: now };
    if (!frame) {
      lastFrame = now;
      frame = requestAnimationFrame(paint);
    }
  }

  function leave() {
    tip = null;
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = tip = null;
    grains.length = next = 0;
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
  useEffect(() => attachGrainReveal(image.current, canvas.current), []);

  return (
    <>
      <Image ref={image} src="/souptik-portrait.webp?v=3732d280" alt="Souptik Datta" className={styles.portrait} />
      <canvas ref={canvas} className={styles.portraitReveal} width={SIZE} height={SIZE} aria-hidden="true" />
    </>
  );
}
