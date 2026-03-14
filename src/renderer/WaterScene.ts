import * as THREE from 'three';
import { createNoise3D } from 'simplex-noise';

/**
 * WaterScene — light, fluid water surface in grayscale palette.
 *
 * More fluid than the fabric: faster noise evolution, more ripple layers,
 * smoother displacement. Bright, almost white with subtle gray shadows
 * in the troughs. Glassy clearcoat for specular highlights.
 */
export class WaterScene {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private mesh!: THREE.Mesh;
  private geometry!: THREE.PlaneGeometry;
  private basePositions!: Float32Array;
  private material!: THREE.MeshPhysicalMaterial;

  private readonly noise1 = createNoise3D();
  private readonly noise2 = createNoise3D();
  private readonly noise3 = createNoise3D();
  private readonly noise4 = createNoise3D();
  private readonly SEGMENTS = 300;
  private readonly SIZE = 24;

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
    this.renderer.setClearColor(0xf0eeec);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.4;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf0eeec);

    // Camera — more top-down to fill screen, slight angle for depth
    this.camera = new THREE.PerspectiveCamera(
      40, window.innerWidth / window.innerHeight, 0.1, 100,
    );
    this.camera.position.set(0, 8.5, 4.5);
    this.camera.lookAt(0, 0, 0);

    this.geometry = new THREE.PlaneGeometry(
      this.SIZE, this.SIZE, this.SEGMENTS, this.SEGMENTS,
    );
    this.geometry.rotateX(-Math.PI / 2);
    this.basePositions = new Float32Array(this.geometry.attributes.position.array);

    // Light gray reflective water — grayscale palette
    this.material = new THREE.MeshPhysicalMaterial({
      color: 0xdddbd8,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      sheen: 0.5,
      sheenRoughness: 0.15,
      sheenColor: new THREE.Color(0xc8c6c3),
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);

    // Bright, soft lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(-4, 10, 3);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xf0f0f0, 0.5);
    fill.position.set(5, 6, -2);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffffff, 0.25);
    rim.position.set(0, 3, -6);
    this.scene.add(rim);

    window.addEventListener('resize', this.onResize.bind(this));
  }

  private displace(x: number, z: number, t: number): number {
    // Faster time evolution than fabric — more fluid
    const st = t * 0.5;

    // Large smooth swells — slower, bigger
    const swell = this.noise1(x * 0.1, z * 0.1, st * 0.25) * 1.0;

    // Medium flowing waves — the main fluid motion
    const wave1 = this.noise2(x * 0.25, z * 0.25, st * 0.45) * 0.5;

    // Cross-directional wave for complexity
    const wave2 = this.noise3(x * 0.2 + 30, z * 0.3 + 30, st * 0.35) * 0.35;

    // Fine ripples — fast, small, makes it feel liquid
    const ripple = this.noise4(x * 0.7, z * 0.7, st * 0.7) * 0.1;

    // Directional flow — like wind pushing water
    const flow = Math.sin(x * 0.3 + z * 0.15 + st * 0.5) * 0.25
               + Math.sin(x * 0.15 - z * 0.2 + st * 0.3) * 0.15;

    let h = swell + wave1 + wave2 + ripple + flow;

    // Soft edge
    const half = this.SIZE * 0.5;
    const edge = Math.max(Math.abs(x) / half, Math.abs(z) / half);
    if (edge > 0.75) {
      h *= 1 - ((edge - 0.75) / 0.25) * 0.4;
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

    // Very subtle camera breathing
    this.camera.position.y = 8.5 + Math.sin(t * 0.1) * 0.1;
    this.camera.lookAt(0, 0.15, 0);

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
