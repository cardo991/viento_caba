import * as THREE from 'three';
import { createNoise3D } from 'simplex-noise';

/**
 * FabricScene — a serene white cloth in 3D.
 *
 * Design principles:
 *   - Few, large, smooth folds (no micro-noise)
 *   - Very slow breathing movement
 *   - Clean lighting: one soft key, one fill, bright overall
 *   - Silk/satin material with sheen
 *   - Mouse push interaction
 *   - Day/night palette support
 */
export class FabricScene {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private mesh!: THREE.Mesh;
  private geometry!: THREE.PlaneGeometry;
  private basePositions!: Float32Array;
  private material!: THREE.MeshPhysicalMaterial;
  private ambient!: THREE.AmbientLight;
  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;

  private readonly noise = createNoise3D();
  private readonly SEGMENTS = 300;
  private readonly SIZE = 24;

  // Wind direction influence
  private windAngleRad = 0; // radians
  private windStrength = 0.5; // 0-1 normalized

  private rafId: number | null = null;
  private readonly boundLoop: FrameRequestCallback;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.boundLoop = this.loop.bind(this);
    this.init();
  }

  private init(): void {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0xfaf8f6);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xfaf8f6);

    this.camera = new THREE.PerspectiveCamera(
      40, window.innerWidth / window.innerHeight, 0.1, 100,
    );
    this.camera.position.set(0, 9, 4);
    this.camera.lookAt(0, 0, 0);

    this.geometry = new THREE.PlaneGeometry(
      this.SIZE, this.SIZE, this.SEGMENTS, this.SEGMENTS,
    );
    this.geometry.rotateX(-Math.PI / 2);
    this.basePositions = new Float32Array(this.geometry.attributes.position.array);

    this.material = new THREE.MeshPhysicalMaterial({
      color: 0xf2efec,
      roughness: 0.3,
      metalness: 0.0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.4,
      sheen: 1.0,
      sheenRoughness: 0.3,
      sheenColor: new THREE.Color(0xf0eee8),
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);

    this.ambient = new THREE.AmbientLight(0xffffff, 0.45);
    this.scene.add(this.ambient);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    this.keyLight.position.set(-4, 8, 3);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0xfaf5f0, 0.5);
    this.fillLight.position.set(5, 6, -2);
    this.scene.add(this.fillLight);

    const rim = new THREE.DirectionalLight(0xf0f0ff, 0.3);
    rim.position.set(0, 3, -6);
    this.scene.add(rim);

    window.addEventListener('resize', this.onResize.bind(this));
  }

  /** Set wind direction and speed — influences fold direction */
  setWind(angleDeg: number, speedKmh: number): void {
    this.windAngleRad = (angleDeg * Math.PI) / 180;
    this.windStrength = Math.min(1, speedKmh / 40);
  }

  /** Set day/night palette. 0 = full day, 1 = full night */
  setNightFactor(f: number): void {
    const dayBg = new THREE.Color(0xfaf8f6);
    const nightBg = new THREE.Color(0x12121a);
    const bg = dayBg.clone().lerp(nightBg, f);
    this.scene.background = bg;
    this.renderer.setClearColor(bg);

    const dayMat = new THREE.Color(0xf2efec);
    const nightMat = new THREE.Color(0x8888a0);
    this.material.color.copy(dayMat).lerp(nightMat, f);

    const daySheenColor = new THREE.Color(0xf0eee8);
    const nightSheenColor = new THREE.Color(0x6666aa);
    this.material.sheenColor!.copy(daySheenColor).lerp(nightSheenColor, f);

    this.ambient.intensity = 0.45 - f * 0.25;
    this.keyLight.intensity = 1.2 - f * 0.5;
    this.fillLight.intensity = 0.5 - f * 0.2;
  }

  private displace(x: number, z: number, t: number): number {
    const st = t * 0.3;

    // Rotate sample coords by wind direction — folds align with wind
    const wx = Math.sin(this.windAngleRad);
    const wz = -Math.cos(this.windAngleRad);
    const along = x * wx + z * wz; // distance along wind direction
    const across = x * wz - z * wx; // perpendicular to wind

    const fold = this.noise(x * 0.18, z * 0.18, st + along * 0.01) * 2.0;
    const wave = Math.sin(across * 0.3 + st * (0.5 + this.windStrength * 0.4))
               * Math.cos(along * 0.25 + st * 0.5) * 0.8;

    const px = Math.sin(st * 0.3) * 2.0;
    const pz = Math.cos(st * 0.4) * 1.8;
    const dist = (x - px) * (x - px) + (z - pz) * (z - pz);
    const presence = Math.exp(-dist / 7) * 2.2;

    const px2 = Math.cos(st * 0.25) * 2.5 - 1;
    const pz2 = Math.sin(st * 0.35) * 2.0 + 1;
    const dist2 = (x - px2) * (x - px2) + (z - pz2) * (z - pz2);
    const presence2 = Math.exp(-dist2 / 5) * 1.5;

    let h = fold + wave + presence + presence2;

    // Edge drape
    const half = this.SIZE * 0.5;
    const edge = Math.max(Math.abs(x) / half, Math.abs(z) / half);
    if (edge > 0.7) {
      const droop = (edge - 0.7) / 0.3;
      h -= droop * droop * 0.6;
    }

    return h;
  }

  private updateGeometry(t: number): void {
    const positions = this.geometry.attributes.position;
    const arr = positions.array as Float32Array;
    const base = this.basePositions;

    for (let i = 0; i < positions.count; i++) {
      const i3 = i * 3;
      arr[i3 + 1] = this.displace(base[i3], base[i3 + 2], t);
    }

    positions.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  private loop(timestamp: number): void {
    const t = timestamp * 0.001;
    this.updateGeometry(t);
    this.camera.position.y = 9 + Math.sin(t * 0.08) * 0.15;
    this.camera.lookAt(0, 0.2, 0);
    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  start(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose(): void {
    this.stop();
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
