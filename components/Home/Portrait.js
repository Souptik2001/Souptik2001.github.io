import { Image } from '@chakra-ui/react';
import { useEffect, useRef } from 'react';
import { createFluidTrail, FLUID_MEDIA } from '../pointerFluid';
import styles from '../../styles/Home.module.css';

// Twice the largest displayed size.
const SIZE = 600;
const FIELD = 144;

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
  const media = window.matchMedia(FLUID_MEDIA);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const mask = document.createElement('canvas');
  mask.width = mask.height = FIELD;
  const ink = mask.getContext('2d');
  if (!ink) return;
  const density = ink.createImageData(FIELD, FIELD);
  let texture;

  function draw(dye, strength) {
    const opacity = 255 * strength;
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
  }

  const trail = createFluidTrail(FIELD, FIELD, draw, () => {
    image.removeAttribute('data-brushing');
    ctx.clearRect(0, 0, SIZE, SIZE);
  });
  const { leave, clear } = trail;

  function move(event) {
    if (!media.matches || event.pointerType !== 'mouse' || !image.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    const x = (event.clientX - rect.left) * FIELD / rect.width;
    const y = (event.clientY - rect.top) * FIELD / rect.height;
    if (!texture) texture = makeTexture();
    if (texture) trail.move(x, y);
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
