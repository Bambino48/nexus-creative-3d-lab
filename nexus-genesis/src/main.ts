import './style.css';

import { GenesisEngine } from './core/GenesisEngine';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('Application container not found.');
}

app.innerHTML = `
  <main class="genesis-layout">

    <header class="genesis-header">

      <div class="brand">
        <span class="brand-indicator"></span>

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
      class="hero"
      aria-labelledby="hero-title"
    >

      <div class="hero-content">

        <p class="eyebrow">
          PROJECT NEXUS 2027
        </p>

        <h1 id="hero-title">
          The beginning
          <span>of creation.</span>
        </h1>

        <p class="hero-description">
          An experimental environment for interactive
          three-dimensional experiences and
          real-time graphics engineering.
        </p>

      </div>

      <div class="viewport">

        <div
          id="scene-container"
          class="scene-container"
          role="img"
          aria-label="Interactive three-dimensional wireframe sphere"
        ></div>

        <div
          id="scene-fallback"
          class="scene-fallback"
          hidden
        >
          <h2>3D rendering unavailable</h2>

          <p>
            Your browser or graphics device could not
            initialize the 3D engine.
          </p>
        </div>

        <div class="viewport-label">
          GENESIS CORE / 001
        </div>

      </div>

      <p class="interaction-hint">
        Drag to rotate the view · Scroll to zoom
      </p>

    </section>

    <footer class="genesis-footer">

      <span>PROJECT NEXUS 2027</span>

      <span>ENGINEERING EXPERIMENT 001</span>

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
  throw new Error('Required interface elements not found.');
}

let engine: GenesisEngine | null = null;

try {
  engine = new GenesisEngine(container);

  engine.start();

  status.textContent = 'ENGINE ONLINE';
  status.dataset.state = 'online';
} catch (error: unknown) {
  engine?.dispose();
  engine = null;

  container.replaceChildren();
  container.hidden = true;
  fallback.hidden = false;

  status.textContent = 'FALLBACK MODE';
  status.dataset.state = 'offline';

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
