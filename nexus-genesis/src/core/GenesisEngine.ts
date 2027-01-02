import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { EnergyCore } from '../objects/EnergyCore';

import { OrbitalSystem } from '../objects/OrbitalSystem';

import { ParticleField } from '../objects/ParticleField';

import { InteractionController } from '../interaction/InteractionController';

export class GenesisEngine {
  private readonly container: HTMLElement;

  private readonly scene: Scene;

  private readonly camera: PerspectiveCamera;

  private readonly renderer: WebGLRenderer;

  private readonly controls: OrbitControls;

  private readonly energyCore: EnergyCore;

  private readonly orbitalSystem: OrbitalSystem;

  private readonly particleField: ParticleField;

  private readonly interactionController: InteractionController;

  private readonly resizeObserver: ResizeObserver;

  private readonly motionPreference: MediaQueryList;

  private animationFrameId: number | null = null;

  private previousFrameTime: number | null = null;

  private fittedDistance = 0;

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
      8,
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

    this.controls.maxDistance = 16;

    this.energyCore = new EnergyCore();

    this.orbitalSystem = new OrbitalSystem();

    this.particleField = new ParticleField();

    this.scene.add(
      this.energyCore.group,
      this.orbitalSystem.group,
      this.particleField.group,
    );

    this.interactionController =
      new InteractionController(
        this.renderer.domElement,
        this.camera,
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

  private fitCamera(
    width: number,
    height: number,
  ): void {
    const verticalHalfFov =
      MathUtils.degToRad(
        this.camera.fov / 2,
      );

    const horizontalHalfFov =
      Math.atan(
        Math.tan(verticalHalfFov) *
        (width / height),
      );

    const limitingHalfFov = Math.min(
      verticalHalfFov,
      horizontalHalfFov,
    );

    const radius =
      OrbitalSystem.OUTER_RADIUS;

    const requiredDistance =
      radius /
      Math.sin(limitingHalfFov);

    const nextFittedDistance =
      requiredDistance * 1.12;

    const direction =
      this.camera.position
        .clone()
        .sub(this.controls.target)
        .normalize();

    const currentDistance =
      this.camera.position.distanceTo(
        this.controls.target,
      );

    const zoomRatio =
      this.fittedDistance > 0
        ? currentDistance /
          this.fittedDistance
        : 1;

    this.fittedDistance =
      nextFittedDistance;

    this.controls.minDistance =
      radius * 1.4;

    this.controls.maxDistance =
      Math.max(
        nextFittedDistance * 1.35,
        this.controls.minDistance + 1,
      );

    const nextDistance = MathUtils.clamp(
      nextFittedDistance * zoomRatio,
      this.controls.minDistance,
      this.controls.maxDistance,
    );

    this.camera.position
      .copy(this.controls.target)
      .addScaledVector(
        direction,
        nextDistance,
      );

    this.camera.far = Math.max(
      100,
      this.controls.maxDistance + 12,
    );

    this.camera.updateProjectionMatrix();

    this.controls.update();
  }

  private readonly resize = (): void => {
    if (this.disposed) {
      return;
    }

    const width =
      this.container.clientWidth;

    const height =
      this.container.clientHeight;

    if (width <= 0 || height <= 0) {
      return;
    }

    this.camera.aspect =
      width / height;

    this.fitCamera(
      width,
      height,
    );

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
      this.previousFrameTime ??
      currentTime;

    const deltaTime = Math.min(
      Math.max(
        (currentTime - previousTime) /
          1000,
        0,
      ),
      0.05,
    );

    this.previousFrameTime =
      currentTime;

    const reducedMotion =
      this.motionPreference.matches;

    this.controls.enableDamping =
      !reducedMotion;

    this.controls.update();

    this.interactionController.update(
      deltaTime,
      reducedMotion,
    );

    const activation =
      this.interactionController.getActivation();

    this.energyCore.update(
      deltaTime,
      reducedMotion,
    );

    this.orbitalSystem.update(
      deltaTime,
      reducedMotion,
    );

    const hoverIntensity =
      this.interactionController.isHoveringCore()
        ? 0.035
        : 0;

    const targetScale = reducedMotion
      ? 1
      : 1 +
        hoverIntensity +
        activation * 0.12;

    const nextScale = reducedMotion
      ? 1
      : MathUtils.damp(
          this.energyCore.group.scale.x,
          targetScale,
          8,
          deltaTime,
        );

    this.energyCore.group.scale.setScalar(
      nextScale,
    );

    this.particleField.update(
      deltaTime,
      reducedMotion,
      this.interactionController.getPointer(),
      activation,
    );

    this.renderer.render(
      this.scene,
      this.camera,
    );

    this.animationFrameId =
      window.requestAnimationFrame(
        this.animate,
      );
  };

  private readonly handleVisibilityChange =
    (): void => {
      if (document.hidden) {
        this.interactionController.reset();

        this.stop();

        return;
      }

      this.start();
    };

  public activateCore(): void {
    if (this.disposed) {
      return;
    }

    this.interactionController.activate();
  }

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

    this.interactionController.dispose();

    this.controls.dispose();

    this.particleField.dispose();

    this.orbitalSystem.dispose();

    this.energyCore.dispose();

    this.scene.clear();

    this.renderer.dispose();

    this.renderer.domElement.remove();
  }
}
