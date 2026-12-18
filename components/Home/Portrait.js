import { Image } from '@chakra-ui/react';
import { useEffect, useRef } from 'react';
import styles from '../../styles/Home.module.css';

// Twice the largest displayed size.
const SIZE = 600;
const FADE_MS = 950;

const CELL = 10;
const COUNT = SIZE / CELL;

// Vary the edge and fade once per tile so a stationary pointer never flickers.
function makeGrid() {
  return Array.from({ length: COUNT * COUNT }, (_, index) => {
    const x = index % COUNT;
    const y = Math.floor(index / COUNT);
    // Keep some of the original light across the face, even on dark backgrounds.
    const distance = Math.hypot((x + 0.5) / COUNT - 0.49, (y + 0.5) / COUNT - 0.39);
    return {
      x, y,
      opacity: 1 - 0.48 * Math.max(0, Math.min(1, (0.19 - distance) / 0.15)),
      radius: COUNT * (0.1 + Math.random() * 0.1),
      duration: FADE_MS * (0.5 + Math.random() * 0.5),
      held: false,
      released: -Infinity,
    };
  });
}

function attachPixelReveal(image, canvas) {
  const media = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let grid, tip, frame;

  function paint(now) {
    frame = null;
    ctx.clearRect(0, 0, SIZE, SIZE);
    let fading = false;
    for (const tile of grid) {
      const age = Math.max(0, now - tile.released);
      if (!tile.held && age >= tile.duration) continue;
      if (!tile.held) fading = true;
      const level = tile.held ? 1 : Math.ceil(5 * (1 - age / tile.duration)) / 5;
      ctx.globalAlpha = tile.opacity * level;
      ctx.fillRect(tile.x * CELL, tile.y * CELL, CELL, CELL);
    }
    if (!fading && !tip) return clear();

    // Cut the pixels out of the full-color photo to expose the live CSS blend.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-out';
    ctx.drawImage(image, 0, 0, SIZE, SIZE);
    ctx.globalCompositeOperation = 'source-over';
    if (!image.hasAttribute('data-brushing')) image.setAttribute('data-brushing', '');
    if (fading) frame = requestAnimationFrame(paint);
  }

  function move(event) {
    if (!media.matches || event.pointerType !== 'mouse' || !image.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * COUNT / rect.width);
    const y = Math.floor((event.clientY - rect.top) * COUNT / rect.height);
    if (tip && x === tip.x && y === tip.y) return;
    if (!grid) grid = makeGrid();

    // Include every tile crossed between pointer events, even on fast sweeps.
    const dx = tip ? tip.x - x : 0;
    const dy = tip ? tip.y - y : 0;
    const lengthSquared = dx * dx + dy * dy;
    const now = performance.now();
    for (const tile of grid) {
      const px = tile.x - x, py = tile.y - y;
      const t = lengthSquared ? Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSquared)) : 0;
      tile.held = px * px + py * py <= tile.radius ** 2;
      if (!tile.held && (px - dx * t) ** 2 + (py - dy * t) ** 2 <= tile.radius ** 2) {
        tile.released = now;
      }
    }
    tip = { x, y };
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function leave() {
    if (!tip) return;
    const now = performance.now();
    for (const tile of grid) {
      if (!tile.held) continue;
      tile.held = false;
      tile.released = now;
    }
    tip = null;
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = tip = null;
    grid = null;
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
  useEffect(() => attachPixelReveal(image.current, canvas.current), []);

  return (
    <>
      <Image ref={image} src="/souptik-portrait.webp?v=3732d280" alt="Souptik Datta" className={styles.portrait} />
      <canvas ref={canvas} className={styles.portraitReveal} width={SIZE} height={SIZE} aria-hidden="true" />
    </>
  );
}
