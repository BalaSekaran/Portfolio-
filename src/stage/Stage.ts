import * as THREE from 'three';
import { getLenis, onFrame } from '../motion/engine';
import { isReady, onReady } from './bridge';
import { Nib } from './Nib';
import { Bala } from './Bala';
import { sound } from '../lib/sound';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeDust, makeWetGround } from './atmosphere';
import { CAM, DARK, CORRIDOR, EXPERTISE_SPAN, FEATURED, FLOOR_WORDS, PORTAL_Z, screenPlacement } from './plan';
import { ringShape, roundedRect, wordGeometry } from './shapes';
import { PROJECTS } from '../data/projects';
import { floorTexture, floorWordTexture, glowTexture, panelTexture, tagTexture } from './textures';

type Anchor = { y: number; z: number; dark: number; look: number; name: string };

export type StageOptions = {
  reduced: boolean;
  onProgress: (p: number) => void;
  tags: string[];
  panels: { side: 1 | -1; z: number; kicker: string; title: string; sub: string; word: string }[];
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const col = (hex: string) => new THREE.Color(hex);

// Day and night values for everything the theme touches.
const THEME = {
  horizon: [col('#f1f0eb'), col('#151924')],
  zenith: [col('#c3c9d4'), col('#05070c')],
  floor: [col('#f4f3ee'), col('#22252d')],
  arch: [col('#dcdbd6'), col('#41444c')],
  slat: [col('#1b2335'), col('#0b0e16')],
  word: [col('#2b3039'), col('#7d838f')],
  strip: [col('#ffd6a0'), col('#ffab58')],
  monolith: [col('#18263d'), col('#0c1220')],
  plinth: [col('#d2d1cb'), col('#2d3038')],
  letters: [col('#13203a'), col('#0e1628')],
};

// The weather outside the entrance.
const STORM = {
  fog: col('#b4bec9'),
  floor: col('#3e4650'),
  sun: col('#e6eef6'),
  letters: col('#1c3049'),
  dustDay: col('#262b33'),
  dustNight: col('#ffc98a'),
};

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const SKY_FRAG = /* glsl */ `
uniform float uDark;
uniform float uTime;
uniform float uWeather;
uniform vec3 uSunDir;
uniform vec3 uHorizon;
uniform vec3 uZenith;
varying vec3 vDir;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uHorizon, uZenith, pow(h, 0.5));
  // Outside the entrance: cool overcast. Deep slate overhead, a thin band of
  // silver light low on the horizon, brightest off to the right.
  float sunward = max(dot(d, uSunDir), 0.0);
  vec3 storm = mix(vec3(0.68, 0.74, 0.8), vec3(0.13, 0.175, 0.25), smoothstep(0.0, 0.22, d.y));
  storm += vec3(0.82, 0.87, 0.93) * exp(-h * 22.0) * (0.25 + 0.75 * sunward) * 0.35;
  storm += vec3(0.86, 0.9, 0.95) * pow(sunward, 8.0) * 0.18;
  // The storm front is heavier on the left, where the headline sits.
  float shadeL = smoothstep(-0.1, 0.08, d.y) * smoothstep(0.35, -0.5, d.x);
  storm *= 1.0 - 0.55 * shadeL;
  c = mix(c, storm, uWeather);
  c += vec3(1.0, 0.96, 0.9) * (pow(sunward, 7.0) * 0.12 + pow(sunward, 60.0) * 0.28) * (1.0 - uDark) * (1.0 - uWeather);

  float dusk = smoothstep(0.3, 0.75, uDark);
  float amount = mix(mix(0.5, 0.9, dusk), 0.96, uWeather) * (1.0 - smoothstep(0.86, 0.99, uDark));
  if (amount > 0.001) {
  vec2 uv = d.xz / (d.y + 0.14);
  vec3 drift = vec3(uv * 0.9 + vec2(uTime * 0.006, uTime * 0.002), uTime * 0.01);
  float n = fbm(drift);
  // Heaped, creased cloud rather than soft fog.
  n = mix(n, 1.0 - abs(n * 2.0 - 1.0), 0.3 * uWeather);
  // Light from the sun side: compare with a sample nudged towards it.
  float toward = fbm(drift + vec3(uSunDir.xz * 0.35, 0.0));
  float lit = clamp(0.55 + (n - toward) * 3.2, 0.0, 1.0);
  float edge = mix(0.38, 0.33, uWeather);
  float cloud = smoothstep(edge, edge + mix(0.42, 0.3, uWeather), n) * smoothstep(0.0, 0.14, d.y);
  vec3 cloudCol = mix(vec3(1.0), vec3(0.62, 0.66, 0.73), dusk);
  // Streaky slate cloud with silver edges where the light catches.
  vec3 heavy = mix(vec3(0.11, 0.145, 0.2), vec3(0.4, 0.46, 0.54), lit);
  heavy = mix(heavy, vec3(0.74, 0.79, 0.85), exp(-h * 10.0) * 0.5);
  heavy *= 1.0 - 0.45 * shadeL;
  // Heavier overhead: the deck darkens as it climbs away from the horizon.
  heavy *= mix(1.0, 0.62, smoothstep(0.12, 0.42, d.y));
  cloudCol = mix(cloudCol, heavy, uWeather);
  c = mix(c, cloudCol, cloud * amount);
  }
  float star = step(0.9972, hash(floor(d * 420.0))) * smoothstep(0.8, 1.0, uDark) * smoothstep(0.04, 0.3, d.y);
  c += star * 0.85;
  gl_FragColor = vec4(c, 1.0);
}`;

const LINES: Record<string, string> = {
  Entrance: "Hi, I'm Nib! Scroll and I'll show you round.",
  About: 'Meet Bala: AI-focused UI/UX designer.',
  Expertise: 'Pick a practice. Skills light up.',
  'Experience · Now': 'Now at Error Makes Clever.',
  'Experience · Before': 'Before: Changepond, Richken, Five Two.',
  'Selected work': 'Lights down. Best work ahead.',
  'Selected work · More': `${PROJECTS.length - FEATURED.length} more projects here.`,
  Contact: "That's the tour. Say hi to Bala!",
};

// Text inside these does not move with the scroll (sticky or fixed), so the
// bubble reads where it is live instead of from the page-space cache.
const LIVE_OBSTACLES = '.expertise__stage, .nav, .study-bar';

// Page text the speech bubble should stay off.
const OBSTACLES = [
  '#main h1',
  '#main h2',
  '#main h3',
  '#main p',
  '#main li',
  '#main a',
  '#main button',
  '#main dl',
  '.nav__bar',
  '.nav__side',
  '.nav__brand',
].join(',');

/** What Bala says when Nib introduces him in a hall. */
const BALA_HI: Record<string, string> = {
  About: "Hi! 👋 I'm Bala.",
  Contact: "Hi! 👋 Let's talk.",
};

// Bala's lines when clicked.
const BALA_LINES = [
  "வணக்கம்! I'm Bala.",
  'Hands in pockets, head in Figma.',
  'Ask me about design systems.',
  'Clear flows beat clever flows.',
];

// Where Bala stands: just inside the door (about), then by the contact text.
const BALA_SPOTS = {
  // Framed by the doorway from the entrance; Nib steps round him on the way in.
  // Close enough to read clearly (about 1.5x the old size), clear of the bench.
  about: new THREE.Vector3(-2.4, 0, CAM.about - 11),
  contact: new THREE.Vector3(4.2, 0, CAM.contact - 10.5),
};

const QUIPS = ['Wheee!', 'Sharp as ever.', 'I sketch. Bala ships.', '2B or not 2B?', 'Psst. Try the tabs.', 'Easy, I bruise!'];

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 900);
  private clock = new THREE.Clock();
  private anchors: Anchor[] = [];
  private stopFrames = () => {};
  private active = true;
  private reduced: boolean;
  private pointer = new THREE.Vector2();
  private pointerTarget = new THREE.Vector2();
  private cur: { z: number; dark: number; look: number; first: boolean } = { z: CAM.hero, dark: DARK.hero, look: 0, first: true };
  private tone = '';
  private section = '';
  private hud: { way: HTMLElement | null; metres: Element | null; place: Element | null; walked: number; m: number } = {
    way: null,
    metres: null,
    place: null,
    walked: -1,
    m: -1,
  };
  /** Scroll and viewport, kept from their events: never read in the frame. */
  private scrollY = window.scrollY;
  private vw = window.innerWidth;
  private vh = window.innerHeight;
  private bubbleW = 0;
  private bubbleH = 0;
  private sky!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private fog = new THREE.Fog(0xffffff, 25, 160);
  private hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d94, 1.5);
  private sun = new THREE.DirectionalLight(0xffffff, 1.6);
  private lamp = new THREE.PointLight(0xffb066, 0, 38, 1);
  private mats = {
    floor: new THREE.MeshStandardMaterial({ roughness: 0.62 }),
    monolith: new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.28 }),
    arch: new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.06 }),
    slat: new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }),
    // Light strips glow through the haze, so the corridor reads as receding lines of light.
    strip: new THREE.MeshBasicMaterial({ fog: false }),
    word: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    plinth: new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    letters: new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.18 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.35, metalness: 0.4 }),
  };
  private words: THREE.Mesh[] = [];
  private tags: { sprite: THREE.Sprite; base: THREE.Vector3; phase: number; label: string; idle: { tex: THREE.Texture; aspect: number }; on?: { tex: THREE.Texture; aspect: number } }[] = [];
  private focus = new Set<string>();
  private nib = new Nib();
  private bala!: Bala;
  private balaLine = 0;
  private balaWaveAt = -1;
  /** His own hello, after Nib's introduction, and its words. */
  private balaHiAt = -1;
  private balaHi = '';
  private balaHovered = false;
  /** The last pointer was a mouse (touch and pen taps do not hover). */
  private mouse = false;
  private balaSpot = new THREE.Vector3();
  /** Who the speech bubble belongs to. */
  private speaker: 'nib' | 'bala' = 'nib';
  private nibSpeed = 0;
  private lastZ: number = CAM.hero;
  private ray = new THREE.Raycaster();
  private rawPointer = new THREE.Vector2(9, 9);
  private nibHover = false;
  /** Scratch vector for the frame's projections (no allocation per frame). */
  private tmp = new THREE.Vector3();
  private rayDirty = true;
  private rayZ = 0;
  private onBala = false;
  private onNib = false;
  private inside = false;
  private frameAvg = 1 / 60;
  private tuneAt = 3;
  private weather = 1;
  private dust = makeDust(window.innerWidth < 700 ? 360 : 760);
  private reflectScale = window.innerWidth < 700 ? 0.35 : 0.5;
  private wet: ReturnType<typeof makeWetGround> | null = null;
  private slats!: THREE.InstancedMesh;
  private slabs!: THREE.InstancedMesh;
  // The first arches behind the door stand taller than the door frame, so from
  // outside they would peek over it. They fade in only once you walk through.
  private nearArches = new THREE.Group();
  private nearArch = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true });
  private nearStrip = new THREE.MeshBasicMaterial({ fog: false, transparent: true });
  /** 0 on tall screens, up to 1 on short ones, where the headline reaches lower. */
  private short = 0;
  /** How far the camera has stepped back from its usual spot (portrait screens, the entrance). */
  private camBack = 0;
  private gateGlow = new THREE.MeshBasicMaterial({ color: 0xf1e6d2 });
  private sunDay = new THREE.Vector3(-18, 30, 24);
  private sunStorm = new THREE.Vector3(42, 30, 14);
  private nibPan = 0;
  private nibDist = 11;
  private arch = 0;
  /** Page text the bubble avoids, in page coordinates (see refresh). */
  private obstaclesPage: { left: number; right: number; top: number; bottom: number }[] = [];
  private obstacles: { left: number; right: number; top: number; bottom: number }[] = [];
  private liveRects: { left: number; right: number; top: number; bottom: number }[] = [];
  private liveAt = -1;
  /** A loading screen hides the canvas while it warms up (false: the visitor is already in). */
  private covered = !isReady();
  private offCover: () => void = () => {};
  private rayTick = 0;
  private spot = 0;
  private bubble: HTMLElement | null = null;
  private bubbleUntil = 0;
  private spoken = '';
  private quip = 0;
  private embers!: THREE.Points;
  private portalGlow!: THREE.Sprite;
  private manager = new THREE.LoadingManager();
  private progress = { core: 0, fonts: 0, files: 0, warm: 0 };
  private filesIn = false;
  private fontsIn = false;
  /** 0 not yet, 1 compiling (nothing is drawn meanwhile), 2 done. */
  private warmState = 0;
  private disposed = false;
  private ro = new ResizeObserver(() => this.refresh());

  private canvas: HTMLCanvasElement;
  private opts: StageOptions;

  constructor(canvas: HTMLCanvasElement, opts: StageOptions) {
    this.canvas = canvas;
    this.opts = opts;
    this.reduced = opts.reduced;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene.fog = this.fog;

    this.manager.onProgress = (_u, loaded, total) => {
      this.progress.files = total ? loaded / total : 1;
      this.report();
    };
    this.manager.onLoad = () => {
      this.filesIn = true;
      void this.warm();
    };
    // Never wait on a stuck file for ever: warm up with what is in.
    setTimeout(() => {
      this.filesIn = true;
      void this.warm();
    }, 9000);

    this.build();
    this.progress.core = 1;
    this.report();
    // Start compiling what is built already while the files and fonts load;
    // warm() later only adds what came in since (the rest is cached).
    void this.compileAll();
    setTimeout(() => this.warmed(), 12000);
    this.offCover = onReady(() => {
      this.covered = false;
    });

    this.onResize();
    window.addEventListener('resize', this.onResizeSoon);
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('click', this.onClick);
    this.bubble = document.querySelector<HTMLElement>('[data-nib-say]');
    this.nib.onStep = (foot, strength) =>
      sound.play('step', { pan: this.nibPan, level: strength * Math.min(1, 12 / this.nibDist), pitch: foot ? 1 : 0.9 });
    document.addEventListener('visibilitychange', this.onVisibility);
    const main = document.getElementById('main');
    if (main) this.ro.observe(main);
    this.stopFrames = onFrame(this.loop);

    // Text on canvases needs the web fonts first.
    Promise.race([
      Promise.all([document.fonts.load(`800 100px "Bricolage Grotesque Variable"`), document.fonts.load(`500 40px "Bricolage Grotesque Variable"`), document.fonts.load(`400 40px "DM Mono"`)]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).then(() => {
      if (this.disposed) return;
      this.buildText();
      this.progress.fonts = 1;
      this.fontsIn = true;
      this.report();
      void this.warm();
    });
  }

  /**
   * Compiles every shader program (for the screen and for the wet floor's
   * reflection, which needs its own variants) and uploads every texture while
   * the loading screen is up, using the GPU's parallel compile. Otherwise each
   * compiles the first time it comes into view, and on an integrated GPU each
   * one freezes the walk for a moment (about 1.2 s in all on an Intel HD 620).
   */
  private async warm() {
    if (this.warmState || this.disposed || !this.filesIn || !this.fontsIn) return;
    this.warmState = 1;
    await this.compileAll();
    if (this.disposed) return;
    const seen = new Set<THREE.Texture>();
    const upload = (v: unknown) => {
      const t = v as THREE.Texture | null;
      if (t?.isTexture && !(t as THREE.VideoTexture).isVideoTexture && t.image) seen.add(t);
    };
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
        for (const v of Object.values(mat)) upload(v);
        const u = (mat as THREE.ShaderMaterial).uniforms;
        if (u) for (const k in u) upload(u[k].value);
      }
    });
    let slice = performance.now();
    for (const t of seen) {
      if (this.disposed) return;
      if (this.warmState === 2 && this.covered) break; // the 12 s fallback already let the visitor in
      if (performance.now() - slice > 8) {
        await new Promise((r) => requestAnimationFrame(r));
        slice = performance.now();
      }
      this.renderer.initTexture(t);
    }
    if (this.disposed) return;
    await new Promise((r) => requestAnimationFrame(r));
    if (this.disposed) return;
    if (this.warmState !== 2 && (this.covered || !this.active)) this.drawAllOnce();
    this.warmed();
  }

  /**
   * One draw of everything, hidden and out-of-view things too, under the
   * loading screen: it sends every mesh's geometry to the GPU now. Otherwise
   * the slats and arches at the door upload theirs the first time they show,
   * a 50-70 ms hitch on the first scroll.
   */
  private drawAllOnce() {
    const shown: THREE.Object3D[] = [];
    const culled: THREE.Object3D[] = [];
    this.scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        shown.push(o);
      }
      if (o.frustumCulled) {
        o.frustumCulled = false;
        culled.push(o);
      }
    });
    try {
      this.renderer.render(this.scene, this.camera);
    } catch {
      // Never block the visit on a warm-up draw.
    } finally {
      for (const o of shown) o.visible = false;
      for (const o of culled) o.frustumCulled = true;
    }
  }

  private warmed() {
    if (this.warmState === 2) return;
    this.warmState = 2;
    // Judge the frame rate only from here: the loading frames are not the walk.
    this.tuneAt = this.clock.elapsedTime + 3;
    this.frameAvg = 1 / 60;
    this.progress.warm = 1;
    this.report();
  }

  /** compileAsync for everything in the scene, hidden things too, for the screen and the reflection. */
  private async compileAll() {
    const r = this.renderer;
    const hidden: THREE.Object3D[] = [];
    this.scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        hidden.push(o);
      }
    });
    try {
      const screen = r.compileAsync(this.scene, this.camera);
      let mirror: Promise<unknown> = Promise.resolve();
      const rt = this.wet?.mesh.getRenderTarget();
      if (rt) {
        const prev = r.getRenderTarget();
        r.setRenderTarget(rt);
        mirror = r.compileAsync(this.scene, this.camera);
        r.setRenderTarget(prev);
      }
      await Promise.all([screen, mirror]);
    } catch {
      // A failed compile shows up on first draw anyway; never block the visit.
    } finally {
      for (const o of hidden) o.visible = false;
    }
  }

  private report() {
    const p = this.progress;
    this.opts.onProgress(p.core * 0.2 + p.fonts * 0.2 + p.files * 0.35 + p.warm * 0.25);
  }

  // ───────────────────────────────── scene

  private build() {
    const s = this.scene;
    this.sun.position.set(-18, 30, 24);
    s.add(this.hemi, this.sun, this.lamp);

    // Sky dome that follows the camera.
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(500, 48, 24),
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uDark: { value: 0 }, uTime: { value: 0 }, uWeather: { value: 1 }, uSunDir: { value: new THREE.Vector3(0.6, 0.12, -0.8).normalize() }, uHorizon: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() } },
      }),
    );
    // Drawn after the other opaque things (it sits at depth 1.0, so the depth
    // test leaves it only the pixels nothing else covered): its noise then runs
    // on the open sky alone, not on every pixel of the screen.
    this.sky.renderOrder = 1000;
    s.add(this.sky);

    // Floor.
    const ft = floorTexture();
    ft.repeat.set(220 / 4.5, 700 / 4.5);
    this.mats.floor.map = ft;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 700), this.mats.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = -220;
    s.add(floor);

    // Puddles that mirror the entrance (skipped where the user prefers less motion on small screens).
    this.wet = makeWetGround(this.reflectScale);
    s.add(this.wet.mesh, this.dust);

    this.buildEntrance();
    this.buildCorridor();
    this.buildScreens();
    this.buildPortal();
    this.buildGuide();
  }

  private archGeo(w: number, h: number, r: number, t: number, depth: number, glow = 0.12) {
    const ring = new THREE.ExtrudeGeometry(ringShape(w, h, r, t), {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.1,
      bevelSegments: 2,
      curveSegments: 18,
    });
    ring.translate(0, 0, -depth / 2);
    const iw = w - 2 * t;
    const ih = h - 2 * t;
    const ir = Math.max(0.2, r - t * 0.6);
    const strip = roundedRect(new THREE.Shape(), iw + 0.04, ih + 0.04, ir, t - 0.02);
    strip.holes.push(roundedRect(new THREE.Path(), iw - glow, ih - glow, Math.max(0.15, ir - glow / 2), t + glow / 2));
    const stripGeo = new THREE.ExtrudeGeometry(strip, { depth: depth * 0.26, bevelEnabled: false, curveSegments: 18 });
    stripGeo.translate(0, 0, -depth * 0.13);
    return { ring, strip: stripGeo };
  }

  private buildEntrance() {
    const scale = 0.8;
    const depth = 3;
    const gap = 5.2;
    const left = wordGeometry('BA', depth);
    const right = wordGeometry('LA', depth);
    const mk = (geos: THREE.BufferGeometry[]) => {
      const m = new THREE.Mesh(mergeGeometries(geos), this.mats.letters);
      m.scale.setScalar(scale);
      return m;
    };
    const a = mk(left.geos);
    a.position.set(-gap - left.width * scale, 0, -depth * scale * 0.5);
    const b = mk(right.geos);
    b.position.set(gap, 0, -depth * scale * 0.5);
    this.scene.add(a, b);

    // A doorway, not a window: the frame is sunk until its rounded bottom
    // corners and sill are under the floor, so straight jambs meet the ground.
    // Top edge stays at y = 8.7.
    const gateSink = 3.05;
    const gate = this.archGeo(8.4, 8.7 + gateSink, 2.6, 1.05, 2.2, 0.22);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(gate.ring, this.mats.arch), new THREE.Mesh(gate.strip, this.gateGlow));
    g.position.set(0, -gateSink, 0);
    this.scene.add(g);
  }

  private buildCorridor() {
    const busy = [
      ...this.opts.panels.map((p) => p.z),
      ...FEATURED.map((_, i) => screenPlacement(i).z),
    ];
    const near = (z: number, d: number) => busy.some((b) => Math.abs(b - z) < d);

    // Slim, tall arches with a warm light strip along the inner edge. All of
    // them are merged into one mesh (and the strips into another): two draw
    // calls for the whole corridor.
    // Sunk like the door so the legs run straight into the floor; top edge at 12.2.
    const archSink = 3.65;
    const arch = this.archGeo(10.6, 12.2 + archSink, 3.3, 0.78, 0.95, 0.4);
    const rings: THREE.BufferGeometry[] = [];
    const strips: THREE.BufferGeometry[] = [];
    const archZ: number[] = [];
    for (let z = CORRIDOR.from; z > PORTAL_Z + 24; z -= CORRIDOR.gap) {
      // Only the arch that would cut through a screen or panel steps aside.
      if (near(z, 4.5)) continue;
      archZ.push(z);
      if (z > -30) {
        this.nearArches.add(
          new THREE.Mesh(arch.ring.clone().translate(0, -archSink, z), this.nearArch),
          new THREE.Mesh(arch.strip.clone().translate(0, -archSink, z), this.nearStrip),
        );
        continue;
      }
      rings.push(arch.ring.clone().translate(0, -archSink, z));
      strips.push(arch.strip.clone().translate(0, -archSink, z));
    }
    this.scene.add(this.nearArches, new THREE.Mesh(mergeGeometries(rings), this.mats.arch), new THREE.Mesh(mergeGeometries(strips), this.mats.strip));

    // Low curved benches beside every third arch, lit along the foot.
    const benchShape = roundedRect(new THREE.Shape(), 1.3, 0.85, 0.36);
    const benchGeo = new THREE.ExtrudeGeometry(benchShape, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 10 });
    benchGeo.translate(0, 0, -1.7);
    const footGeo = new THREE.BoxGeometry(0.05, 0.07, 3.2);
    const benchM: THREE.Matrix4[] = [];
    const footM: THREE.Matrix4[] = [];
    const bm = new THREE.Matrix4();
    archZ.forEach((z, i) => {
      if (i % 3 !== 1 || z < CAM.more) return; // Nib roams wide near Contact
      for (const side of [-1, 1]) {
        const x = side * 3.75;
        bm.makeTranslation(x, 0, z - CORRIDOR.gap * 0.5);
        benchM.push(bm.clone());
        bm.makeTranslation(x - side * 0.7, 0.16, z - CORRIDOR.gap * 0.5);
        footM.push(bm.clone());
      }
    });
    const benches = new THREE.InstancedMesh(benchGeo, this.mats.plinth, benchM.length);
    benchM.forEach((mat, i) => benches.setMatrixAt(i, mat));
    const feet = new THREE.InstancedMesh(footGeo, this.mats.strip, footM.length);
    footM.forEach((mat, i) => feet.setMatrixAt(i, mat));
    this.scene.add(benches, feet);

    // Tall dark monoliths standing outside the arches, the corridor's walls.
    const mr = rng(19);
    const slab = new THREE.BoxGeometry(1, 1, 1);
    slab.translate(0, 0.5, 0);
    const slabM: THREE.Matrix4[] = [];
    for (let z = -22; z > PORTAL_Z + 20; z -= 10 + mr() * 7) {
      for (const side of [-1, 1]) {
        if (near(z, 9) || mr() < 0.18) continue;
        const w = 2.2 + mr() * 2.6;
        const x = side * (8.4 + w / 2 + mr() * 3.5);
        bm.compose(new THREE.Vector3(x, 0, z + mr() * 3), new THREE.Quaternion(), new THREE.Vector3(w, 13 + mr() * 15, 2.4 + mr() * 4));
        slabM.push(bm.clone());
      }
    }
    const slabs = new THREE.InstancedMesh(slab, this.mats.monolith, slabM.length);
    slabM.forEach((mat, i) => slabs.setMatrixAt(i, mat));
    this.slabs = slabs;
    this.scene.add(slabs);

    // Tall slats either side, like a colonnade seen through the arches.
    const r = rng(7);
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    const list: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    for (let z = -34; z > PORTAL_Z - 30; z -= 1.35) {
      for (const side of [-1, 1]) {
        if (near(z, 7)) continue;
        const x = side * (8.6 + r() * 7);
        const h = 7 + r() * 20;
        const w = 0.45 + r() * 0.9;
        m.compose(new THREE.Vector3(x, 0, z + r() * 0.6), new THREE.Quaternion(), new THREE.Vector3(w, h, 0.5 + r() * 0.6));
        list.push(m.clone());
      }
    }
    const inst = new THREE.InstancedMesh(box, this.mats.slat, list.length);
    list.forEach((mat, i) => inst.setMatrixAt(i, mat));
    this.slats = inst;
    this.scene.add(inst);
  }

  private buildScreens() {
    const loader = new THREE.TextureLoader(this.manager);
    FEATURED.forEach((slug, i) => {
      const { x, z } = screenPlacement(i);
      const tex = loader.load(`/projects/${slug}/thumb-1200.webp`);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      const face = new THREE.MeshBasicMaterial({ map: tex });
      const W = 10;
      const H = 6.25;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, H + 0.3, 0.3), [
        this.mats.frame,
        this.mats.frame,
        this.mats.frame,
        this.mats.frame,
        this.mats.frame,
        this.mats.frame,
      ]);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), face);
      front.position.z = 0.16;
      const g = new THREE.Group();
      screen.position.y = front.position.y = 4.9;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(W, 0.07, 0.07), this.mats.strip);
      glow.position.set(0, 4.9 - H / 2 - 0.25, 0.2);
      g.add(screen, front, glow);
      for (const px of [-W * 0.32, W * 0.32]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), this.mats.frame);
        pole.position.set(px, 0.9, 0);
        g.add(pole);
      }
      g.position.set(x, 0, z);
      g.rotation.y = x > 0 ? -0.55 : 0.55;
      this.scene.add(g);
    });
  }

  private buildPortal() {
    const p = this.archGeo(16, 14.5, 4.2, 1.35, 2.4, 0.5);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(p.ring, this.mats.arch), new THREE.Mesh(p.strip, this.mats.strip));
    g.position.set(0, -1.1, PORTAL_Z);
    this.scene.add(g);

    this.portalGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTexture('255,171,88'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }),
    );
    this.portalGlow.scale.set(34, 30, 1);
    this.portalGlow.position.set(0, 6, PORTAL_Z - 3);
    this.scene.add(this.portalGlow);

    // Warm embers drifting round the last portal.
    const r = rng(3);
    const pts = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      pts[i * 3] = (r() - 0.5) * 26;
      pts[i * 3 + 1] = 0.3 + r() * 11;
      pts[i * 3 + 2] = PORTAL_Z + 14 - r() * 24;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    this.embers = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xffb066, size: 0.12, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.scene.add(this.embers);
  }

  private buildGuide() {
    this.nib.group.position.set(1.7, 0, CAM.hero - 11);
    // The photo loads through the stage's manager, so the loading screen waits for it.
    this.bala = new Bala(this.manager, !this.reduced);
    this.bala.group.position.copy(BALA_SPOTS.about);
    this.scene.add(this.nib.group, this.bala.group);
  }

  private buildText() {
    for (const w of FLOOR_WORDS) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(23, 4.5), this.mats.word.clone());
      (m.material as THREE.MeshBasicMaterial).map = floorWordTexture(w.text);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.02, w.z);
      this.words.push(m);
      this.scene.add(m);
    }

    // Floating skill tags in the expertise hall.
    const r = rng(11);
    this.opts.tags.forEach((label, i) => {
      const idle = tagTexture(label, false);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: idle.tex, transparent: true, depthWrite: false }));
      const side = i % 2 === 0 ? -1 : 1;
      const z = lerp(EXPERTISE_SPAN.from, EXPERTISE_SPAN.to, (i + r() * 0.8) / this.opts.tags.length);
      const base = new THREE.Vector3(side * (1.9 + r() * 4.2), 1.3 + r() * 5.4, z);
      sprite.position.copy(base);
      sprite.scale.set(0.5 * idle.aspect, 0.5, 1);
      this.tags.push({ sprite, base, phase: r() * Math.PI * 2, label, idle });
      this.scene.add(sprite);
    });
    this.applyFocus();

    // Boards in the experience hall.
    for (const p of this.opts.panels) {
      const g = new THREE.Group();
      const board = new THREE.Mesh(new THREE.BoxGeometry(5, 7.5, 0.22), [
        this.mats.plinth,
        this.mats.plinth,
        this.mats.plinth,
        this.mats.plinth,
        new THREE.MeshBasicMaterial({ map: panelTexture(p) }),
        this.mats.plinth,
      ]);
      board.position.y = 4.65;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.7, 1.5), this.mats.plinth);
      plinth.position.y = 0.35;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 1.52), this.mats.strip);
      glow.position.y = 0.72;
      g.add(board, plinth, glow);
      g.position.set(p.side * 6.3, 0, p.z);
      g.rotation.y = p.side > 0 ? -0.45 : 0.45;
      this.scene.add(g);
    }
  }

  // ───────────────────────────────── public

  /** Re-read the camera stops written on the page (data-z). */
  refresh() {
    const els = [...document.querySelectorAll<HTMLElement>('#main [data-z]')];
    this.anchors = els
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          y: r.top + window.scrollY + r.height / 2,
          z: Number(el.dataset.z),
          dark: Number(el.dataset.dark ?? 0),
          look: Number(el.dataset.look ?? 0),
          name: el.dataset.name ?? '',
        };
      })
      .sort((a, b) => a.y - b.y);
    const y = window.scrollY;
    this.obstaclesPage = [];
    this.liveAt = -1;
    for (const e of document.querySelectorAll<HTMLElement>(OBSTACLES)) {
      if (e.closest(LIVE_OBSTACLES)) continue; // read live, in placeBubble
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) this.obstaclesPage.push({ left: r.left, right: r.right, top: r.top + y, bottom: r.bottom + y });
    }
  }

  /** The page's scroll as drawn this frame: Lenis' own value, or the last scroll event. */
  private scrollTop() {
    return getLenis()?.animatedScroll ?? this.scrollY;
  }

  setActive(on: boolean) {
    this.active = on;
    this.canvas.style.visibility = on ? 'visible' : 'hidden';
    if (!on) {
      this.inside = false;
      document.documentElement.removeAttribute('data-inside');
    }
    if (on) this.refresh();
  }

  setFocus(labels: string[]) {
    this.focus = new Set(labels);
    this.applyFocus();
  }

  dispose() {
    this.disposed = true;
    this.bala.dispose();
    this.stopFrames();
    this.offCover();
    this.ro.disconnect();
    window.removeEventListener('resize', this.onResizeSoon);
    clearTimeout(this.resizeT);
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('pointermove', this.onPointer);
    document.documentElement.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('click', this.onClick);
    document.documentElement.removeAttribute('data-nib-hover');
    document.documentElement.removeAttribute('data-inside');
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mt) => {
        (mt as THREE.MeshBasicMaterial).map?.dispose();
        mt.dispose();
      });
    });
    this.renderer.dispose();
  }

  // ───────────────────────────────── internals

  private applyFocus() {
    for (const t of this.tags) {
      const on = this.focus.has(t.label);
      if (on && !t.on) t.on = tagTexture(t.label, true);
      const look = on ? t.on! : t.idle;
      t.sprite.material.map = look.tex;
      const h = on ? 0.62 : 0.46;
      t.sprite.scale.set(h * look.aspect, h, 1);
    }
  }

  private onScroll = () => {
    this.scrollY = window.scrollY;
  };

  private resizeT = 0;
  private onResizeSoon = () => {
    this.applySize();
    clearTimeout(this.resizeT);
    this.resizeT = window.setTimeout(this.onResize, 120);
  };

  /** Canvas and camera follow the window at once (a phone's URL bar too). */
  private applySize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.vw = w;
    this.vh = h;
    this.renderer.setSize(w, h, false);
    this.dust.material.uniforms.uPixel.value = this.renderer.getPixelRatio();
    this.camera.aspect = w / h;
    this.short = w / h > 1 ? clamp01((820 - h) / 220) : 0;
    this.camera.fov = w / h < 0.8 ? 62 : w / h < 1.2 ? 52 : 45;
    this.camera.updateProjectionMatrix();
  }

  private onResize = () => {
    this.applySize();
    this.measureBubble();
    this.wet?.resize(this.reflectScale);
    this.refresh();
  };

  /** The pointer has left the page: nothing is under it. */
  private onPointerLeave = () => {
    this.rawPointer.set(9, 9);
    this.mouse = false;
  };

  private onPointer = (e: PointerEvent) => {
    // Only a mouse hovers: a finger's last spot stays put after it lifts.
    this.mouse = e.pointerType === 'mouse';
    this.rawPointer.set((e.clientX / this.vw) * 2 - 1, -(e.clientY / this.vh) * 2 + 1);
    this.rayDirty = true;
    this.pointerTarget.set((e.clientX / this.vw) * 2 - 1, (e.clientY / this.vh) * 2 - 1);
  };

  private hitsBala() {
    if (!this.bala.group.visible) return false;
    this.ray.setFromCamera(this.rawPointer, this.camera);
    return this.ray.intersectObject(this.bala.hitbox, false).length > 0;
  }

  private balaPan() {
    const sp = this.bala.group.position.clone().project(this.camera);
    return Math.max(-1, Math.min(1, sp.x)) * 0.8;
  }

  /** Bala greets the visitor in the first hall and again at the end of the tour. */
  private updateBala(dt: number, time: number) {
    const g = this.bala.group;
    // He moves to the contact spot while it is still far beyond the fog (the
    // about spot is long behind the camera by then), so he never pops in.
    const base = this.cur.z < (CAM.before + CAM.work[0]) / 2 ? BALA_SPOTS.contact : BALA_SPOTS.about;
    // On narrow screens he steps in toward the middle, so he stays in frame at
    // his stop (about 62% of the way from the centre to the edge, at most).
    const stop = base === BALA_SPOTS.contact ? CAM.contact : CAM.about;
    const halfW = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect;
    const x = Math.sign(base.x) * Math.min(Math.abs(base.x), 0.62 * (stop - base.z) * halfW);
    const spot = this.balaSpot.set(x, 0, base.z);
    if (!g.position.equals(spot)) g.position.copy(spot);
    // Drawn while ahead of the camera. 160 is past the far fog in every hall,
    // and covers the hero even on portrait phones, where the camera steps back.
    const ahead = this.camera.position.z - spot.z;
    // Not until his photo and depth are in (or if either failed to load).
    g.visible = this.bala.ready && ahead > 1 && ahead < 160;
    if (!g.visible) {
      // Gone from view mid-wave: back to the still, the clip stopped.
      if (this.bala.waving) this.bala.rest();
      return;
    }
    if (this.balaWaveAt > 0 && time >= this.balaWaveAt) {
      this.balaWaveAt = -1;
      if (!this.reduced) this.bala.nod();
    }
    // He answers once Nib has finished introducing him, and only where he can
    // be seen (the same test that takes his bubble down, a little inside it).
    if (this.balaHiAt > 0 && time >= this.balaHiAt) {
      g.updateMatrixWorld();
      const h = this.bala.headTop.clone().applyMatrix4(g.matrixWorld).project(this.camera);
      const inView = h.z < 1 && Math.abs(h.x) < 0.9 && Math.abs(h.y) < 0.9;
      if (time < this.bubbleUntil) this.balaHiAt = this.bubbleUntil + 0.3;
      else if (!inView) this.balaHiAt = time + 0.25;
      else {
        this.balaHiAt = -1;
        // His own wave (the clip) when it can play; else a flash of the brows.
        const waved = !this.reduced && this.bala.wave();
        if (!waved) this.bala.greet();
        this.say(this.balaHi, waved ? 3.4 : 2.6, 'bala');
      }
    }
    this.bala.hover(this.balaHovered);
    this.bala.update(dt, time, this.camera.position, this.cur.dark, this.pointer, this.reduced);
  }

  private hitsNib() {
    this.ray.setFromCamera(this.rawPointer, this.camera);
    return this.ray.intersectObject(this.nib.group, true).length > 0;
  }

  private onClick = (e: MouseEvent) => {
    if (!this.active) return;
    if ((e.target as HTMLElement).closest('a, button, input, textarea, label, [role="tab"]')) return;
    this.rawPointer.set((e.clientX / this.vw) * 2 - 1, -(e.clientY / this.vh) * 2 + 1);
    if (this.hitsBala()) {
      this.balaHiAt = -1; // this is his hello now
      // Clicked: he waves (the clip); mid-wave, he just answers; without the
      // clip, he laughs.
      if (!this.bala.waving && (this.reduced || !this.bala.wave(true))) {
        this.bala.laugh();
        sound.play('chuckle', { pan: this.balaPan() });
      }
      this.say(BALA_LINES[this.balaLine++ % BALA_LINES.length], 2.8, 'bala');
      return;
    }
    if (!this.hitsNib()) return;
    this.nib.hop();
    sound.play('boing', { pan: this.nibPan });
    this.say(QUIPS[this.quip++ % QUIPS.length], 2.8);
  };

  private say(text: string, seconds: number, who: 'nib' | 'bala' = 'nib') {
    const b = this.bubble;
    if (!b) return;
    this.speaker = who;
    const pan = who === 'bala' ? this.balaPan() : this.nibPan;
    if (b.textContent !== text || !b.classList.contains('is-on')) sound.play('pop', { level: 0.55, pan });
    b.textContent = text;
    b.classList.add('is-on');
    this.measureBubble();
    this.bubbleUntil = this.clock.elapsedTime + seconds;
  }

  /** The bubble's size, read once per line (or resize), never per frame. */
  private measureBubble() {
    const b = this.bubble;
    if (!b) return;
    this.bubbleW = b.offsetWidth;
    this.bubbleH = b.offsetHeight;
  }

  private onVisibility = () => {
    if (!document.hidden) this.clock.getDelta();
  };

  private sample() {
    const a = this.anchors;
    if (!a.length) return { z: CAM.hero, dark: DARK.hero, look: 0, name: 'Entrance' };
    const s = this.scrollTop() + this.vh / 2;
    if (s <= a[0].y) return a[0];
    if (s >= a[a.length - 1].y) return a[a.length - 1];
    let i = 0;
    while (i < a.length - 1 && a[i + 1].y < s) i++;
    const A = a[i];
    const B = a[i + 1];
    const t = clamp01((s - A.y) / Math.max(1, B.y - A.y));
    const e = smooth(t);
    return { z: lerp(A.z, B.z, t), dark: lerp(A.dark, B.dark, e), look: lerp(A.look, B.look, e), name: t < 0.5 ? A.name : B.name };
  }

  private loop = () => {
    if (!this.active || document.hidden) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.1);
    const time = this.clock.elapsedTime;
    this.tune(rawDt, time);
    const target = this.sample();
    const k = this.reduced || this.cur.first ? 1 : 1 - Math.exp(-dt * 7);
    // Lenis already eases the scroll: easing the walk as much again made it
    // trail the wheel. With Lenis, the walk follows closely; the mood (dark,
    // look) keeps its slow ease.
    const kz = this.reduced || this.cur.first ? 1 : getLenis() ? 1 - Math.exp(-dt * 16) : k;
    this.cur.first = false;
    this.cur.z = lerp(this.cur.z, target.z, kz);
    this.cur.dark = lerp(this.cur.dark, target.dark, k);
    this.cur.look = lerp(this.cur.look, target.look, k);
    this.pointer.lerp(this.pointerTarget, this.reduced ? 1 : 1 - Math.exp(-dt * 3));

    // 1 outside the door, 0 a few steps inside.
    this.weather = smooth(clamp01(this.cur.z / 30));
    this.updateTheme(this.cur.dark, time);
    this.updateCamera(time);
    this.updateHud(target.name);
    this.updateNib(dt, time, target.name);
    this.updateBala(dt, time);
    // Nothing is drawn until every program is compiled (the loading screen
    // covers it): a draw before would compile them synchronously, frozen.
    // (With no loading screen, the visitor is already in: draw at once.)
    if (this.warmState === 2 || !this.covered) this.renderer.render(this.scene, this.camera);
  };

  /** Slow GPU? Step the resolution down until the walk feels smooth. */
  private tune(dt: number, time: number) {
    // Long gaps are the browser throttling a hidden or covered tab, not a slow
    // GPU: ignore them, or quality would drop for good after a tab switch.
    if (dt > 0.12 || document.hidden || this.warmState !== 2) return;
    this.frameAvg = lerp(this.frameAvg, dt, 0.05);
    if (time < this.tuneAt) return;
    this.tuneAt = time + 2;
    if (this.frameAvg < 1 / 42) return;
    const pr = this.renderer.getPixelRatio();
    // Cheapest first: a softer reflection, then fewer pixels.
    if (this.reflectScale > 0.3) this.reflectScale = 0.3;
    else if (pr > 1) this.renderer.setPixelRatio(Math.max(1, pr - 0.25));
    else if (this.reflectScale > 0.2) this.reflectScale = 0.2;
    else return;
    this.onResize();
  }

  private updateCamera(time: number) {
    const { z, look } = this.cur;
    const sway = this.reduced ? 0 : Math.sin(z * 0.045) * 0.22;
    const px = this.reduced ? 0 : this.pointer.x;
    const py = this.reduced ? 0 : this.pointer.y;
    const lift = clamp01(z / CAM.hero); // look up at the sky at the entrance
    const cam = this.camera;
    // Portrait screens step back at the entrance so the whole wordmark fits.
    const back = lift * Math.max(0, 1 / cam.aspect - 1) * 33;
    this.camBack = back + lift * 3;
    cam.position.set(sway + px * 0.55 - look * 0.18, 2.5 - py * 0.25 + lift * 1.5, z + back + lift * 3);
    // Short screens tilt up a touch so the wordmark sits below the headline.
    cam.lookAt(look + px * 0.4, 2.7 + lift * (4.2 + this.short * 2.4) - py * 0.3, z - 20);
    this.sky.position.copy(cam.position);
    const du = this.dust.material.uniforms;
    du.uTime.value = time;
    du.uCentre.value.set(cam.position.x, 3.2, cam.position.z - 11);
    if (this.wet) {
      this.wet.mesh.visible = this.weather > 0.01;
      this.wet.uniforms.uTime.value = time;
      this.wet.uniforms.uWet.value = smooth(clamp01(this.weather * 1.4));
    }
    this.lamp.position.set(0, 4, z - 10);

    // Tags right beside the camera fade out instead of filling the screen, and
    // stay hidden while you are still outside the door.
    const inside = 1 - smooth(clamp01((this.weather - 0.35) / 0.35));
    for (const t of this.tags) {
      const ahead = z - t.base.z;
      const near = clamp01((ahead - 3) / 6);
      const on = this.focus.has(t.label);
      t.sprite.material.opacity = inside * near * (this.focus.size && !on ? 0.55 : 1);
      t.sprite.visible = t.sprite.material.opacity > 0.003;
    }
    if (!this.reduced) {
      for (const t of this.tags) t.sprite.position.y = t.base.y + Math.sin(time * 0.7 + t.phase) * 0.14;
      this.embers.rotation.y = Math.sin(time * 0.05) * 0.04;
    }
  }

  private updateNib(dt: number, time: number, place: string) {
    const z = this.cur.z;
    const v = dt > 0 ? (z - this.lastZ) / dt : 0;
    this.lastZ = z;
    this.nibSpeed = lerp(this.nibSpeed, v, 1 - Math.exp(-dt * 8));
    const g = this.nib.group;
    // Walks a few metres ahead of the visitor, on the right of the path.
    // At the entrance Nib waits by the gate instead, beside the lettering.
    const lift = smooth(clamp01(z / CAM.hero));
    // Keeps to the side away from the text: the camera turns towards the empty side.
    const side = this.cur.look > 0.5 ? 1 : -1;
    // The contact text is centred, so Nib steps well aside there.
    const wide = smooth(clamp01((CAM.more - z) / (CAM.more - CAM.contact)));
    let x = lerp(side * (2.3 + wide * 3.2) + this.cur.look * 0.35 + (this.reduced ? 0 : Math.sin(z * 0.08) * 0.25), 5.4, lift);
    const nz = z - lerp(11, 31, lift);
    // Inside, keep to the frame on narrow (portrait) screens: at most 70% of
    // the way from the centre to the edge.
    if (lift < 0.5) {
      const halfW = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect;
      const lim = 0.7 * Math.max(4, this.camera.position.z - nz) * halfW;
      x = Math.max(-lim, Math.min(lim, x));
    }
    // Step round Bala rather than through him, always on the corridor side:
    // the benches and the screen edge are on his outer side.
    const bp = this.bala.group.position;
    const pass = bp.x < 0 ? 1 : -1;
    const clear = (gap: number, v: number) => (pass > 0 ? Math.max(v, bp.x + gap) : Math.min(v, bp.x - gap));
    const gapZ = Math.abs(nz - bp.z);
    const by = this.bala.group.visible ? 1 - clamp01((gapZ - 1.5) / 3) : 0;
    if (by > 0) x = lerp(x, clear(1.15, x), by);
    // Line up with the door so Nib walks through the opening, not the frame.
    const atDoor = 1 - clamp01(Math.abs(nz - 1) / 6);
    const tx = lerp(x, Math.max(-1.6, Math.min(1.6, x)), atDoor);
    let px = this.reduced || atDoor > 0.6 ? tx : lerp(g.position.x, tx, 1 - Math.exp(-dt * 2.5));
    // However fast the scroll (a scrollbar drag skips the easing), never inside him.
    if (by > 0 && gapZ < 1.2) px = clear(0.8, px);
    g.position.set(px, 0, nz);
    // Once Nib is through the door, the page chrome steps back.
    const inside = nz < -1;
    if (inside !== this.inside) {
      this.inside = inside;
      document.documentElement.toggleAttribute('data-inside', inside);
      if (inside) sound.play('thud', { level: 0.8 });
    }
    g.scale.setScalar(lerp(0.78, 1.5, lift));
    this.nib.update(dt, time, this.nibSpeed, this.pointer, this.cur.dark, this.reduced);
    this.nibDist = z - lerp(11, 31, lift) - this.camera.position.z;
    this.nibDist = Math.abs(this.nibDist) || 11;
    const sp = this.tmp.copy(g.position).project(this.camera);
    this.nibPan = Math.max(-1, Math.min(1, sp.x)) * 0.8;

    // The scroll sound: air builds with speed, and each arch brushes past.
    sound.ambient(this.cur.dark, this.nibSpeed);
    const arch = Math.floor((CORRIDOR.from - z) / CORRIDOR.gap);
    if (arch !== this.arch) {
      if (z < CORRIDOR.from + 2 && Math.abs(this.nibSpeed) > 3) sound.play('swish', { level: Math.min(1, Math.abs(this.nibSpeed) / 25) });
      this.arch = arch;
    }

    // Hover tests only for a mouse, and only when the pointer or the walk moved.
    if (this.mouse && (this.rayDirty || Math.abs(this.cur.z - this.rayZ) > 0.01 || ++this.rayTick % 6 === 0)) {
      this.rayDirty = false;
      this.rayZ = this.cur.z;
      this.onBala = this.hitsBala();
      this.onNib = !this.onBala && this.hitsNib();
    } else if (!this.mouse) this.onBala = this.onNib = false;
    const onBala = this.onBala;
    this.balaHovered = onBala && this.mouse;
    const hover = onBala || this.onNib;
    if (hover !== this.nibHover) {
      this.nibHover = hover;
      document.documentElement.toggleAttribute('data-nib-hover', hover);
    }

    // A line for each new hall.
    const hall = place.split(' · ')[0] === 'Selected work' && place !== 'Selected work · More' ? 'Selected work' : place;
    if (hall && hall !== this.spoken) {
      this.spoken = hall;
      if (LINES[hall]) this.say(LINES[hall], 4.2);
      const hi = BALA_HI[hall];
      if (hi) {
        this.balaWaveAt = time + 1.4;
        this.balaHiAt = time + 4.5;
        this.balaHi = hi;
      } else this.balaHiAt = -1; // left before he could answer
    }

    const b = this.bubble;
    if (!b) return;
    if (time > this.bubbleUntil && b.classList.contains('is-on')) b.classList.remove('is-on');
    // Bala's line ends when he leaves the view, rather than jumping to Nib or
    // sticking to the screen edge.
    if (this.speaker === 'bala' && b.classList.contains('is-on')) {
      const h = this.tmp.copy(this.bala.headTop).applyMatrix4(this.bala.group.matrixWorld).project(this.camera);
      if (!this.bala.group.visible || h.z > 1 || Math.abs(h.x) > 0.98 || Math.abs(h.y) > 0.98) b.classList.remove('is-on');
    }
    if (b.classList.contains('is-on')) {
      const head =
        this.speaker === 'bala'
          ? this.tmp.copy(this.bala.headTop).applyMatrix4(this.bala.group.matrixWorld).project(this.camera)
          : this.tmp.set(0, 2.75, 0).applyMatrix4(g.matrixWorld).project(this.camera);
      const sx = (head.x * 0.5 + 0.5) * this.vw;
      const sy = (-head.y * 0.5 + 0.5) * this.vh;
      this.placeBubble(b, sx, sy);
    }
  }

  /** Puts the bubble beside Nib's head where it covers the least page text. */
  private placeBubble(b: HTMLElement, sx: number, sy: number) {
    const W = this.vw;
    const H = this.vh;
    // The rects come from refresh() in page space: only scroll moves them, so
    // the frame never reads the page's layout.
    const top = this.scrollTop();
    this.obstacles.length = 0;
    for (const r of this.obstaclesPage) {
      const t = r.top - top;
      const b = r.bottom - top;
      if (b > 0 && t < H) this.obstacles.push({ left: r.left, right: r.right, top: t, bottom: b });
    }
    // Sticky and fixed text (and a practice tab's new panel): its real place,
    // read a few times a second, only while the bubble is up.
    const now = performance.now();
    if (now - this.liveAt > 250) {
      this.liveAt = now;
      this.liveRects = [];
      for (const box of document.querySelectorAll<HTMLElement>(LIVE_OBSTACLES)) {
        for (const e of box.querySelectorAll<HTMLElement>(OBSTACLES)) {
          const r = e.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H) this.liveRects.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        }
      }
    }
    for (const r of this.liveRects) this.obstacles.push(r);
    const w = this.bubbleW;
    const h = this.bubbleH;
    const spots = [
      { tail: 'left', x: sx - 8, y: sy - h - 6 },
      { tail: 'right', x: sx - w + 8, y: sy - h - 6 },
      { tail: 'left', x: sx + 22, y: sy - h * 0.9 },
      { tail: 'right', x: sx - w - 22, y: sy - h * 0.9 },
      { tail: 'top', x: sx + 18, y: sy + 26 },
    ];
    let best = 0;
    let bestCost = Infinity;
    let bx = 0;
    let by = 0;
    let bestOver = 0;
    spots.forEach((p, i) => {
      const x = Math.min(Math.max(10, p.x), W - w - 10);
      const y = Math.min(Math.max(60, p.y), H - h - 10);
      let over = 0;
      for (const r of this.obstacles) {
        const ox = Math.max(0, Math.min(x + w, r.right + 8) - Math.max(x, r.left - 8));
        const oy = Math.max(0, Math.min(y + h, r.bottom + 6) - Math.max(y, r.top - 6));
        over += ox * oy;
      }
      const cost = (Math.abs(x - p.x) + Math.abs(y - p.y)) * 2 + i * 4 + (i === this.spot ? 0 : 30) + over * 0.08;
      if (cost < bestCost) {
        bestCost = cost;
        best = i;
        bx = x;
        by = y;
        bestOver = over;
      }
    });
    if (best !== this.spot) {
      this.spot = best;
      b.dataset.tail = spots[best].tail;
    }
    // Nowhere free (a phone, with the text filling the screen): the line
    // steps aside rather than cover what the visitor is reading.
    const share = bestOver / (w * h);
    const tucked = b.classList.contains('is-tucked');
    if (tucked ? share < 0.15 : share > 0.25) b.classList.toggle('is-tucked', !tucked);
    b.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
  }

  private updateTheme(d: number, time: number) {
    const L = (pair: THREE.Color[], out: THREE.Color, t = d) => out.copy(pair[0]).lerp(pair[1], t);
    const u = this.sky.material.uniforms;
    u.uDark.value = d;
    u.uTime.value = time;
    L(THEME.horizon, u.uHorizon.value);
    L(THEME.zenith, u.uZenith.value);
    const w = this.weather;
    u.uWeather.value = w;
    L(THEME.horizon, this.fog.color);
    this.fog.color.lerp(STORM.fog, w);
    // Outdoors the haze keeps its distance from the camera, wherever it stands.
    this.fog.near = lerp(lerp(26, 16, d), 40 + this.camBack, w);
    this.fog.far = lerp(lerp(170, 105, d), 135 + this.camBack, w);
    L(THEME.floor, this.mats.floor.color);
    this.mats.floor.color.lerp(STORM.floor, w);
    L(THEME.arch, this.mats.arch.color);
    L(THEME.slat, this.mats.slat.color);
    L(THEME.monolith, this.mats.monolith.color);
    // From outside, the colonnade would crowd the sky behind the headline:
    // it rises into view only as you reach the door.
    const slatFade = 1 - smooth(clamp01((w - 0.35) / 0.35));
    this.mats.slat.opacity = slatFade;
    this.mats.slat.transparent = slatFade < 0.999;
    this.mats.slat.depthWrite = slatFade > 0.5;
    this.slats.visible = slatFade > 0.001;
    const mono = this.mats.monolith;
    mono.opacity = slatFade;
    mono.transparent = slatFade < 0.999;
    mono.depthWrite = slatFade > 0.5;
    this.slabs.visible = slatFade > 0.001;
    const arch = this.mats.arch as THREE.MeshStandardMaterial;
    this.nearArch.color.copy(arch.color);
    this.nearArch.roughness = arch.roughness;
    this.nearArch.metalness = arch.metalness;
    this.nearArch.opacity = slatFade;
    this.nearArch.depthWrite = slatFade > 0.5;
    this.nearStrip.color.copy((this.mats.strip as THREE.MeshBasicMaterial).color);
    this.nearStrip.opacity = slatFade;
    this.nearArches.visible = slatFade > 0.001;
    L(THEME.plinth, this.mats.plinth.color);
    L(THEME.strip, this.mats.strip.color, smooth(d));
    L(THEME.letters, this.mats.letters.color);
    this.mats.letters.color.lerp(STORM.letters, w);
    for (const w of this.words) {
      const m = w.material as THREE.MeshBasicMaterial;
      L(THEME.word, m.color);
      m.opacity = lerp(0.62, 0.4, d);
    }
    this.hemi.intensity = lerp(lerp(1.55, 0.42, d), 1.3, w);
    this.sun.intensity = lerp(lerp(1.7, 0.35, d), 1.45, w);
    this.sun.position.copy(this.sunDay).lerp(this.sunStorm, w);
    this.sun.color.set(0xffffff).lerp(STORM.sun, w);
    // Dust: dark specks by day, warm embers of light by night.
    const du = this.dust.material.uniforms;
    const glow = smooth(d);
    du.uColor.value.copy(STORM.dustDay).lerp(STORM.dustNight, glow);
    du.uOpacity.value = lerp(0.42, 0.8, glow);
    this.lamp.intensity = lerp(0, 5, smooth(d));
    const night = smooth(clamp01((d - 0.6) / 0.4));
    (this.embers.material as THREE.PointsMaterial).opacity = night * 0.9;
    this.portalGlow.material.opacity = night * 0.55;

    // Light text over the heavy sky at the entrance, too.
    const tone = d > 0.5 || w > 0.45 ? 'dark' : 'light';
    if (tone !== this.tone) {
      if (this.tone && tone === 'dark' && this.cur.z < CAM.before) sound.play('chime', { level: 0.45, pitch: 0.5 });
      this.tone = tone;
      document.documentElement.dataset.tone = tone;
    }
  }

  /**
   * The wayfinder: written only when what it shows changes, and only to its own
   * elements. (A custom property set on <html> restyles the whole page, which
   * cost ~15 ms a frame on an integrated GPU laptop.)
   */
  private updateHud(name: string) {
    const h = this.hud;
    if (!h.way?.isConnected) {
      h.way = document.querySelector<HTMLElement>('.wayfinder');
      h.metres = document.querySelector('[data-metres]');
      h.place = document.querySelector('[data-place]');
      h.walked = -1;
      h.m = -1;
    }
    const walked = Math.round(clamp01((CAM.hero - this.cur.z) / (CAM.hero - CAM.contact)) * 1000);
    if (walked !== h.walked) {
      h.walked = walked;
      h.way?.style.setProperty('--walked', String(walked / 1000));
    }
    const m = Math.round(CAM.hero - this.cur.z);
    if (m !== h.m && h.metres) {
      h.m = m;
      h.metres.textContent = String(m).padStart(3, '0');
    }
    if (name !== this.section) {
      this.section = name;
      if (h.place) h.place.textContent = name;
    }
  }
}
