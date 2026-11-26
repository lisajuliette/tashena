/**
 * HeroRenderer: framework-free WebGL1 renderer for the Tashena hero (direction B, Gravity).
 * Ported 1:1 from the approved prototype (reference/prototype.dc.html). Keep the numbers as they are.
 *
 * Usage (client only):
 *   const r = new HeroRenderer(canvas, { dark: true, reducedMotion });
 *   r.pointerMove(e.clientX, e.clientY, rootRect);   // on pointermove over the page root
 *   r.pointerDown(e.clientX, e.clientY);             // on pointerdown (ignore buttons and links)
 *   r.setTheme(nextDark, toggleButtonElement);       // starts the radial reveal from the button
 *   r.destroy();
 */
import FRAG from './heroFrag';

export type HeroOptions = {
  dark: boolean;
  reducedMotion?: boolean;
  /** Called every frame with the smoothed tilt (-1..1) so the DOM wordmark can parallax. */
  onTilt?: (x: number, y: number) => void;
};

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const UNIFORMS = [
  'uRes', 'uTime', 'uMouse', 'uPointer', 'uVel', 'uPresence', 'uClick', 'uClickPos',
  'uCenter', 'uZoom', 'uWave', 'uFrom', 'uTo', 'uWaveAmp', 'uTrail',
] as const;
type U = (typeof UNIFORMS)[number];

const TRAIL = 14;
const IDLE_AFTER = 2.5; // seconds without input before the autopilot drifts the pointer
const WAVE_MS = 1300; // theme reveal duration
const WAVE_MS_REDUCED = 400;

export class HeroRenderer {
  private gl: WebGLRenderingContext | null = null;
  private u = {} as Record<U, WebGLUniformLocation | null>;
  private raf = 0;
  private dead = false;
  private reduce: boolean;
  private onTilt?: HeroOptions['onTilt'];

  private t = 0;
  private last = performance.now();
  private acc = 0;
  private frames = 0;
  private scale = 0.72;
  private maxScale = 1;

  private mt: [number, number] = [0, 0]; // tilt target, -1..1 across the page root
  private m: [number, number] = [0, 0];
  private pTarget: [number, number] = [0.3, 0.1]; // pointer target in uv0 units (centre origin, height = 1)
  private pt: [number, number] = [0.3, 0.1];
  private vel: [number, number] = [0, 0];
  private presence = 0;
  private lastMove = -100;
  private lastSpawn = 0;
  private clickAt = -100;
  private clickPos: [number, number] = [0, 0];
  private trail = new Float32Array(TRAIL * 4);
  private trailIdx = 0;
  private wave = { from: 0, to: 0, start: -1, ox: 0, oy: 0 };

  constructor(private canvas: HTMLCanvasElement, opts: HeroOptions) {
    this.reduce = !!opts.reducedMotion;
    this.onTilt = opts.onTilt;
    const d = opts.dark ? 1 : 0;
    this.wave.from = d;
    this.wave.to = d;
    for (let i = 0; i < TRAIL; i++) this.trail[i * 4 + 2] = -100;
    this.init();
  }

  /** false when WebGL is unavailable: show the CSS fallback instead. */
  get ok() {
    return !!this.gl;
  }

  setReducedMotion(v: boolean) {
    this.reduce = v;
  }

  private init() {
    const gl = this.canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      return s;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      console.warn(gl.getProgramInfoLog(pr));
      return;
    }
    gl.useProgram(pr);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    UNIFORMS.forEach((n) => (this.u[n] = gl.getUniformLocation(pr, n)));
    this.gl = gl;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.maxScale = Math.min(dpr, 1.5) * 0.85;
    this.scale = Math.min(0.72, this.maxScale);
    this.canvas.addEventListener('webglcontextlost', this.onLost, false);
    const loop = (now: number) => {
      if (this.dead) return;
      this.raf = requestAnimationFrame(loop);
      this.frame(now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.raf);
    this.gl = null;
  };

  private toUv(clientX: number, clientY: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [(clientX - r.left - r.width / 2) / r.height, -(clientY - r.top - r.height / 2) / r.height];
  }

  pointerMove(clientX: number, clientY: number, root: DOMRect) {
    this.mt = [((clientX - root.left) / root.width) * 2 - 1, -(((clientY - root.top) / root.height) * 2 - 1)];
    this.pTarget = this.toUv(clientX, clientY);
    this.lastMove = this.t;
  }

  pointerDown(clientX: number, clientY: number) {
    this.clickAt = this.t;
    this.clickPos = this.toUv(clientX, clientY);
    this.pTarget = this.clickPos;
    this.lastMove = this.t;
  }

  /** Start the radial theme reveal from the centre of `origin` (the toggle button). */
  setTheme(dark: boolean, origin?: Element | null) {
    const cr = this.canvas.getBoundingClientRect();
    if (origin) {
      const br = origin.getBoundingClientRect();
      this.wave.ox = (br.left + br.width / 2 - cr.left - cr.width / 2) / cr.height;
      this.wave.oy = -(br.top + br.height / 2 - cr.top - cr.height / 2) / cr.height;
    }
    this.wave.from = this.wave.to;
    this.wave.to = dark ? 1 : 0;
    this.wave.start = performance.now() / 1000;
  }

