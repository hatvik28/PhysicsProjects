import {
  createState,
  resetHistogram,
  computeLayout,
  emitParticle,
  updateParticles,
  emitWavefronts,
  updateWavefronts,
  type SimParams,
  type Layout,
  type SimState,
} from './simulation';
import { renderFrame } from './renderer';
import { initObserver, updateDropZone } from './observer';
import { getUIElements, readParams, bindControls, updateModeDisplay, updatePauseDisplay } from './ui';

let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
let state: SimState;
let params: SimParams;
let layout: Layout;
let observed = false;
let paused = false;
let frameCount = 0;
let wavefrontTimer = 0;

const ui = getUIElements();

function resize(): void {
  const container = document.getElementById('canvas-container')!;
  const dpr = window.devicePixelRatio || 1;
  const w = container.clientWidth;
  const h = container.clientHeight;

  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  layout = computeLayout(w, h, params);
  updateDropZone(observerState, layout);
}

function onModeChange(isObserved: boolean): void {
  observed = isObserved;
  params = readParams(ui, observed);
  resetHistogram(state);
  state.particles = [];
  state.wavefronts = [];
  updateModeDisplay(ui, observed);
}

function onParamChange(): void {
  params = readParams(ui, observed);
  layout = computeLayout(
    canvas.width / (window.devicePixelRatio || 1),
    canvas.height / (window.devicePixelRatio || 1),
    params
  );
  updateDropZone(observerState, layout);
}

function onReset(): void {
  resetHistogram(state);
  state.particles = [];
  state.wavefronts = [];
}

function onTogglePause(): void {
  paused = !paused;
  updatePauseDisplay(ui, paused);
}

params = readParams(ui, observed);
canvas = document.getElementById('sim-canvas') as HTMLCanvasElement;
ctx = canvas.getContext('2d')!;
state = createState();

const container = document.getElementById('canvas-container')!;
const observerState = initObserver(container, onModeChange);

bindControls(ui, onParamChange, onReset, onTogglePause);
updateModeDisplay(ui, observed);

resize();
window.addEventListener('resize', resize);

function loop(): void {
  params = readParams(ui, observed);

  if (!paused) {
    frameCount++;
    const dt = 1;

    const emitInterval = Math.max(1, Math.round(30 / params.particleRate));
    if (frameCount % emitInterval === 0) {
      state.particles.push(emitParticle(params, layout));
    }

    if (!params.observed) {
      wavefrontTimer++;
      const wfInterval = Math.max(8, Math.round(60 / params.particleRate));
      if (wavefrontTimer >= wfInterval) {
        wavefrontTimer = 0;
        emitWavefronts(state, layout, params);
      }
      updateWavefronts(state, dt);
    } else {
      state.wavefronts = [];
    }

    updateParticles(state, params, layout, dt);
  }

  renderFrame(ctx, state, params, layout);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
