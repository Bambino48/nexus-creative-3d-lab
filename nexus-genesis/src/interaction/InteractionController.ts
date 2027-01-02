import {
  MathUtils,
  PerspectiveCamera,
  Raycaster,
  Sphere,
  Vector2,
  Vector3,
} from 'three';

interface PointerGesture {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startedAt: number;
  moved: boolean;
}

export class InteractionController {
  private static readonly CLICK_DISTANCE = 8;

  private static readonly CLICK_DURATION = 500;

  private readonly element: HTMLCanvasElement;

  private readonly camera: PerspectiveCamera;

  private readonly raycaster = new Raycaster();

  private readonly coreVolume = new Sphere(
    new Vector3(0, 0, 0),
    1.25,
  );

  private readonly pointer = new Vector2();

  private readonly smoothedPointer = new Vector2();

  private gesture: PointerGesture | null = null;

  private pointerInside = false;

  private hoveringCore = false;

  private activation = 0;

  private disposed = false;

  public constructor(
    element: HTMLCanvasElement,
    camera: PerspectiveCamera,
  ) {
    this.element = element;

    this.camera = camera;

    this.element.addEventListener(
      'pointermove',
      this.handlePointerMove,
    );

    this.element.addEventListener(
      'pointerdown',
      this.handlePointerDown,
    );

    this.element.addEventListener(
      'pointerup',
      this.handlePointerUp,
    );

    this.element.addEventListener(
      'pointerleave',
      this.handlePointerLeave,
    );

    this.element.addEventListener(
      'pointercancel',
      this.handlePointerCancel,
    );
  }

  private updatePointer(
    event: PointerEvent,
  ): boolean {
    const bounds =
      this.element.getBoundingClientRect();

    if (
      bounds.width <= 0 ||
      bounds.height <= 0 ||
      !Number.isFinite(event.clientX) ||
      !Number.isFinite(event.clientY)
    ) {
      return false;
    }

    const normalizedX =
      (event.clientX - bounds.left) /
      bounds.width;

    const normalizedY =
      (event.clientY - bounds.top) /
      bounds.height;

    if (
      normalizedX < 0 ||
      normalizedX > 1 ||
      normalizedY < 0 ||
      normalizedY > 1
    ) {
      this.pointerInside = false;

      this.hoveringCore = false;

      return false;
    }

    this.pointer.set(
      normalizedX * 2 - 1,
      -(normalizedY * 2 - 1),
    );

    this.pointerInside = true;

    return true;
  }

  private intersectsCore(): boolean {
    if (!this.pointerInside) {
      return false;
    }

    this.camera.updateMatrixWorld();

    this.raycaster.setFromCamera(
      this.pointer,
      this.camera,
    );

    return this.raycaster.ray.intersectsSphere(
      this.coreVolume,
    );
  }

  private readonly handlePointerMove = (
    event: PointerEvent,
  ): void => {
    if (this.disposed || !event.isPrimary) {
      return;
    }

    if (
      this.gesture &&
      this.gesture.pointerId === event.pointerId
    ) {
      const distance = Math.hypot(
        event.clientX - this.gesture.startX,
        event.clientY - this.gesture.startY,
      );

      if (
        distance >
        InteractionController.CLICK_DISTANCE
      ) {
        this.gesture.moved = true;
      }
    }

    this.updatePointer(event);
  };

  private readonly handlePointerDown = (
    event: PointerEvent,
  ): void => {
    if (
      this.disposed ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }

    if (!this.updatePointer(event)) {
      return;
    }

    this.gesture = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: performance.now(),
      moved: false,
    };
  };

  private readonly handlePointerUp = (
    event: PointerEvent,
  ): void => {
    if (
      this.disposed ||
      !this.gesture ||
      this.gesture.pointerId !== event.pointerId
    ) {
      return;
    }

    const gesture = this.gesture;

    this.gesture = null;

    const duration =
      performance.now() -
      gesture.startedAt;

    const distance = Math.hypot(
      event.clientX - gesture.startX,
      event.clientY - gesture.startY,
    );

    const validClick =
      !gesture.moved &&
      distance <=
        InteractionController.CLICK_DISTANCE &&
      duration <=
        InteractionController.CLICK_DURATION;

    if (
      validClick &&
      this.updatePointer(event) &&
      this.intersectsCore()
    ) {
      this.activate();
    }

    if (event.pointerType !== 'mouse') {
      this.pointerInside = false;

      this.hoveringCore = false;

      this.pointer.set(0, 0);
    }
  };

  private readonly handlePointerLeave = (
    event: PointerEvent,
  ): void => {
    if (!event.isPrimary) {
      return;
    }

    this.pointerInside = false;

    this.hoveringCore = false;

    this.pointer.set(0, 0);

    if (
      this.gesture?.pointerId ===
      event.pointerId
    ) {
      this.gesture = null;
    }
  };

  private readonly handlePointerCancel = (
    event: PointerEvent,
  ): void => {
    if (!event.isPrimary) {
      return;
    }

    this.reset();
  };

  public activate(): void {
    if (this.disposed) {
      return;
    }

    this.activation = 1;
  }

  public getActivation(): number {
    return this.activation;
  }

  public getPointer(): Vector2 {
    return this.smoothedPointer;
  }

  public isHoveringCore(): boolean {
    return this.hoveringCore;
  }

  public update(
    deltaTime: number,
    reducedMotion: boolean,
  ): void {
    if (
      this.disposed ||
      !Number.isFinite(deltaTime) ||
      deltaTime < 0
    ) {
      return;
    }

    const safeDelta = Math.min(
      deltaTime,
      0.05,
    );

    this.hoveringCore =
      this.gesture === null &&
      this.intersectsCore();

    this.element.style.cursor =
      this.gesture !== null
        ? 'grabbing'
        : this.hoveringCore
          ? 'pointer'
          : 'grab';

    this.activation = Math.max(
      0,
      this.activation - safeDelta * 0.65,
    );

    if (reducedMotion) {
      this.smoothedPointer.set(
        0,
        0,
      );

      return;
    }

    this.smoothedPointer.x = MathUtils.damp(
      this.smoothedPointer.x,
      this.pointer.x,
      7,
      safeDelta,
    );

    this.smoothedPointer.y = MathUtils.damp(
      this.smoothedPointer.y,
      this.pointer.y,
      7,
      safeDelta,
    );
  }

  public reset(): void {
    this.gesture = null;

    this.pointerInside = false;

    this.hoveringCore = false;

    this.activation = 0;

    this.pointer.set(0, 0);

    this.smoothedPointer.set(0, 0);
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    this.element.removeEventListener(
      'pointermove',
      this.handlePointerMove,
    );

    this.element.removeEventListener(
      'pointerdown',
      this.handlePointerDown,
    );

    this.element.removeEventListener(
      'pointerup',
      this.handlePointerUp,
    );

    this.element.removeEventListener(
      'pointerleave',
      this.handlePointerLeave,
    );

    this.element.removeEventListener(
      'pointercancel',
      this.handlePointerCancel,
    );

    this.reset();

    this.element.style.removeProperty(
      'cursor',
    );
  }
}