  private frame(now: number) {
    const gl = this.gl;
    const c = this.canvas;
    const u = this.u;
    if (!gl) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;

    // Adaptive resolution: hold ~33-55 fps by scaling the drawing buffer.
    this.acc += dt;
    this.frames++;
    if (this.frames >= 40) {
      const avg = this.acc / this.frames;
      if (avg > 0.03 && this.scale > 0.4) this.scale -= 0.08;
      else if (avg < 0.018 && this.scale < this.maxScale) this.scale += 0.04;
      this.acc = 0;
      this.frames = 0;
    }
    const W = c.clientWidth;
    const H = c.clientHeight;
    if (!W || !H) return;
    const w = Math.max(2, Math.round(W * this.scale));
    const h = Math.max(2, Math.round(H * this.scale));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    gl.viewport(0, 0, w, h);

    this.t += dt * (this.reduce ? 0.25 : 1);
    const aspect = W / H;

    // Autopilot: when idle, the pointer drifts on a slow Lissajous path so the texture keeps moving.
    const idle = this.t - this.lastMove > IDLE_AFTER;
    if (idle) {
      this.pTarget = [0.42 * aspect * Math.sin(this.t * 0.17), 0.28 * Math.sin(this.t * 0.29 + 1.0)];
      this.mt = [(this.pTarget[0] / (aspect * 0.5)) * 0.5, this.pTarget[1] * 1.2];
    }
    this.presence += ((idle ? 0.55 : 1) - this.presence) * (1 - Math.pow(0.1, dt));
    const kp = 1 - Math.pow(idle ? 0.3 : 0.0005, dt);
    const prev: [number, number] = [this.pt[0], this.pt[1]];
    this.pt[0] += (this.pTarget[0] - this.pt[0]) * kp;
    this.pt[1] += (this.pTarget[1] - this.pt[1]) * kp;
    if (dt > 0) {
      const kv = 1 - Math.pow(0.02, dt);
      this.vel[0] += ((this.pt[0] - prev[0]) / dt - this.vel[0]) * kv;
      this.vel[1] += ((this.pt[1] - prev[1]) / dt - this.vel[1]) * kv;
    }
    const k = 1 - Math.pow(0.02, dt);
    this.m[0] += (this.mt[0] - this.m[0]) * k;
    this.m[1] += (this.mt[1] - this.m[1]) * k;

    // Sparkle trail: spawn on fast real movement only.
    if (!idle && !this.reduce) {
      const sp = Math.hypot(this.vel[0], this.vel[1]);
      if (sp > 1.1 && this.t - this.lastSpawn > 0.032) {
        const i = this.trailIdx * 4;
        this.trail[i] = this.pt[0] + (Math.random() - 0.5) * 0.03;
        this.trail[i + 1] = this.pt[1] + (Math.random() - 0.5) * 0.03;
        this.trail[i + 2] = this.t;
        this.trail[i + 3] = 0.012 + Math.random() * 0.02;
        this.trailIdx = (this.trailIdx + 1) % TRAIL;
        this.lastSpawn = this.t;
      }
    }
    this.onTilt?.(this.m[0], this.m[1]);

    const mobile = aspect < 0.85;
    const zoom = aspect >= 1.2 ? 4.4 : 4.4 * Math.pow(1.2 / aspect, 0.72);
    const wv = this.wave;
    let R = 0;
    let amp = 0;
    if (wv.start >= 0) {
      const dur = (this.reduce ? WAVE_MS_REDUCED : WAVE_MS) / 1000;
      const p = Math.min(1, (now / 1000 - wv.start) / dur);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      R = e * (Math.sqrt(aspect * aspect + 1) + 0.3);
      amp = this.reduce ? 0 : Math.sin(Math.PI * p);
      if (p >= 1) {
        wv.from = wv.to;
        wv.start = -1;
        R = 0;
      }
    }

    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uTime, this.t);
    gl.uniform2f(u.uMouse, this.m[0], this.m[1]);
    gl.uniform2f(u.uPointer, this.pt[0], this.pt[1]);
    gl.uniform2f(u.uVel, this.vel[0], this.vel[1]);
    gl.uniform1f(u.uPresence, this.presence);
    gl.uniform1f(u.uClick, this.t - this.clickAt);
    gl.uniform2f(u.uClickPos, this.clickPos[0], this.clickPos[1]);
    gl.uniform2f(u.uCenter, 0, mobile ? 0.1 : 0.04);
    gl.uniform1f(u.uZoom, zoom);
    gl.uniform3f(u.uWave, wv.ox, wv.oy, R);
    gl.uniform1f(u.uFrom, wv.from);
    gl.uniform1f(u.uTo, wv.to);
    gl.uniform1f(u.uWaveAmp, amp);
    gl.uniform4fv(u.uTrail, this.trail);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Pause when the tab is hidden; resume when visible. */
  setPaused(paused: boolean) {
    if (paused) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else if (!this.raf && this.gl && !this.dead) {
      this.last = performance.now();
      const loop = (now: number) => {
        if (this.dead) return;
        this.raf = requestAnimationFrame(loop);
        this.frame(now);
      };
      this.raf = requestAnimationFrame(loop);
    }
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
  }
}
