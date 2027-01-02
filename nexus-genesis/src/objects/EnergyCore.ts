import {
  AdditiveBlending,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  SphereGeometry,
} from 'three';

export class EnergyCore {
  public readonly group = new Group();

  private readonly innerGeometry = new SphereGeometry(
    0.72,
    48,
    32,
  );

  private readonly plasmaGeometry = new SphereGeometry(
    0.94,
    40,
    24,
  );

  private readonly shellGeometry = new IcosahedronGeometry(
    1.2,
    2,
  );

  private readonly cageGeometry = new IcosahedronGeometry(
    1.48,
    1,
  );

  private readonly nodeGeometry = new SphereGeometry(
    0.035,
    8,
    6,
  );

  private readonly innerMaterial = new MeshStandardMaterial({
    color: '#087ea4',
    emissive: '#00c8ff',
    emissiveIntensity: 1.6,
    metalness: 0.45,
    roughness: 0.25,
  });

  private readonly plasmaMaterial = new MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.16,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  private readonly shellMaterial = new MeshBasicMaterial({
    color: '#22d3ee',
    wireframe: true,
    transparent: true,
    opacity: 0.7,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  private readonly cageMaterial = new MeshBasicMaterial({
    color: '#8b5cf6',
    wireframe: true,
    transparent: true,
    opacity: 0.45,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  private readonly nodeMaterial = new MeshBasicMaterial({
    color: '#a5f3fc',
  });

  private readonly innerCore = new Mesh(
    this.innerGeometry,
    this.innerMaterial,
  );

  private readonly plasmaLayer = new Mesh(
    this.plasmaGeometry,
    this.plasmaMaterial,
  );

  private readonly energyShell = new Mesh(
    this.shellGeometry,
    this.shellMaterial,
  );

  private readonly geometricCage = new Mesh(
    this.cageGeometry,
    this.cageMaterial,
  );

  private readonly energyNodes = new InstancedMesh(
    this.nodeGeometry,
    this.nodeMaterial,
    64,
  );

  private readonly energyLight = new PointLight(
    '#00c8ff',
    3,
    8,
    2,
  );

  private elapsedTime = 0;
  private disposed = false;

  public constructor() {
    this.configureLayers();
    this.configureNodes();

    this.group.add(
      this.innerCore,
      this.plasmaLayer,
      this.energyShell,
      this.geometricCage,
      this.energyNodes,
      this.energyLight,
    );
  }

  private configureLayers(): void {
    this.innerCore.name = 'Inner Core';
    this.plasmaLayer.name = 'Plasma Layer';
    this.energyShell.name = 'Energy Shell';
    this.geometricCage.name = 'Geometric Cage';

    this.energyShell.rotation.set(
      0.3,
      0.2,
      0.1,
    );

    this.geometricCage.rotation.set(
      0.5,
      0.1,
      0.4,
    );
  }

  private configureNodes(): void {
    const transform = new Object3D();

    const count = this.energyNodes.count;
    const radius = 1.48;

    const goldenAngle =
      Math.PI * (3 - Math.sqrt(5));

    const cyan = new Color('#67e8f9');
    const violet = new Color('#a78bfa');

    for (let index = 0; index < count; index += 1) {
      const y = 1 - (index / (count - 1)) * 2;

      const radialDistance = Math.sqrt(
        Math.max(0, 1 - y * y),
      );

      const angle = goldenAngle * index;

      transform.position.set(
        Math.cos(angle) * radialDistance * radius,
        y * radius,
        Math.sin(angle) * radialDistance * radius,
      );

      transform.scale.setScalar(
        index % 5 === 0 ? 1.5 : 1,
      );

      transform.updateMatrix();

      this.energyNodes.setMatrixAt(
        index,
        transform.matrix,
      );

      this.energyNodes.setColorAt(
        index,
        index % 3 === 0 ? violet : cyan,
      );
    }

    this.energyNodes.instanceMatrix.needsUpdate = true;

    if (this.energyNodes.instanceColor) {
      this.energyNodes.instanceColor.needsUpdate = true;
    }

    this.energyNodes.computeBoundingSphere();
  }

  public update(
    deltaTime: number,
    reducedMotion: boolean,
  ): void {
    if (
      this.disposed ||
      reducedMotion ||
      !Number.isFinite(deltaTime) ||
      deltaTime < 0
    ) {
      return;
    }

    const safeDelta = Math.min(
      deltaTime,
      0.05,
    );

    this.elapsedTime += safeDelta;

    const pulse =
      Math.sin(this.elapsedTime * 2.4);

    const secondaryPulse =
      Math.sin(this.elapsedTime * 1.3);

    this.innerCore.scale.setScalar(
      1 + pulse * 0.035,
    );

    this.innerMaterial.emissiveIntensity =
      1.6 + pulse * 0.45;

    this.plasmaLayer.scale.setScalar(
      1 + secondaryPulse * 0.06,
    );

    this.plasmaMaterial.opacity =
      0.16 + pulse * 0.04;

    this.energyShell.rotation.y +=
      safeDelta * 0.22;

    this.energyShell.rotation.x +=
      safeDelta * 0.08;

    this.geometricCage.rotation.y -=
      safeDelta * 0.12;

    this.geometricCage.rotation.z +=
      safeDelta * 0.05;

    this.energyNodes.rotation.y =
      this.geometricCage.rotation.y;

    this.energyLight.intensity =
      3 + pulse * 0.8;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    this.innerGeometry.dispose();
    this.plasmaGeometry.dispose();
    this.shellGeometry.dispose();
    this.cageGeometry.dispose();
    this.nodeGeometry.dispose();

    this.innerMaterial.dispose();
    this.plasmaMaterial.dispose();
    this.shellMaterial.dispose();
    this.cageMaterial.dispose();
    this.nodeMaterial.dispose();

    this.energyNodes.dispose();
    this.energyLight.dispose();

    this.group.removeFromParent();
    this.group.clear();
  }
}
