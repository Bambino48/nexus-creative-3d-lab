import './style.css';

import { GenesisEngine } from './core/GenesisEngine';

const app =
  document.querySelector<HTMLDivElement>('#app');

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
          Energy
          <span>Core.</span>
        </h1>

        <p class="description">
          Exploring the intersection of
          real-time graphics, geometry,
          energy and digital creation.
        </p>

        <div class="experiment-label">
          <span>EXPERIMENT</span>
          <strong>003</strong>
        </div>

      </div>

      <div class="viewport">

        <div
          class="viewport-header"
          aria-hidden="true"
        >
          <span>CORE VISUALIZATION</span>
          <span>01 / 04</span>
        </div>

        <div
          id="scene-container"
          class="scene-container"
          role="img"
          aria-label="Interactive energy core with concentric luminous geometric layers"
        ></div>

        <div
          id="scene-fallback"
          class="scene-fallback"
          hidden
        >
          <h2>3D rendering unavailable</h2>

          <p>
            Your browser or graphics device
            could not initialize the engine.
          </p>
        </div>

        <div class="viewport-footer">
          Drag to orbit · Scroll to zoom
        </div>

      </div>

      <aside
        class="system-panel"
        aria-label="Energy core configuration"
      >

        <p class="panel-title">
          CORE SYSTEM
        </p>

        <div class="system-item">
          <span>GEOMETRIC LAYERS</span>
          <strong>04</strong>
        </div>

        <div class="system-item">
          <span>ENERGY NODES</span>
          <strong>64</strong>
        </div>

        <div class="system-item">
          <span>RENDER ENGINE</span>
          <strong>WebGL</strong>
        </div>

        <div class="system-item">
          <span>VISUAL PROFILE</span>
          <strong>Genesis</strong>
        </div>

        <div class="system-divider"></div>

        <p class="panel-note">
          Procedural geometry.
          Real-time animation.
          GPU-powered rendering.
        </p>

      </aside>

    </section>

    <footer class="genesis-footer">

      <span>
        PROJECT NEXUS 2027
      </span>

      <span>
        ENERGY CORE / GENERATION 01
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

if (!container || !status || !fallback) {
  throw new Error(
    'Required interface elements not found.',
  );
}

let engine: GenesisEngine | null = null;

try {
  engine = new GenesisEngine(
    container,
  );

  engine.start();

  status.textContent =
    'ENGINE ONLINE';

  status.dataset.state =
    'online';
} catch (error: unknown) {
  engine?.dispose();

  engine = null;

  container.replaceChildren();

  container.hidden = true;
  fallback.hidden = false;

  status.textContent =
    'FALLBACK MODE';

  status.dataset.state =
    'offline';

  console.error(
    'Genesis engine initialization failed.',
    error,
  );
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    engine?.dispose();

    engine = null;
  });
}
