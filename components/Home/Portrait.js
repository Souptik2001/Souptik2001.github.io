import { Image } from '@chakra-ui/react';
import { useEffect, useRef } from 'react';
import styles from '../../styles/Home.module.css';

// Twice the largest displayed size.
const SIZE = 600;
const FIELD = 144;
const FADE_MS = 1500;

// A small 2D fluid grid. Velocities are measured in cells per second.
function makeFluid() {
  const n = FIELD;
  const field = () => new Float32Array(n * n);
  let u = field(), v = field(), dye = field();
  let nextU = field(), nextV = field(), nextDye = field();
  const curl = field(), pressure = field(), divergence = field();

  function stir(x, y, dx, dy) {
    const distance = Math.hypot(dx, dy);
    // Spread the impulse along the stroke, even across sparse mouse events.
    const steps = Math.max(1, Math.ceil(distance / 3));
    const force = Math.min(17, 320 / Math.max(1, distance)) / steps;
    for (let step = 0; step < steps; step++) {
      const cx = x - dx * step / steps, cy = y - dy * step / steps;
      // Vary the sideways push so even a straight stroke sheds small vortices.
      const turn = 0.72 * Math.sin(cx * 0.17 + cy * 0.09) + 0.54 * Math.cos(cy * 0.26 - cx * 0.1);
      for (let j = Math.max(1, Math.floor(cy - 26)); j < Math.min(n - 1, cy + 26); j++) {
        for (let i = Math.max(1, Math.floor(cx - 26)); i < Math.min(n - 1, cx + 26); i++) {
          const k = j * n + i;
          const weight = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / 84);
          u[k] += (dx - dy * turn) * force * weight;
          v[k] += (dy + dx * turn) * force * weight;
          dye[k] = Math.max(dye[k], weight * weight);
        }
      }
    }
  }

  function sample(data, k, a, b) {
    return (1 - b) * ((1 - a) * data[k] + a * data[k + 1])
      + b * ((1 - a) * data[k + n] + a * data[k + n + 1]);
  }

  function advance(dt) {
    // Restore small eddies that would otherwise blur as the flow is resampled.
    for (let j = 1; j < n - 1; j++) {
      for (let k = j * n + 1; k < (j + 1) * n - 1; k++) {
        curl[k] = (v[k + 1] - v[k - 1] - u[k + n] + u[k - n]) * 0.5;
      }
    }
    for (let j = 1; j < n - 1; j++) {
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i;
        const gx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1]);
        const gy = Math.abs(curl[k + n]) - Math.abs(curl[k - n]);
        const spin = 20 * dt * curl[k] / (Math.sqrt(gx * gx + gy * gy) + 0.001);
        u[k] += gy * spin;
        v[k] -= gx * spin;
      }
    }

    // Solve for pressure and subtract its gradient to keep the flow incompressible.
    for (let j = 1; j < n - 1; j++) {
      for (let k = j * n + 1; k < (j + 1) * n - 1; k++) {
        divergence[k] = (u[k + 1] - u[k - 1] + v[k + n] - v[k - n]) * 0.5;
      }
    }
    for (let pass = 0; pass < 12; pass++) {
      for (let j = 1; j < n - 1; j++) {
        for (let k = j * n + 1; k < (j + 1) * n - 1; k++) {
          pressure[k] = (pressure[k - 1] + pressure[k + 1] + pressure[k - n] + pressure[k + n] - divergence[k]) * 0.25;
        }
      }
    }
    for (let j = 1; j < n - 1; j++) {
      for (let k = j * n + 1; k < (j + 1) * n - 1; k++) {
        u[k] -= (pressure[k + 1] - pressure[k - 1]) * 0.5;
        v[k] -= (pressure[k + n] - pressure[k - n]) * 0.5;
      }
    }

    // Trace each cell back through the flow to carry both velocity and dye.
    const drag = Math.exp(-1.6 * dt), fade = Math.exp(-0.95 * dt);
    for (let j = 1; j < n - 1; j++) {
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i;
        const x = Math.max(0, Math.min(n - 1.001, i - dt * u[k]));
        const y = Math.max(0, Math.min(n - 1.001, j - dt * v[k]));
        const col = Math.floor(x), row = Math.floor(y);
        const from = row * n + col, a = x - col, b = y - row;
        nextU[k] = sample(u, from, a, b) * drag;
        nextV[k] = sample(v, from, a, b) * drag;
        nextDye[k] = sample(dye, from, a, b) * fade;
      }
    }
    [u, nextU] = [nextU, u];
    [v, nextV] = [nextV, v];
    [dye, nextDye] = [nextDye, dye];
    return dye;
  }

  return { stir, advance };
}

function makeTexture() {
  // A faint, fixed texture at native resolution keeps the fluid from sparkling.
  const texture = document.createElement('canvas');
  texture.width = texture.height = SIZE;
  const grain = texture.getContext('2d');
  if (!grain) return;
  const noise = grain.createImageData(SIZE, SIZE);
  for (let i = 3; i < noise.data.length; i += 4) noise.data[i] = Math.random() * 14;
  grain.putImageData(noise, 0, 0);
  // Retain the original light on the face.
  const x = SIZE * 0.49, y = SIZE * 0.39;
  const face = grain.createRadialGradient(x, y, SIZE * 0.04, x, y, SIZE * 0.19);
  face.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
  face.addColorStop(1, 'transparent');
  grain.fillStyle = face;
  grain.fillRect(0, 0, SIZE, SIZE);
  return texture;
}

function attachFluidReveal(image, canvas) {
  const media = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const mask = document.createElement('canvas');
  mask.width = mask.height = FIELD;
  const ink = mask.getContext('2d');
  if (!ink) return;
  const density = ink.createImageData(FIELD, FIELD);
  let fluid, texture, tip, frame, lastFrame, lastMove;

  function paint(now) {
    const idle = Math.max(0, now - lastMove) / FADE_MS;
    if (idle >= 1) return clear();
    const dt = Math.min(0.033, Math.max(0, now - lastFrame) / 1000);
    lastFrame = now;
    const dye = fluid.advance(dt);
    const opacity = 255 * (1 - idle * idle * (3 - 2 * idle));
    for (let k = 0; k < dye.length; k++) {
      density.data[k * 4 + 3] = opacity * Math.min(1, dye[k] * 1.85);
    }
    ink.putImageData(density, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(mask, 0, 0, SIZE, SIZE);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(texture, 0, 0);
    // The fluid reveals the photo blended with the moving amber background.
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
    if (tip && tip.x === x && tip.y === y) return;
    lastMove = performance.now();
    if (!texture) texture = makeTexture();
    if (!texture) return;
    if (!fluid) {
      fluid = makeFluid();
      lastFrame = lastMove;
      frame = requestAnimationFrame(paint);
    }
    fluid.stir(x, y, tip ? x - tip.x : 0, tip ? y - tip.y : 0);
    tip = { x, y };
  }

  function leave() {
    tip = null;
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = tip = fluid = null;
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
  useEffect(() => attachFluidReveal(image.current, canvas.current), []);

  return (
    <>
      <Image ref={image} src="/souptik-portrait.webp?v=3732d280" alt="Souptik Datta" className={styles.portrait} />
      <canvas ref={canvas} className={styles.portraitReveal} width={SIZE} height={SIZE} aria-hidden="true" />
    </>
  );
}
