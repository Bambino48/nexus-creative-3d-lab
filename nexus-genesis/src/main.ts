import './style.css';

import { GenesisEngine } from './core/GenesisEngine';

import { OrbitalSystem } from './objects/OrbitalSystem';

import { ParticleField } from './objects/ParticleField';

const app =
  document.querySelector<HTMLDivElement>(
    '#app',
  );

if (!app) {
  throw new Error(
    'Application container not found.',
  );
}

app.innerHTML = `
  <main class="genesis-layout">

    <header class="genesis-header">

      <div class="brand">

        <span
          class="brand-indicator"
          aria-hidden="true"
        ></span>

        <div>

          <span class="brand-name">
            NEXUS GENESIS
          </span>

          <span class="brand-subtitle">
            CREATIVE 3D LAB
          </span>

        </div>

      </div>

      <div
        id="engine-status"
        class="engine-status"
        role="status"
      >
        INITIALIZING
      </div>

    </header>

    <section
      class="experience"
      aria-labelledby="experience-title"
    >

      <div class="experience-introduction">

        <p class="eyebrow">
          PROJECT NEXUS 2027
        </p>

        <h1 id="experience-title">
          Quantum
          <span>Field.</span>
        </h1>

        <p class="description">
          An interactive energy environment
          combining orbital structures,
          procedural particles and
          responsive digital experiences.
        </p>

        <div class="experiment-label">
          <span>EXPERIMENT</span>
          <strong>005</strong>
        </div>

      </div>

      <div class="viewport">

        <div
          class="viewport-header"
          aria-hidden="true"
        >
          <span>QUANTUM VISUALIZATION</span>
          <span>GEN / 05</span>
        </div>

        <div
          id="scene-container"
          class="scene-container"
          role="img"
          aria-label="Interactive three-dimensional energy core surrounded by orbital rings and luminous particles"
        ></div>

        <div
          id="scene-fallback"
          class="scene-fallback"
          hidden
        >

          <h2>
            3D rendering unavailable
          </h2>

          <p>
            Your browser or graphics device
            could not initialize the engine.
          </p>

        </div>

        <div class="viewport-footer">
          Drag to orbit · Scroll to zoom · Tap core
        </div>

      </div>

      <aside
        class="system-panel"
        aria-label="Quantum field configuration"
      >

        <p class="panel-title">
          QUANTUM SYSTEM
        </p>

        <div class="system-item">
          <span>ENERGY LAYERS</span>
          <strong>04</strong>
        </div>

        <div class="system-item">

          <span>ORBITAL RINGS</span>

          <strong>
            ${String(
              OrbitalSystem.ORBIT_COUNT,
            ).padStart(2, '0')}
          </strong>

        </div>

        <div class="system-item">

          <span>ENERGY SATELLITES</span>

          <strong>
            ${OrbitalSystem.SATELLITE_COUNT}
          </strong>

        </div>

        <div class="system-item">

          <span>FIELD PARTICLES</span>

          <strong>
            ${ParticleField.TOTAL_COUNT}
          </strong>

        </div>

        <div class="system-divider"></div>

        <p class="panel-note">
          Interactive energy field.
          Procedural particles.
          Responsive orbital dynamics.
        </p>

        <div class="system-item">

          <button
            id="activate-core"
            type="button"
            disabled
          >
            Activate core
          </button>

          <span
            id="interaction-status"
            role="status"
            aria-live="polite"
          >
            CORE STANDBY
          </span>

        </div>

      </aside>

    </section>

    <footer class="genesis-footer">

      <span>
        PROJECT NEXUS 2027
      </span>

      <span>
        QUANTUM FIELD / GENERATION 01
      </span>

    </footer>

  </main>
`;

const container =
  document.querySelector<HTMLElement>(
    '#scene-container',
  );

const status =
  document.querySelector<HTMLElement>(
    '#engine-status',
  );

const fallback =
  document.querySelector<HTMLElement>(
    '#scene-fallback',
  );

const activationButton =
  document.querySelector<HTMLButtonElement>(
    '#activate-core',
  );

const interactionStatus =
  document.querySelector<HTMLElement>(
    '#interaction-status',
  );

if (
  !container ||
  !status ||
  !fallback ||
  !activationButton ||
  !interactionStatus
) {
  throw new Error(
    'Required interface elements not found.',
  );
}

let engine: GenesisEngine | null = null;

let statusTimeout: number | null = null;

const activateCore = (): void => {
  if (!engine) {
    return;
  }

  engine.activateCore();

  interactionStatus.textContent =
    'CORE ACTIVATED';

  if (statusTimeout !== null) {
    window.clearTimeout(statusTimeout);
  }

  statusTimeout = window.setTimeout(
    () => {
      interactionStatus.textContent =
        'CORE STANDBY';

      statusTimeout = null;
    },
    1600,
  );
};

try {
  engine = new GenesisEngine(
    container,
  );

  engine.start();

  activationButton.disabled = false;

  activationButton.addEventListener(
    'click',
    activateCore,
  );

  status.textContent =
    'ENGINE ONLINE';

  status.dataset.state =
    'online';
} catch (error: unknown) {
  engine?.dispose();

  engine = null;

  activationButton.disabled = true;

  container.replaceChildren();

  container.hidden = true;

  fallback.hidden = false;

  status.textContent =
    'FALLBACK MODE';

  status.dataset.state =
    'offline';

  interactionStatus.textContent =
    'CORE UNAVAILABLE';

  console.error(
    'Genesis engine initialization failed.',
    error,
  );
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    activationButton.removeEventListener(
      'click',
      activateCore,
    );

    if (statusTimeout !== null) {
      window.clearTimeout(
        statusTimeout,
      );

      statusTimeout = null;
    }

    engine?.dispose();

    engine = null;
  });
}
