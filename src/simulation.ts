export interface SimParams {
  particleRate: number;
  wavelength: number;
  slitSeparation: number;
  slitWidth: number;
  observed: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  phase: 'toBarrier' | 'toScreen' | 'landed';
  chosenSlit: number | null;
  age: number;
  color: string;
}

export interface Wavefront {
  cx: number;
  cy: number;
  radius: number;
  maxRadius: number;
  opacity: number;
}

export interface SimState {
  particles: Particle[];
  wavefronts: Wavefront[];
  histogram: number[];
  totalHits: number;
}

const HISTOGRAM_BINS = 200;

export function createState(): SimState {
  return {
    particles: [],
    wavefronts: [],
    histogram: new Array(HISTOGRAM_BINS).fill(0),
    totalHits: 0,
  };
}

export function resetHistogram(state: SimState): void {
  state.histogram.fill(0);
  state.totalHits = 0;
}

export interface Layout {
  sourceX: number;
  barrierX: number;
  screenX: number;
  canvasW: number;
  canvasH: number;
  slit1Y: number;
  slit2Y: number;
}

export function computeLayout(w: number, h: number, params: SimParams): Layout {
  const halfSep = params.slitSeparation / 2;
  return {
    sourceX: w * 0.08,
    barrierX: w * 0.38,
    screenX: w * 0.88,
    canvasW: w,
    canvasH: h,
    slit1Y: h / 2 - halfSep,
    slit2Y: h / 2 + halfSep,
  };
}

function wavelengthToColor(nm: number): string {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
  } else if (nm >= 645 && nm <= 700) {
    r = 1;
  }
  const factor = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40
    : nm > 645 ? 0.3 + 0.7 * (700 - nm) / 55
    : 1;
  const toHex = (v: number) => Math.round(v * 255 * factor).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function getParticleColor(wavelength: number): string {
  return wavelengthToColor(wavelength);
}

function gaussRandom(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Interference probability distribution: I(y) combines
 * double-slit interference with single-slit diffraction envelope.
 * Uses scaled/pixel-space parameters for the simulation.
 */
function interferencePDF(
  y: number,
  centerY: number,
  slitSep: number,
  slitWidth: number,
  lambda: number,
  L: number
): number {
  const dy = y - centerY;
  const alpha = Math.PI * slitWidth * dy / (lambda * L);
  const beta = Math.PI * slitSep * dy / (lambda * L);

  const sinc = Math.abs(alpha) < 1e-6 ? 1 : Math.sin(alpha) / alpha;
  const interference = Math.cos(beta);

  return sinc * sinc * interference * interference;
}

/**
 * Sample a y-position from the interference probability distribution
 * using rejection sampling.
 */
function sampleInterference(
  centerY: number,
  canvasH: number,
  slitSep: number,
  slitWidth: number,
  lambda: number,
  L: number
): number {
  const yMin = 0;
  const yMax = canvasH;
  for (let i = 0; i < 1000; i++) {
    const y = yMin + Math.random() * (yMax - yMin);
    const p = interferencePDF(y, centerY, slitSep, slitWidth, lambda, L);
    if (Math.random() < p) return y;
  }
  return centerY + gaussRandom() * 20;
}

function sampleGaussian(slitY: number, spread: number): number {
  return slitY + gaussRandom() * spread;
}

export function emitParticle(params: SimParams, layout: Layout): Particle {
  const speed = 2.5;
  const color = getParticleColor(params.wavelength);

  const scaledLambda = params.wavelength / 18;
  const L = layout.screenX - layout.barrierX;
  const centerY = layout.canvasH / 2;

  let targetY: number;
  let chosenSlit: number | null = null;

  if (params.observed) {
    chosenSlit = Math.random() < 0.5 ? layout.slit1Y : layout.slit2Y;
    targetY = sampleGaussian(chosenSlit, params.slitWidth * 1.8);
  } else {
    targetY = sampleInterference(
      centerY,
      layout.canvasH,
      params.slitSeparation,
      params.slitWidth,
      scaledLambda,
      L
    );
  }

  return {
    x: layout.sourceX,
    y: centerY + (Math.random() - 0.5) * 6,
    vx: speed,
    vy: 0,
    targetY,
    phase: 'toBarrier',
    chosenSlit,
    age: 0,
    color,
  };
}

export function updateParticles(
  state: SimState,
  params: SimParams,
  layout: Layout,
  dt: number
): void {
  const toRemove: number[] = [];

  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    p.age += dt;

    if (p.phase === 'toBarrier') {
      p.x += p.vx * dt;
      if (p.x >= layout.barrierX) {
        p.x = layout.barrierX;
        p.phase = 'toScreen';

        const dx = layout.screenX - layout.barrierX;
        const dy = p.targetY - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speed = 2.5;
        p.vx = (dx / dist) * speed;
        p.vy = (dy / dist) * speed;

        if (params.observed && p.chosenSlit !== null) {
          p.y = p.chosenSlit;
        } else {
          const distToSlit1 = Math.abs(p.y - layout.slit1Y);
          const distToSlit2 = Math.abs(p.y - layout.slit2Y);
          p.y = distToSlit1 < distToSlit2 ? layout.slit1Y : layout.slit2Y;
        }
      }
    } else if (p.phase === 'toScreen') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x >= layout.screenX) {
        p.phase = 'landed';
        p.x = layout.screenX;

        const bin = Math.floor((p.y / layout.canvasH) * HISTOGRAM_BINS);
        if (bin >= 0 && bin < HISTOGRAM_BINS) {
          state.histogram[bin]++;
          state.totalHits++;
        }
      }
    } else if (p.phase === 'landed') {
      if (p.age > 120) {
        toRemove.push(i);
      }
    }
  }

  for (let i = toRemove.length - 1; i >= 0; i--) {
    state.particles.splice(toRemove[i], 1);
  }
}

export function emitWavefronts(
  state: SimState,
  layout: Layout,
  _params: SimParams
): void {
  const maxR = (layout.screenX - layout.barrierX) * 1.2;
  state.wavefronts.push(
    { cx: layout.barrierX, cy: layout.slit1Y, radius: 0, maxRadius: maxR, opacity: 0.4 },
    { cx: layout.barrierX, cy: layout.slit2Y, radius: 0, maxRadius: maxR, opacity: 0.4 }
  );
}

export function updateWavefronts(state: SimState, dt: number): void {
  const speed = 1.8;
  const toRemove: number[] = [];

  for (let i = 0; i < state.wavefronts.length; i++) {
    const w = state.wavefronts[i];
    w.radius += speed * dt;
    w.opacity = 0.4 * (1 - w.radius / w.maxRadius);
    if (w.radius >= w.maxRadius) {
      toRemove.push(i);
    }
  }

  for (let i = toRemove.length - 1; i >= 0; i--) {
    state.wavefronts.splice(toRemove[i], 1);
  }
}

export { HISTOGRAM_BINS };
