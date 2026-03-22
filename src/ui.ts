import type { SimParams } from './simulation';

export interface UIElements {
  rateSlider: HTMLInputElement;
  wavelengthSlider: HTMLInputElement;
  wavelengthValue: HTMLElement;
  separationSlider: HTMLInputElement;
  widthSlider: HTMLInputElement;
  resetBtn: HTMLButtonElement;
  pauseBtn: HTMLButtonElement;
  pauseIcon: HTMLElement;
  playIcon: HTMLElement;
  pauseLabel: HTMLElement;
  modeIndicator: HTMLElement;
  explanation: HTMLElement;
}

export function getUIElements(): UIElements {
  return {
    rateSlider: document.getElementById('rate-slider') as HTMLInputElement,
    wavelengthSlider: document.getElementById('wavelength-slider') as HTMLInputElement,
    wavelengthValue: document.getElementById('wavelength-value')!,
    separationSlider: document.getElementById('separation-slider') as HTMLInputElement,
    widthSlider: document.getElementById('width-slider') as HTMLInputElement,
    resetBtn: document.getElementById('reset-btn') as HTMLButtonElement,
    pauseBtn: document.getElementById('pause-btn') as HTMLButtonElement,
    pauseIcon: document.getElementById('pause-icon')!,
    playIcon: document.getElementById('play-icon')!,
    pauseLabel: document.getElementById('pause-label')!,
    modeIndicator: document.getElementById('mode-indicator')!,
    explanation: document.getElementById('explanation')!,
  };
}

export function readParams(ui: UIElements, observed: boolean): SimParams {
  return {
    particleRate: parseInt(ui.rateSlider.value, 10),
    wavelength: parseInt(ui.wavelengthSlider.value, 10),
    slitSeparation: parseInt(ui.separationSlider.value, 10),
    slitWidth: parseInt(ui.widthSlider.value, 10),
    observed,
  };
}

export function bindControls(
  ui: UIElements,
  onParamChange: () => void,
  onReset: () => void,
  onTogglePause: () => void
): void {
  ui.rateSlider.addEventListener('input', onParamChange);
  ui.wavelengthSlider.addEventListener('input', () => {
    ui.wavelengthValue.textContent = `${ui.wavelengthSlider.value} nm`;
    onParamChange();
  });
  ui.separationSlider.addEventListener('input', onParamChange);
  ui.widthSlider.addEventListener('input', onParamChange);
  ui.resetBtn.addEventListener('click', onReset);
  ui.pauseBtn.addEventListener('click', onTogglePause);
}

export function updatePauseDisplay(ui: UIElements, paused: boolean): void {
  ui.pauseIcon.style.display = paused ? 'none' : '';
  ui.playIcon.style.display = paused ? '' : 'none';
  ui.pauseLabel.textContent = paused ? 'Play' : 'Pause';
  ui.pauseBtn.classList.toggle('active', paused);
}

const WAVE_EXPLANATION =
  'Particles pass through <strong>both slits simultaneously</strong>, creating an interference pattern on the detector screen. ' +
  'Drag the <strong>Observer</strong> onto the slits to collapse the wave function.';

const PARTICLE_EXPLANATION =
  'The <strong>Observer</strong> is detecting which slit each particle passes through. ' +
  'Wave function collapses — no interference. ' +
  'Drag the Observer <strong>away</strong> to restore wave behavior.';

export function updateModeDisplay(ui: UIElements, observed: boolean): void {
  if (observed) {
    ui.modeIndicator.textContent = 'Particle Mode — Observer Active';
    ui.modeIndicator.classList.add('observed');
    ui.explanation.innerHTML = PARTICLE_EXPLANATION;
  } else {
    ui.modeIndicator.textContent = 'Wave Mode — No Observer';
    ui.modeIndicator.classList.remove('observed');
    ui.explanation.innerHTML = WAVE_EXPLANATION;
  }
}
