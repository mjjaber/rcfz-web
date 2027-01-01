import * as THREE from 'three';

/** Shared canvas plumbing: sizing, adaptive resolution, and pausing when off screen. */
export class Stage {
  renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera; running = false; w = 1; h = 1; private dpr: number; private last = 0; private slow = 0; private raf = 0; private visible = false;
  constructor(public canvas: HTMLCanvasElement, fov: number, private frame: (dt: number, t: number) => void, o: { alpha?: boolean; maxDpr?: number } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!o.alpha, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 2000); this.dpr = Math.min(devicePixelRatio || 1, o.maxDpr ?? 1.75);
    new ResizeObserver(() => this.resize()).observe(canvas); this.resize();
    new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; this.sync(); }, { rootMargin: '80px' }).observe(canvas);
    document.addEventListener('visibilitychange', () => this.sync());
  }
  onResize?: () => void;
  resize() { const r = this.canvas.getBoundingClientRect(); this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.w, this.h, false); this.camera.aspect = this.w / this.h; this.camera.updateProjectionMatrix(); this.onResize?.(); }
  start() { this.running = true; this.sync(); }
  stop() { this.running = false; this.sync(); }
  private sync() { cancelAnimationFrame(this.raf); if (this.running && this.visible && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  private loop = (now: number) => {
    const raw = (now - this.last) / 1000; this.last = now; this.frame(Math.min(raw, 0.05), now / 1000); this.raf = requestAnimationFrame(this.loop);
    // Trade resolution for smoothness on slow devices: first pixels, then shadows.
    this.slow = raw > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 40) { this.slow = 0; if (this.dpr > 0.9) { this.dpr = Math.max(0.85, this.dpr * 0.78); this.resize(); } else this.renderer.shadowMap.enabled = false; }
  };
}

export const webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch { return false; } };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
