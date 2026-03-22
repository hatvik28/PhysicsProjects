import type { SimState, SimParams, Layout } from './simulation';
import { HISTOGRAM_BINS, getParticleColor } from './simulation';

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  params: SimParams,
  layout: Layout
): void {
  const { canvasW: w, canvasH: h } = layout;

  ctx.clearRect(0, 0, w, h);

  drawBackground(ctx, w, h);
  drawGrid(ctx, w, h);
  drawSource(ctx, layout, params);
  drawBarrier(ctx, layout, params);
  if (!params.observed) {
    drawWavefronts(ctx, state, params);
  }
  drawParticleTrails(ctx, state);
  drawParticles(ctx, state);
  drawDetectorScreen(ctx, layout);
  drawHistogram(ctx, state, params, layout);
  drawLabels(ctx, state, layout);
}

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const grad = ctx.createRadialGradient(w * 0.4, h / 2, 0, w * 0.4, h / 2, w * 0.8);
  grad.addColorStop(0, '#10102a');
  grad.addColorStop(1, '#08081a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.strokeStyle = 'rgba(40, 40, 80, 0.25)';
  ctx.lineWidth = 0.5;
  const step = 40;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawSource(ctx: CanvasRenderingContext2D, layout: Layout, params: SimParams): void {
  const { sourceX, canvasH } = layout;
  const cy = canvasH / 2;
  const color = getParticleColor(params.wavelength);

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(sourceX - 12, cy - 16);
  ctx.lineTo(sourceX + 10, cy);
  ctx.lineTo(sourceX - 12, cy + 16);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 6;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.arc(sourceX - 1, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.shadowBlur = 0;

  ctx.strokeStyle = `${color}40`;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.moveTo(sourceX + 14, cy);
  ctx.lineTo(layout.barrierX - 6, cy);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawBarrier(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  params: SimParams
): void {
  const { barrierX, canvasH, slit1Y, slit2Y } = layout;
  const halfW = params.slitWidth / 2;
  const bw = 6;

  ctx.save();

  const grad = ctx.createLinearGradient(barrierX - bw, 0, barrierX + bw, 0);
  grad.addColorStop(0, '#2a2a4e');
  grad.addColorStop(0.5, '#3e3e6e');
  grad.addColorStop(1, '#2a2a4e');

  ctx.fillStyle = grad;
  ctx.fillRect(barrierX - bw / 2, 0, bw, slit1Y - halfW);
  ctx.fillRect(barrierX - bw / 2, slit1Y + halfW, bw, slit2Y - halfW - (slit1Y + halfW));
  ctx.fillRect(barrierX - bw / 2, slit2Y + halfW, bw, canvasH - (slit2Y + halfW));

  const color = getParticleColor(params.wavelength);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = `${color}30`;
  ctx.fillRect(barrierX - bw / 2 - 2, slit1Y - halfW, bw + 4, params.slitWidth);
  ctx.fillRect(barrierX - bw / 2 - 2, slit2Y - halfW, bw + 4, params.slitWidth);

  ctx.shadowBlur = 0;
  ctx.strokeStyle = `${color}60`;
  ctx.lineWidth = 1;
  ctx.strokeRect(barrierX - bw / 2 - 2, slit1Y - halfW, bw + 4, params.slitWidth);
  ctx.strokeRect(barrierX - bw / 2 - 2, slit2Y - halfW, bw + 4, params.slitWidth);

  ctx.restore();
}

function drawWavefronts(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  params: SimParams
): void {
  const color = getParticleColor(params.wavelength);

  ctx.save();
  for (const w of state.wavefronts) {
    if (w.opacity <= 0.01) continue;

    ctx.strokeStyle = color;
    ctx.globalAlpha = w.opacity * 0.7;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(w.cx, w.cy, w.radius, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();

    ctx.globalAlpha = w.opacity * 0.15;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w.cx, w.cy, w.radius, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticleTrails(
  ctx: CanvasRenderingContext2D,
  state: SimState
): void {
  ctx.save();
  for (const p of state.particles) {
    if (p.phase !== 'toScreen') continue;

    const trailLen = 12;
    const dx = -p.vx * trailLen;
    const dy = -p.vy * trailLen;

    const grad = ctx.createLinearGradient(p.x, p.y, p.x + dx, p.y + dy);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, 'transparent');

    ctx.strokeStyle = grad;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + dx, p.y + dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  state: SimState
): void {
  for (const p of state.particles) {
    if (p.phase === 'landed' && p.age > 100) continue;

    ctx.save();

    const alpha = p.phase === 'landed'
      ? Math.max(0, 1 - (p.age - 60) / 40)
      : 1;

    ctx.globalAlpha = alpha;

    if (p.phase === 'landed' && p.age < 10) {
      const flashAlpha = 1 - p.age / 10;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 20;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = flashAlpha * 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6 + p.age * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
    }

    ctx.shadowColor = p.color;
    ctx.shadowBlur = p.phase === 'landed' ? 3 : 12;
    ctx.fillStyle = p.color;

    const radius = p.phase === 'landed' ? 1.5 : 2.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (p.phase !== 'landed') {
      ctx.globalAlpha = alpha * 0.15;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawDetectorScreen(
  ctx: CanvasRenderingContext2D,
  layout: Layout
): void {
  const { screenX, canvasH } = layout;

  ctx.save();
  ctx.fillStyle = '#14142a';
  ctx.fillRect(screenX - 3, 0, 6, canvasH);

  ctx.strokeStyle = 'rgba(68, 204, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 6]);
  ctx.beginPath();
  ctx.moveTo(screenX, 0);
  ctx.lineTo(screenX, canvasH);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawHistogram(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  params: SimParams,
  layout: Layout
): void {
  const { screenX, canvasH, canvasW } = layout;
  if (state.totalHits === 0) return;

  const maxCount = Math.max(...state.histogram);
  if (maxCount === 0) return;

  const histWidth = canvasW - screenX - 10;
  const binHeight = canvasH / HISTOGRAM_BINS;
  const color = getParticleColor(params.wavelength);

  ctx.save();

  for (let i = 0; i < HISTOGRAM_BINS; i++) {
    const count = state.histogram[i];
    if (count === 0) continue;

    const barW = (count / maxCount) * histWidth * 0.88;
    const y = i * binHeight;
    const intensity = count / maxCount;

    const barGrad = ctx.createLinearGradient(screenX + 4, 0, screenX + 4 + barW, 0);
    barGrad.addColorStop(0, color);
    barGrad.addColorStop(1, `${color}20`);

    ctx.globalAlpha = 0.3 + 0.7 * intensity;
    ctx.fillStyle = barGrad;
    ctx.fillRect(screenX + 5, y, barW, Math.max(binHeight - 0.5, 1));
  }

  ctx.globalAlpha = 0.12;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  for (let i = 0; i < HISTOGRAM_BINS; i++) {
    const count = state.histogram[i];
    if (count === 0) continue;
    const barW = (count / maxCount) * histWidth * 0.88;
    const y = i * binHeight;
    ctx.fillRect(screenX + 5, y, barW, Math.max(binHeight - 0.5, 1));
  }
  ctx.shadowBlur = 0;

  ctx.restore();
}

function drawLabels(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  layout: Layout
): void {
  ctx.save();
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';

  ctx.fillStyle = 'rgba(136, 136, 170, 0.6)';
  ctx.fillText('Source', layout.sourceX, layout.canvasH - 12);
  ctx.fillText('Barrier', layout.barrierX, layout.canvasH - 12);
  ctx.fillText('Detector', layout.screenX, layout.canvasH - 12);

  if (state.totalHits > 0) {
    ctx.fillStyle = 'rgba(136, 136, 170, 0.4)';
    ctx.font = '10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${state.totalHits} hits`, layout.screenX, 16);
  }

  ctx.restore();
}
