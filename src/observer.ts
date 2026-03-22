import type { Layout } from './simulation';

export interface ObserverState {
  element: HTMLElement;
  dropZone: HTMLElement;
  isDragging: boolean;
  isSnapped: boolean;
  offsetX: number;
  offsetY: number;
  onModeChange: (observed: boolean) => void;
}

export function initObserver(
  container: HTMLElement,
  onModeChange: (observed: boolean) => void
): ObserverState {
  const element = document.getElementById('observer')!;
  const dropZone = document.getElementById('drop-zone')!;

  const obs: ObserverState = {
    element,
    dropZone,
    isDragging: false,
    isSnapped: false,
    offsetX: 0,
    offsetY: 0,
    onModeChange,
  };

  element.addEventListener('pointerdown', (e) => onPointerDown(e, obs, container));
  document.addEventListener('pointermove', (e) => onPointerMove(e, obs, container));
  document.addEventListener('pointerup', () => onPointerUp(obs));

  element.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  return obs;
}

export function updateDropZone(obs: ObserverState, layout: Layout): void {
  const canvas = document.getElementById('sim-canvas')!;
  const rect = canvas.getBoundingClientRect();

  const zoneX = rect.left + layout.barrierX - 40;
  const zoneY = rect.top + layout.slit1Y - 30;
  const zoneW = 80;
  const zoneH = layout.slit2Y - layout.slit1Y + 60;

  obs.dropZone.style.left = `${zoneX - rect.left}px`;
  obs.dropZone.style.top = `${zoneY - rect.top}px`;
  obs.dropZone.style.width = `${zoneW}px`;
  obs.dropZone.style.height = `${zoneH}px`;
}

function onPointerDown(e: PointerEvent, obs: ObserverState, _container: HTMLElement): void {
  obs.isDragging = true;
  const elRect = obs.element.getBoundingClientRect();
  obs.offsetX = e.clientX - elRect.left;
  obs.offsetY = e.clientY - elRect.top;
  obs.element.setPointerCapture(e.pointerId);
  obs.element.style.cursor = 'grabbing';
}

function onPointerMove(e: PointerEvent, obs: ObserverState, container: HTMLElement): void {
  if (!obs.isDragging) return;

  const containerRect = container.getBoundingClientRect();
  const x = e.clientX - containerRect.left - obs.offsetX;
  const y = e.clientY - containerRect.top - obs.offsetY;

  obs.element.style.left = `${x}px`;
  obs.element.style.top = `${y}px`;
  obs.element.style.bottom = 'auto';

  const elRect = obs.element.getBoundingClientRect();
  const dzRect = obs.dropZone.getBoundingClientRect();
  const isNear = rectsOverlap(elRect, dzRect);

  obs.dropZone.classList.toggle('highlight', isNear && !obs.isSnapped);
  obs.element.classList.toggle('near-zone', isNear && !obs.isSnapped);
}

function onPointerUp(obs: ObserverState): void {
  if (!obs.isDragging) return;
  obs.isDragging = false;
  obs.element.style.cursor = 'grab';

  const elRect = obs.element.getBoundingClientRect();
  const dzRect = obs.dropZone.getBoundingClientRect();
  const overlaps = rectsOverlap(elRect, dzRect);

  if (overlaps && !obs.isSnapped) {
    snapToZone(obs);
  } else if (obs.isSnapped && !overlaps) {
    unsnapFromZone(obs);
  }

  obs.element.classList.remove('near-zone');
  obs.dropZone.classList.remove('highlight');
}

function snapToZone(obs: ObserverState): void {
  obs.isSnapped = true;

  const dzRect = obs.dropZone.getBoundingClientRect();
  const containerRect = obs.dropZone.parentElement!.getBoundingClientRect();

  const centerX = dzRect.left - containerRect.left + dzRect.width / 2 - obs.element.offsetWidth / 2;
  const centerY = dzRect.top - containerRect.top + dzRect.height / 2 - obs.element.offsetHeight / 2;

  obs.element.style.left = `${centerX}px`;
  obs.element.style.top = `${centerY}px`;
  obs.element.style.bottom = 'auto';
  obs.element.classList.add('snapped');
  obs.dropZone.classList.add('active');
  obs.dropZone.classList.remove('highlight');

  obs.onModeChange(true);
}

function unsnapFromZone(obs: ObserverState): void {
  obs.isSnapped = false;
  obs.element.classList.remove('snapped');
  obs.dropZone.classList.remove('active');

  obs.onModeChange(false);
}

function rectsOverlap(a: DOMRect, b: DOMRect): boolean {
  return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
}
