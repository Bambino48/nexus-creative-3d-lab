import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Points,
  PointsMaterial,
  Vector2,
} from 'three';

interface ParticleConfiguration {
  readonly count: number;
  readonly minimumRadius: number;
  readonly maximumRadius: number;
  readonly size: number;
  readonly opacity: number;
  readonly primaryColor: string;
  readonly secondaryColor: string;
}

export class ParticleField {
  public static readonly AMBIENT_COUNT = 800;

  public static readonly ENERGY_COUNT = 200;

  public static readonly TOTAL_COUNT =
    ParticleField.AMBIENT_COUNT +
    ParticleField.ENERGY_COUNT;

  public readonly group = new Group();

  private readonly texture: CanvasTexture;

  private readonly ambientGeometry: BufferGeometry;

  private readonly energyGeometry: BufferGeometry;

  private readonly ambientMaterial: PointsMaterial;

  private readonly energyMaterial: PointsMaterial;

  private readonly ambientParticles: Points;

  private readonly energyParticles: Points;

  private disposed = false;

  public constructor() {
    this.group.name = 'NEXUS Particle Field';

    this.texture = this.createParticleTexture();

    const ambientConfiguration: ParticleConfiguration = {
      count: ParticleField.AMBIENT_COUNT,
      minimumRadius: 2.65,
      maximumRadius: 5.5,
      size: 0.045,
      opacity: 0.45,
      primaryColor: '#38bdf8',
      secondaryColor: '#818cf8',
    };

    const energyConfiguration: ParticleConfiguration = {
      count: ParticleField.ENERGY_COUNT,
      minimumRadius: 1.55,
      maximumRadius: 2.65,
      size: 0.065,
      opacity: 0.85,
      primaryColor: '#67e8f9',
      secondaryColor: '#a78bfa',
    };

    this.ambientGeometry = this.createGeometry(
      ambientConfiguration,
    );

    this.energyGeometry = this.createGeometry(
      energyConfiguration,
    );

    this.ambientMaterial = this.createMaterial(
      ambientConfiguration,
    );

    this.energyMaterial = this.createMaterial(
      energyConfiguration,
    );

    this.ambientParticles = new Points(
      this.ambientGeometry,
      this.ambientMaterial,
    );

    this.energyParticles = new Points(
      this.energyGeometry,
      this.energyMaterial,
    );

    this.ambientParticles.name =
      'Ambient Space Particles';

    this.energyParticles.name =
      'Core Energy Particles';

    this.group.add(
      this.ambientParticles,
      this.energyParticles,
    );
  }

  private createParticleTexture(): CanvasTexture {
    const canvas = document.createElement('canvas');

    canvas.width = 64;
    canvas.height = 64;

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error(
        'Particle texture context unavailable.',
      );
    }

    const gradient = context.createRadialGradient(
      32,
      32,
      0,
      32,
      32,
      32,
    );

    gradient.addColorStop(
      0,
      'rgba(255, 255, 255, 1)',
    );

    gradient.addColorStop(
      0.15,
      'rgba(255, 255, 255, 0.95)',
    );

    gradient.addColorStop(
      0.4,
      'rgba(255, 255, 255, 0.45)',
    );

    gradient.addColorStop(
      0.75,
      'rgba(255, 255, 255, 0.08)',
    );

    gradient.addColorStop(
      1,
      'rgba(255, 255, 255, 0)',
    );

    context.fillStyle = gradient;

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height,
    );

    const texture = new CanvasTexture(canvas);

    texture.name = 'Procedural Particle Glow';

    return texture;
  }

  private createGeometry(
    configuration: ParticleConfiguration,
  ): BufferGeometry {
    const positions = new Float32Array(
      configuration.count * 3,
    );

    const colors = new Float32Array(
      configuration.count * 3,
    );

    const primaryColor = new Color(
      configuration.primaryColor,
    );

    const secondaryColor = new Color(
      configuration.secondaryColor,
    );

    const mixedColor = new Color();

    const minimumVolume = Math.pow(
      configuration.minimumRadius,
      3,
    );

    const maximumVolume = Math.pow(
      configuration.maximumRadius,
      3,
    );

    for (
      let index = 0;
      index < configuration.count;
      index += 1
    ) {
      const radius = Math.cbrt(
        MathUtils.lerp(
          minimumVolume,
          maximumVolume,
          Math.random(),
        ),
      );

      const theta =
        Math.random() * Math.PI * 2;

      const cosinePhi =
        Math.random() * 2 - 1;

      const sinePhi = Math.sqrt(
        Math.max(
          0,
          1 - cosinePhi * cosinePhi,
        ),
      );

      const offset = index * 3;

      positions[offset] =
        radius *
        sinePhi *
        Math.cos(theta);

      positions[offset + 1] =
        radius * cosinePhi;

      positions[offset + 2] =
        radius *
        sinePhi *
        Math.sin(theta);

      mixedColor.lerpColors(
        primaryColor,
        secondaryColor,
        Math.random(),
      );

      colors[offset] = mixedColor.r;

      colors[offset + 1] = mixedColor.g;

      colors[offset + 2] = mixedColor.b;
    }

    const geometry = new BufferGeometry();

    geometry.setAttribute(
      'position',
      new Float32BufferAttribute(
        positions,
        3,
      ),
    );

    geometry.setAttribute(
      'color',
      new Float32BufferAttribute(
        colors,
        3,
      ),
    );

    geometry.computeBoundingSphere();

    return geometry;
  }

  private createMaterial(
    configuration: ParticleConfiguration,
  ): PointsMaterial {
    return new PointsMaterial({
      size: configuration.size,
      map: this.texture,
      vertexColors: true,
      transparent: true,
      opacity: configuration.opacity,
      blending: AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      toneMapped: false,
    });
  }

  public update(
    deltaTime: number,
    reducedMotion: boolean,
    pointer: Vector2,
    activation: number,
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

    const safeActivation = Number.isFinite(activation)
      ? MathUtils.clamp(activation, 0, 1)
      : 0;

    if (reducedMotion) {
      this.group.position.set(
        0,
        0,
        0,
      );

      this.energyParticles.scale.setScalar(1);

      this.energyMaterial.opacity = 0.85;

      this.energyMaterial.size = 0.065;

      return;
    }

    const pointerX = Number.isFinite(pointer.x)
      ? MathUtils.clamp(pointer.x, -1, 1)
      : 0;

    const pointerY = Number.isFinite(pointer.y)
      ? MathUtils.clamp(pointer.y, -1, 1)
      : 0;

    this.ambientParticles.rotation.y +=
      safeDelta * 0.035;

    this.ambientParticles.rotation.x +=
      safeDelta * 0.012;

    this.energyParticles.rotation.y -=
      safeDelta *
      (0.12 + safeActivation * 0.35);

    this.energyParticles.rotation.z +=
      safeDelta * 0.025;

    this.group.position.x = MathUtils.damp(
      this.group.position.x,
      pointerX * 0.18,
      4,
      safeDelta,
    );

    this.group.position.y = MathUtils.damp(
      this.group.position.y,
      pointerY * 0.12,
      4,
      safeDelta,
    );

    this.energyMaterial.opacity =
      0.85 + safeActivation * 0.15;

    this.energyMaterial.size =
      0.065 + safeActivation * 0.035;

    this.energyParticles.scale.setScalar(
      1 + safeActivation * 0.12,
    );
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    this.ambientGeometry.dispose();

    this.energyGeometry.dispose();

    this.ambientMaterial.dispose();

    this.energyMaterial.dispose();

    this.texture.dispose();

    this.group.removeFromParent();

    this.group.clear();
  }
}
