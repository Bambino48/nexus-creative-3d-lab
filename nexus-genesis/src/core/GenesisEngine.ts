import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  DirectionalLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { EnergyCore } from '../objects/EnergyCore';

export class GenesisEngine {
  private readonly container: HTMLElement;

  private readonly scene: Scene;
  private readonly camera: PerspectiveCamera;
  private readonly renderer: WebGLRenderer;
  private readonly controls: OrbitControls;

  private readonly energyCore: EnergyCore;

  private readonly resizeObserver: ResizeObserver;
  private readonly motionPreference: MediaQueryList;

  private animationFrameId: number | null = null;
  private previousFrameTime: number | null = null;

  private running = false;
  private disposed = false;

  public constructor(container: HTMLElement) {
    this.container = container;

    this.scene = new Scene();

    this.scene.background = new Color(
      '#02040c',
    );

    this.camera = new PerspectiveCamera(
      45,
      1,
      0.1,
      100,
    );

    this.camera.position.set(
      0,
      0.65,
      6,
    );

    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'default',
    });

    this.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        1.5,
      ),
    );

    this.renderer.outputColorSpace =
      SRGBColorSpace;

    this.renderer.toneMapping =
      ACESFilmicToneMapping;

    this.renderer.toneMappingExposure = 1.15;

    this.renderer.domElement.setAttribute(
      'aria-hidden',
      'true',
    );

    this.container.appendChild(
      this.renderer.domElement,
    );

    this.controls = new OrbitControls(
      this.camera,
      this.renderer.domElement,
    );

    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;

    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 12;

    this.energyCore = new EnergyCore();

    this.scene.add(
      this.energyCore.group,
    );

    this.configureLighting();

    this.motionPreference = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    this.resizeObserver = new ResizeObserver(
      this.resize,
    );

    this.resizeObserver.observe(
      this.container,
    );

    document.addEventListener(
      'visibilitychange',
      this.handleVisibilityChange,
    );

    this.resize();
  }

  private configureLighting(): void {
    const ambientLight = new AmbientLight(
      '#dbeafe',
      0.8,
    );

    const keyLight = new DirectionalLight(
      '#22d3ee',
      2.5,
    );

    keyLight.position.set(
      4,
      5,
      3,
    );

    const fillLight = new DirectionalLight(
      '#8b5cf6',
      2,
    );

    fillLight.position.set(
      -4,
      1,
      -3,
    );

    this.scene.add(
      ambientLight,
      keyLight,
      fillLight,
    );
  }

  private readonly resize = (): void => {
    if (this.disposed) {
      return;
    }

    const width = Math.max(
      this.container.clientWidth,
      1,
    );

    const height = Math.max(
      this.container.clientHeight,
      1,
    );

    this.camera.aspect =
      width / height;

    this.camera.updateProjectionMatrix();

    this.renderer.setSize(
      width,
      height,
      false,
    );

    this.renderer.render(
      this.scene,
      this.camera,
    );
  };

  private readonly animate = (
    currentTime: number,
  ): void => {
    if (!this.running || this.disposed) {
      return;
    }

    const previousTime =
      this.previousFrameTime ?? currentTime;

    const deltaTime = Math.min(
      (currentTime - previousTime) / 1000,
      0.05,
    );

    this.previousFrameTime = currentTime;

    this.energyCore.update(
      deltaTime,
      this.motionPreference.matches,
    );

    this.controls.update();

    this.renderer.render(
      this.scene,
      this.camera,
    );

    this.animationFrameId =
      window.requestAnimationFrame(
        this.animate,
      );
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.stop();
      return;
    }

    this.start();
  };

  public start(): void {
    if (
      this.running ||
      this.disposed ||
      document.hidden
    ) {
      return;
    }

    this.running = true;
    this.previousFrameTime = null;

    this.animationFrameId =
      window.requestAnimationFrame(
        this.animate,
      );
  }

  public stop(): void {
    this.running = false;
    this.previousFrameTime = null;

    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(
        this.animationFrameId,
      );

      this.animationFrameId = null;
    }
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }

    this.stop();

    this.disposed = true;

    document.removeEventListener(
      'visibilitychange',
      this.handleVisibilityChange,
    );

    this.resizeObserver.disconnect();

    this.controls.dispose();

    this.energyCore.dispose();

    this.scene.clear();

    this.renderer.dispose();

    this.renderer.domElement.remove();
  }
}
