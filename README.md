# Double Slit Experiment Visualization

Interactive visualization of the quantum double slit experiment, demonstrating wave-particle duality and the observer effect.

## Quick Start

```bash
npm install
npm run dev
```

Then open `http://localhost:5173` in your browser.

## How It Works

- **Wave Mode (default):** Particles pass through both slits simultaneously, producing an interference pattern on the detector screen.
- **Particle Mode:** Drag the **Observer** (eye icon) onto the barrier slits. The wave function collapses and particles go through one slit at a time, producing two clumps instead of interference fringes.

## Controls

| Control | Effect |
|---------|--------|
| Particle Rate | Number of particles emitted per second |
| Wavelength | Wavelength of the particles (changes color) |
| Slit Separation | Distance between the two slits |
| Slit Width | Width of each slit |
| Reset Screen | Clear the detector histogram |

## Build

```bash
npm run build
```

Output goes to `dist/`.
