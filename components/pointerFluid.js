export const FLUID_MEDIA = '(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)';
const FADE_MS = 1500;

// A small 2D fluid grid. Velocities are measured in cells per second.
export function makeFluid(width, height, { turbulence = 1, wakeLifetime = 1 } = {}) {
  const field = () => new Float32Array(width * height);
  let u = field(), v = field(), dye = field();
  let nextU = field(), nextV = field(), nextDye = field();
  const curl = field(), pressure = field(), divergence = field();

  function stir(x, y, dx, dy, amount = 1, radius = 1) {
    const distance = Math.hypot(dx, dy);
    // Spread the impulse along the stroke, even across sparse mouse events.
    const steps = Math.max(1, Math.ceil(distance / 3));
    const force = Math.min(17, 320 / Math.max(1, distance)) / steps;
    const reach = Math.ceil(26 * radius);
    const spread = 84 * radius * radius;
    for (let step = 0; step < steps; step++) {
      const cx = x - dx * step / steps, cy = y - dy * step / steps;
      // Vary the sideways push so even a straight stroke sheds small vortices.
      const turn = 0.72 * Math.sin(cx * 0.17 + cy * 0.09) + 0.54 * Math.cos(cy * 0.26 - cx * 0.1);
      for (let j = Math.max(1, Math.floor(cy - reach)); j < Math.min(height - 1, cy + reach); j++) {
        for (let i = Math.max(1, Math.floor(cx - reach)); i < Math.min(width - 1, cx + reach); i++) {
          const k = j * width + i;
          const weight = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / spread);
          u[k] += (dx - dy * turn) * force * weight;
          v[k] += (dy + dx * turn) * force * weight;
          dye[k] = Math.max(dye[k], amount * weight * weight);
        }
      }
    }
  }

  function sample(data, k, a, b) {
    return (1 - b) * ((1 - a) * data[k] + a * data[k + 1])
      + b * ((1 - a) * data[k + width] + a * data[k + width + 1]);
  }

  function advance(dt) {
    // Restore small eddies that would otherwise blur as the flow is resampled.
    for (let j = 1; j < height - 1; j++) {
      for (let k = j * width + 1; k < (j + 1) * width - 1; k++) {
        curl[k] = (v[k + 1] - v[k - 1] - u[k + width] + u[k - width]) * 0.5;
      }
    }
    for (let j = 1; j < height - 1; j++) {
      for (let i = 1; i < width - 1; i++) {
        const k = j * width + i;
        const gx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1]);
        const gy = Math.abs(curl[k + width]) - Math.abs(curl[k - width]);
        const spin = 20 * turbulence * dt * curl[k] / (Math.sqrt(gx * gx + gy * gy) + 0.001);
        u[k] += gy * spin;
        v[k] -= gx * spin;
      }
    }

    // Solve for pressure and subtract its gradient to keep the flow incompressible.
    for (let j = 1; j < height - 1; j++) {
      for (let k = j * width + 1; k < (j + 1) * width - 1; k++) {
        divergence[k] = (u[k + 1] - u[k - 1] + v[k + width] - v[k - width]) * 0.5;
      }
    }
    for (let pass = 0; pass < 12; pass++) {
      for (let j = 1; j < height - 1; j++) {
        for (let k = j * width + 1; k < (j + 1) * width - 1; k++) {
          pressure[k] = (pressure[k - 1] + pressure[k + 1] + pressure[k - width] + pressure[k + width] - divergence[k]) * 0.25;
        }
      }
    }
    for (let j = 1; j < height - 1; j++) {
      for (let k = j * width + 1; k < (j + 1) * width - 1; k++) {
        u[k] -= (pressure[k + 1] - pressure[k - 1]) * 0.5;
        v[k] -= (pressure[k + width] - pressure[k - width]) * 0.5;
      }
    }

    // Trace each cell back through the flow to carry both velocity and dye.
    const drag = Math.exp(-1.6 * dt), fade = Math.exp(-0.95 * dt / wakeLifetime);
    for (let j = 1; j < height - 1; j++) {
      for (let i = 1; i < width - 1; i++) {
        const k = j * width + i;
        const x = Math.max(0, Math.min(width - 1.001, i - dt * u[k]));
        const y = Math.max(0, Math.min(height - 1.001, j - dt * v[k]));
        const col = Math.floor(x), row = Math.floor(y);
        const from = row * width + col, a = x - col, b = y - row;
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

// The portrait runs only during a stroke and its fade.
export function createFluidTrail(width, height, draw, erase) {
  let fluid, tip, frame, lastFrame, lastMove;

  function paint(now) {
    const idle = Math.max(0, now - lastMove) / FADE_MS;
    if (idle >= 1) return clear();
    const dt = Math.min(0.033, Math.max(0, now - lastFrame) / 1000);
    lastFrame = now;
    const dye = fluid.advance(dt);
    draw(dye, 1 - idle * idle * (3 - 2 * idle));
    frame = requestAnimationFrame(paint);
  }

  function move(x, y) {
    if (tip && tip.x === x && tip.y === y) return;
    lastMove = performance.now();
    if (!fluid) {
      fluid = makeFluid(width, height);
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
    erase();
  }

  return { move, leave, clear };
}
