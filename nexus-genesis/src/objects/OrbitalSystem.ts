import {
  AdditiveBlending,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
} from 'three';

interface OrbitConfiguration {
  readonly name: string;
  readonly radius: number;
  readonly color: string;
  readonly rotationX: number;
  readonly rotationY: number;
  readonly rotationZ: number;
  readonly speed: number;
  readonly satelliteCount: number;
}

interface OrbitLayer {
  readonly plane: Group;
  readonly rotor: Group;
  readonly satellites: InstancedMesh;
  readonly configuration: OrbitConfiguration;
  phase: number;
}

export class OrbitalSystem {
  public static readonly OUTER_RADIUS = 2.45;

  public static readonly ORBIT_COUNT = 3;

  public static readonly SATELLITE_COUNT = 12;

  public static readonly SEGMENT_COUNT = 18;

  public readonly group = new Group();

  private readonly layers: OrbitLayer[] = [];

  private readonly geometries =
    new Set<BufferGeometry>();

  private readonly materials =
    new Set<Material>();

  private readonly transform = new Object3D();

  private readonly satelliteGeometry =
    new SphereGeometry(0.045, 12, 8);

  private disposed = false;

  public constructor() {
    this.group.name = 'NEXUS Orbital System';

    this.geometries.add(
      this.satelliteGeometry,
    );

    const configurations: OrbitConfiguration[] = [
      {
        name: 'Primary Orbit',
        radius: 1.8,
        color: '#22d3ee',
        rotationX: 0.95,
        rotationY: 0.2,
        rotationZ: 0.15,
        speed: 0.45,
        satelliteCount: 4,
      },
      {
        name: 'Secondary Orbit',
        radius: 2.08,
        color: '#a78bfa',
        rotationX: -0.65,
        rotationY: 0.85,
        rotationZ: 0.55,
        speed: -0.32,
        satelliteCount: 4,
      },
      {
        name: 'Polar Orbit',
        radius: 2.35,
        color: '#60a5fa',
        rotationX: 0.2,
        rotationY: 1.15,
        rotationZ: -0.45,
        speed: 0.24,
        satelliteCount: 4,
      },
    ];

    for (const configuration of configurations) {
      this.createOrbit(configuration);
    }
  }

  private createOrbit(
    configuration: OrbitConfiguration,
  ): void {
    const plane = new Group();

    plane.name = configuration.name;

    plane.rotation.set(
      configuration.rotationX,
      configuration.rotationY,
      configuration.rotationZ,
    );

    const rotor = new Group();

    rotor.name = `${configuration.name} Rotor`;

    const ringGeometry = new TorusGeometry(
      configuration.radius,
      0.012,
      6,
      128,
    );

    const ringMaterial = new MeshBasicMaterial({
      color: configuration.color,
      transparent: true,
      opacity: 0.45,
      blending: AdditiveBlending,
      depthWrite: false,
    });

    this.geometries.add(ringGeometry);
    this.materials.add(ringMaterial);

    const ring = new Mesh(
      ringGeometry,
      ringMaterial,
    );

    ring.name = `${configuration.name} Ring`;

    plane.add(ring);

    this.createSegments(
      rotor,
      configuration,
    );

    const satelliteMaterial =
      new MeshBasicMaterial({
        color: configuration.color,
        toneMapped: false,
      });

    this.materials.add(
      satelliteMaterial,
    );

    const satellites = new InstancedMesh(
      this.satelliteGeometry,
      satelliteMaterial,
      configuration.satelliteCount,
    );

    satellites.name =
      `${configuration.name} Satellites`;

    satellites.instanceMatrix.setUsage(
      DynamicDrawUsage,
    );

    // The satellites remain within a known,
    // small orbital volume.
    satellites.frustumCulled = false;

    const layer: OrbitLayer = {
      plane,
      rotor,
      satellites,
      configuration,
      phase: 0,
    };

    plane.add(
      rotor,
      satellites,
    );

    this.group.add(plane);

    this.layers.push(layer);

    this.updateSatellites(layer);
  }

  private createSegments(
    rotor: Group,
    configuration: OrbitConfiguration,
  ): void {
    const segmentCount = 6;

    const segmentGeometry = new TorusGeometry(
      configuration.radius,
      0.028,
      8,
      24,
      Math.PI / 5,
    );

    const segmentMaterial =
      new MeshBasicMaterial({
        color: configuration.color,
        transparent: true,
        opacity: 0.95,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });

    this.geometries.add(
      segmentGeometry,
    );

    this.materials.add(
      segmentMaterial,
    );

    for (
      let index = 0;
      index < segmentCount;
      index += 1
    ) {
      const segment = new Mesh(
        segmentGeometry,
        segmentMaterial,
      );

      segment.rotation.z =
        (index / segmentCount) *
        Math.PI *
        2;

      rotor.add(segment);
    }
  }

  private updateSatellites(
    layer: OrbitLayer,
  ): void {
    const {
      satellites,
      configuration,
      phase,
    } = layer;

    for (
      let index = 0;
      index < satellites.count;
      index += 1
    ) {
      const offset =
        (index / satellites.count) *
        Math.PI *
        2;

      const angle =
        phase + offset;

      const x =
        Math.cos(angle) *
        configuration.radius;

      const y =
        Math.sin(angle) *
        configuration.radius;

      this.transform.position.set(
        x,
        y,
        0,
      );

      const pulse =
        1 +
        Math.sin(angle * 2) *
        0.2;

      this.transform.scale.setScalar(
        pulse,
      );

      this.transform.updateMatrix();

      satellites.setMatrixAt(
        index,
        this.transform.matrix,
      );
    }

    satellites.instanceMatrix.needsUpdate =
      true;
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

    for (const layer of this.layers) {
      const speed =
        layer.configuration.speed;

      layer.phase =
        (
          layer.phase +
          speed * safeDelta
        ) % (Math.PI * 2);

      layer.rotor.rotation.z =
        layer.phase * 0.65;

      layer.plane.rotation.y +=
        safeDelta * speed * 0.08;

      this.updateSatellites(layer);
    }
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    for (const layer of this.layers) {
      layer.satellites.dispose();
    }

    for (const geometry of this.geometries) {
      geometry.dispose();
    }

    for (const material of this.materials) {
      material.dispose();
    }

    this.group.removeFromParent();

    this.group.clear();

    this.layers.length = 0;

    this.geometries.clear();

    this.materials.clear();
  }
}
