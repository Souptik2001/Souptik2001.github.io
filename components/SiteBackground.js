import { useEffect, useRef } from 'react';
import styles from './SiteBackground.module.css';

export default function SiteBackground() {
  const lightRef = useRef(null);

  useEffect(() => {
    const light = lightRef.current;
    const media = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');

    function reset() {
      light.removeAttribute('data-active');
    }

    function move(event) {
      if (!media.matches || event.pointerType !== 'mouse') {
        reset();
        return;
      }

      light.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      light.setAttribute('data-active', '');
    }

    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);
    media.addEventListener('change', reset);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
      media.removeEventListener('change', reset);
    };
  }, []);

  return (
    <div className={styles.background} aria-hidden="true">
      <div className={styles.light} ref={lightRef} />
    </div>
  );
}
