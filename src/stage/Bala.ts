import * as THREE from 'three';
import { isReady, onReady } from './bridge';

// Bala, the host: his own video, cut out of its green screen, given real volume.
// At rest he is the clip's first frame (a still); when he says hi the clip
// plays on the same mesh: his own wave, nothing drawn on. A depth map inflated
// offline from each frame's silhouette (round limbs, a deeper torso and head, a
// soft nose and brow) pushes the mesh out front and back in the vertex shader,
// so the hall's lights shade him, his raised arm has its own volume, and his
// outline changes as he turns. His head turns on the neck to follow the
// visitor, he breathes and blinks. He is drawn twice: once solid, then once
// blended, so his soft outline stays soft; a soft rim of the hall's light runs
// round him where his surface turns away.

const BASE = import.meta.env.BASE_URL;
const PHOTO = `${BASE}host/bala.webp`;
/** R: the still's depth. G: everywhere he reaches over the clip (which cells exist). */
const DEPTH = `${BASE}host/bala-depth.png`;
/** The clip, each frame packed as [colour | alpha | depth] (see VID below). */
const WAVE = `${BASE}host/bala-wave.mp4`;

/** The still and every clip frame are the same 474 × 1184 px crop of the video. */
const CROP_W = 474;
const CROP_H = 1184;
/** His figure in the crop: soles at y 1174, centred at x 284, 1163 px tall. */
const FEET_Y = 1174;
const FIG_CX = 284.1;
const FIG_H = 1163;
/** Height in world units (Nib is about 1.8 inside). */
const HEIGHT = 3.05;
const PX = FIG_H / HEIGHT;
/** Shoulder to shoulder, about. */
const FIG_W = 0.92;
/** Deepest point of the relief over the clip, from the depth bake. */
const MAX_DEPTH = 0.0748 * HEIGHT;
/** The back is a little flatter than the front. */
const BACK = 0.78;
/** Depth at the outline, taken off so front and back shells close up there. */
const EDGE = 0.08;
/** Mesh resolution across the crop; rows follow its aspect. */
const COLS = 84;
const ROWS = Math.round((COLS * CROP_H) / CROP_W);
/** Depth maps (the still's, and each clip frame's) are 128 × 320. */
const DEPTH_W = 128;
const DEPTH_H = 320;
/** The packed clip: 1108 × 1184, alpha from x 490, depth from x 980 (top rows). */
const VID = { w: 1108, h: 1184, alphaX: 490, depthX: 980 };

/** Where the head hinges, as fractions of the height (from the still). */
const NECK_LOW = 0.8;
const NECK_HIGH = 0.845;
const PIVOT_Y = 0.83 * HEIGHT;
const CHEST_Y = 0.7 * HEIGHT;
/**
 * The head's middle, and how far out from it turns with the head: all of it at
 * rest; in the clip a little less, so a hand raised beside it never turns too.
 */
const HEAD_X = (271.2 - FIG_CX) / PX;
const HEAD_R = 0.42;
const HEAD_R_CLIP = 0.26;

/** Rim light: cool by day, the halls' amber at night. */
const RIM_DAY = new THREE.Color('#d6e4ff').multiplyScalar(0.32);
const RIM_NIGHT = new THREE.Color('#ffb066').multiplyScalar(0.52);

const f = (n: number) => n.toFixed(6);

/**
 * The face of the still, in pixels of the crop (474 × 1184, y down), measured
 * from the frame. Eye: centre, half-size (along, across), tilt (radians), and
 * the lid's tone (linear RGB): his own skin, from the cheek just below that eye.
 */
const EYES = [
  'vec2(248., 127.), vec2(10.5, 3.6), -0.03, vec3(0.456, 0.175, 0.089)',
  'vec2(294., 124.), vec2(11.5, 4.), -0.065, vec3(0.617, 0.291, 0.159)',
];
/**
 * Blink and brow raise, on the still only (in the clip his face is his own):
 * the eyelid takes his skin tone from around that eye, shaded darker under the
 * brow, with a soft lash line at its edge; the brows lift by sampling a little
 * lower under a soft mask. Nothing from outside the frame is painted on.
 */
const FACE_GLSL = /* glsl */ `
#ifdef USE_MAP
uniform float uBlink;
uniform float uBrow;
const vec2 BA_SIZE = vec2(${CROP_W}., ${CROP_H}.);
vec2 baPx(vec2 uv) { return vec2(uv.x, 1. - uv.y) * BA_SIZE; }
vec2 baUv(vec2 px) { return vec2(px.x, BA_SIZE.y - px.y) / BA_SIZE; }
mat2 baRot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec2 baBrow(vec2 uv) {
  vec2 p = baPx(uv);
  vec2 d1 = (p - vec2(244.3, 113.7)) / vec2(17., 4.6);
  vec2 d2 = (p - vec2(294.3, 110.1)) / vec2(19., 4.6);
  float m = exp(-dot(d1, d1)) + exp(-dot(d2, d2));
  p.y += uBrow * 1.8 * m;
  return baUv(p);
}
vec3 baLid(vec2 uv, vec3 col, vec2 c, vec2 r, float a, vec3 tone) {
  vec2 q = baRot(-a) * (baPx(uv) - c);
  // A little larger than the eye opening, so no white shows at the corners.
  vec2 n = q / (r * vec2(1.08, 1.15));
  float h = sqrt(max(0., 1. - n.x * n.x));
  float top = -h;
  // Shut, the lid meets the lower lash line just below the middle.
  float edge = mix(top, h * 0.8, uBlink);
  float cover = smoothstep(edge + 0.18, edge - 0.18, n.y)
    // The lid fades in below the crease, so the frame's own crease and lashes
    // above stay, and there is no hard top edge.
    * smoothstep(top - 0.2, top + 0.55, n.y)
    * smoothstep(1.0, 0.8, abs(n.x))
    * smoothstep(0., 0.06, uBlink);
  // Skin, a touch darker up under the brow and toward the corners; the lash
  // line is a thin dark edge where the lid comes down.
  float down = clamp((n.y - top) / max(edge - top, 1e-3), 0., 1.);
  vec3 lid = tone * mix(0.66, 0.92, down) * mix(1., 0.82, n.x * n.x);
  lid = mix(lid, tone * 0.22, uBlink * smoothstep(0.26, 0.04, abs(n.y - edge)));
  return mix(col, lid, cover);
}
#endif
`;

/** Depth from the still or the clip (blended while one hands over to the other). */
const DEPTH_GLSL = /* glsl */ `
uniform sampler2D uDepth;
uniform sampler2D uVid;
uniform float uMix;
uniform vec2 uCell;
uniform vec2 uCellW;
float baRaw(vec2 uv) {
  float still = texture2D(uDepth, uv).r;
  // The clip's depth only while it shows: at rest each vertex skips the fetch.
  if (uMix <= 0.) return still;
  float clip = texture2D(uVid, vec2(${f(VID.depthX / VID.w)} + uv.x * ${f(DEPTH_W / VID.w)}, ${f(1 - DEPTH_H / VID.h)} + uv.y * ${f(DEPTH_H / VID.h)})).r;
  return mix(still, clip, uMix);
}
float baZ(vec2 uv) { return max(0., baRaw(uv) - ${f(EDGE)}) / ${f(1 - EDGE)} * ${f(MAX_DEPTH)}; }
`;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (k: number, dt: number) => 1 - Math.exp(-dt * k);

/** A 1 × 1 black texture, until the real one is in. */
const blank = () => {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};

export class Bala {
  readonly group = new THREE.Group();
  /** Box the pointer is tested against. */
  readonly hitbox: THREE.Mesh;
  /** Just above the head, in the group's space, for the speech bubble. */
  readonly headTop = new THREE.Vector3(0, HEIGHT * 0.99, 0);
  private body = new THREE.Group();
  private shadow: THREE.MeshBasicMaterial;
  private uniforms = {
    uHead: { value: new THREE.Vector2() }, // yaw, pitch (radians)
    uNeck: { value: new THREE.Vector2(NECK_LOW * HEIGHT, NECK_HIGH * HEIGHT) },
    uPivot: { value: new THREE.Vector3(0, PIVOT_Y, 0) },
    uHeadX: { value: new THREE.Vector2(HEAD_X, HEAD_R) }, // centre x, half-width
    uBreath: { value: 0 },
    uChest: { value: new THREE.Vector2(CHEST_Y, 0.16 * HEIGHT) },
    uGlow: { value: 0.42 },
    uRim: { value: new THREE.Color() },
    uBlink: { value: 0 }, // 0 open … 1 shut
    uBrow: { value: 0 }, // 0 rest … 1 raised
    uDepth: { value: blank() as THREE.Texture },
    uVid: { value: blank() as THREE.Texture }, // the clip's texture only while it plays
    uMix: { value: 0 }, // 0 the still … 1 the clip
    // One mesh cell, in uv and in world units: the step for the normals.
    uCell: { value: new THREE.Vector2(1 / COLS, 1 / ROWS) },
    uCellW: { value: new THREE.Vector2(CROP_W / PX / COLS, CROP_H / PX / ROWS) },
  };
  /** Blink: progress through one (-1 between), when the next starts, and a second in a row. */
  private blinkT = -1;
  private nextBlink = 1.5;
  private blinkAgain = false;
  /** The next blink is the second of a pair / the one running is. */
  private chained = false;
  private second = false;
  /** Brow flash (a greeting), and the pointer resting on him. */
  private flashT = -1;
  private hovered = false;
  private brow = 0;
  private heading = 0;
  private yaw = 0;
  private pitch = 0;
  private hopT = -1;
  private hopKind: 'nod' | 'laugh' = 'nod';
  private photoOk = false;
  private depthOk = false;
  /** The wave clip: loaded after he is, played on request. */
  private video?: HTMLVideoElement;
  private vidTex?: THREE.VideoTexture;
  /** Bound to uVid while the clip is idle, so a paused video is never re-uploaded. */
  private readonly idleVid = blank();
  private clipUrl = '';
  /** The clip may play without a click (the muted warm-up was allowed). */
  private autoOk = false;
  /** Warming the decoder: the clip's texture stays bound meanwhile. */
  private warming = false;
  /** play() has resolved for this wave: from now its time must move on. */
  private started = false;
  private lastT = -1;
  private stuckT = 0;
  private readonly withClip: boolean;
  private clipOk = false;
  private playing = false;
  private mix = 0;
  private mixTarget = 0;

  /** Still and shape both in: only then is he drawn and clickable. */
  get ready() {
    return this.photoOk && this.depthOk;
  }

  /** The clip is playing (his own wave). */
  get waving() {
    return this.playing;
  }

  /** @param withClip false under reduced motion: the clip is never fetched. */
  constructor(manager?: THREE.LoadingManager, withClip = true) {
    this.withClip = withClip;
    // The clip once the visitor is in, when the browser has a moment.
    this.offReady = onReady(() => {
      const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
      idle(() => !this.gone && this.loadWave(), { timeout: 1500 });
    });
    const tex = new THREE.TextureLoader(manager).load(PHOTO, () => {
      this.photoOk = true;
      this.loadWave();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16; // three clamps this to what the GPU allows

    // Front and back shells (the back only shows at the rim: him, in shadow),
    // each as a solid pass and a soft-edge pass.
    const solid = [this.material(tex, 1, false), this.material(tex, 0.45, false)];
    // Only the front shell's outline is blended: the dark back shell must never
    // be laid over it (it would ring him in a dark line).
    const edge = [this.material(tex, 1, true), new THREE.MeshBasicMaterial({ visible: false })];

    const place = (geo: THREE.BufferGeometry) => {
      const edgeMesh = new THREE.Mesh(geo, edge);
      // After what lies behind him (floor, its lettering and reflection, the
      // portal glow, his shadow), so his soft outline is laid over them, not
      // under; the dust (5) still drifts in front.
      edgeMesh.renderOrder = 2;
      // (Stage shows him only once photo and depth are both in: `ready`.)
      this.body.add(new THREE.Mesh(geo, solid), edgeMesh);
      this.depthOk = true;
      this.loadWave();
    };
    new THREE.ImageLoader(manager).load(
      DEPTH,
      (img) => {
        const t = new THREE.Texture(img);
        t.colorSpace = THREE.NoColorSpace;
        t.minFilter = t.magFilter = THREE.LinearFilter;
        t.generateMipmaps = false;
        t.needsUpdate = true;
        this.uniforms.uDepth.value = t;
        place(buildGrid(reachOf(img)));
      },
      undefined,
      // No depth: still him, flat (the blank depth is zero), rather than nothing.
      () => place(buildGrid(null)),
    );

    // Soft contact shadow under the shoes, wider than deep.
    this.shadow = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.6 });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(FIG_W * 1.55, FIG_W * 0.75), this.shadow);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.02, 0.02);

    this.hitbox = new THREE.Mesh(new THREE.BoxGeometry(FIG_W * 0.8, HEIGHT, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
    this.hitbox.position.y = HEIGHT / 2;
    this.body.add(this.hitbox);
    this.group.add(this.body, shadow);
  }

  /**
   * Fetches the clip once he is in (outside the loading screen): whole, so it
   * never stalls mid-wave. If it cannot load or play, he simply stays the still.
   */
  private loadWave() {
    // Never during the loading screen: it would compete with what that waits on.
    if (this.gone || this.video || !this.ready || !this.withClip || !isReady()) return;
    const v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.preload = 'auto';
    this.video = v;
    // From the metadata, not the first frame: iOS will not preload a video's
    // frames before play(), so 'loadeddata' may never come by itself there.
    v.addEventListener(
      'loadedmetadata',
      () => {
        const t = new THREE.VideoTexture(v);
        this.vidTex = t;
        // Packed alpha and depth must come through as they are: the colour is
        // decoded from sRGB in the shader.
        t.colorSpace = THREE.NoColorSpace;
        t.minFilter = t.magFilter = THREE.LinearFilter;
        t.generateMipmaps = false;
        this.clipOk = true;
        // Start the decoder once now, while nothing waits on it (a muted frame,
        // unseen: the still is showing), so the wave's first frame comes
        // without a hitch. If the browser will not play it without a click
        // (Low Power Mode, autoplay blocked), the hello stays the still and
        // only a click (which may play it) waves.
        this.warming = true;
        v.play()
          .then(() => {
            if (this.playing) return;
            v.pause();
            v.currentTime = 0;
            this.autoOk = true;
          })
          .catch(() => {})
          .finally(() => (this.warming = false));
      },
      { once: true },
    );
    v.addEventListener('error', () => {
      this.clipOk = false;
      if (this.playing) this.rest();
    });
    fetch(WAVE)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        if (this.gone) return;
        this.clipUrl = URL.createObjectURL(b);
        v.src = this.clipUrl;
        v.load();
      })
      .catch(() => (this.clipOk = false));
  }

  /**
   * One pass of the figure. The solid pass draws where he is (nearly) opaque
   * and writes depth; the edge pass blends his soft outline over the hall. Both
   * keep part of his own light (so a dark hall never muddies him), add the
   * rim, shape him from the depth, and move the head and chest in the shader.
   */
  private material(map: THREE.Texture, glow: number, soft: boolean) {
    const m = new THREE.MeshStandardMaterial({
      map,
      color: glow < 1 ? 0x6a625c : 0xffffff,
      roughness: 0.82,
      metalness: 0,
      // Solid: both sides, so the rim seam shows the far shell's inside, not the
      // hall. Edge: front faces only, the outline as the visitor sees it.
      side: soft ? THREE.FrontSide : THREE.DoubleSide,
      // His inside is ~0.99 opaque; from 0.9 down, the blend takes over, so the
      // whole fade of the outline is smooth rather than a hard step.
      alphaTest: soft ? 0.01 : 0.9,
      transparent: soft,
      depthWrite: !soft,
      // The blended pass lies exactly on the solid one: nudge it forward.
      polygonOffset: soft,
      polygonOffsetFactor: soft ? -1 : 0,
      polygonOffsetUnits: soft ? -1 : 0,
    });
    m.forceSinglePass = true;
    const u = this.uniforms;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uGlowScale: { value: glow } });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
uniform vec2 uHead; uniform vec2 uNeck; uniform vec3 uPivot; uniform vec2 uHeadX; uniform float uBreath; uniform vec2 uChest;
${DEPTH_GLSL}
mat3 headRot(float w) {
  float y = uHead.x * w, p = uHead.y * w;
  float cy = cos(y), sy = sin(y), cp = cos(p), sp = sin(p);
  return mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy) * mat3(1., 0., 0., 0., cp, sp, 0., -sp, cp);
}`,
        )
        // The shell (position.z: 1 front, -BACK back) pushed out by the depth;
        // the normal from the depth's slope.
        .replace(
          '#include <beginnormal_vertex>',
          `float baK = position.z;
float baZc = baZ(uv);
vec2 baG = vec2(
  baZ(uv + vec2(uCell.x, 0.)) - baZ(uv - vec2(uCell.x, 0.)),
  baZ(uv + vec2(0., uCell.y)) - baZ(uv - vec2(0., uCell.y))) / (2. * uCellW);
vec3 objectNormal = normalize(vec3(-abs(baK) * baG, sign(baK)));
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif
float headW = smoothstep(uNeck.x, uNeck.y, position.y) * smoothstep(uHeadX.y + 0.08, uHeadX.y, abs(position.x - uHeadX.x));
mat3 headM = headRot(headW);
objectNormal = headM * objectNormal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = vec3(position.xy, baK * baZc);
#ifdef USE_ALPHAHASH
  vPosition = vec3(position);
#endif
float chestT = (position.y - uChest.x) / uChest.y;
float chestW = exp(-chestT * chestT);
transformed.z *= 1. + uBreath * chestW;
transformed.x *= 1. + uBreath * 0.35 * chestW;
transformed = headM * (transformed - uPivot) + uPivot;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uGlow; uniform float uGlowScale; uniform vec3 uRim; uniform sampler2D uVid; uniform float uMix;',
        )
        .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\n${FACE_GLSL}`)
        .replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, baBrow( vMapUv ) );
  sampledDiffuseColor.rgb = baLid( vMapUv, sampledDiffuseColor.rgb, ${EYES[0]} );
  sampledDiffuseColor.rgb = baLid( vMapUv, sampledDiffuseColor.rgb, ${EYES[1]} );
  if ( uMix > 0. ) {
    // The clip: colour (sRGB) on the left, alpha beside it.
    vec2 cuv = vec2( vMapUv.x * ${f(CROP_W / VID.w)}, vMapUv.y );
    vec4 clip = sRGBTransferEOTF( vec4( texture2D( uVid, cuv ).rgb, 1. ) );
    // Above the codec's few levels of noise at either end.
    clip.a = clamp( ( texture2D( uVid, cuv + vec2( ${f(VID.alphaX / VID.w)}, 0. ) ).r - 0.035 ) / 0.93, 0., 1. );
    sampledDiffuseColor = mix( sampledDiffuseColor, clip, uMix );
  }
  diffuseColor *= sampledDiffuseColor;
#endif`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * uGlow * uGlowScale;
float facing = clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.);
totalEmissiveRadiance += uRim * pow(1. - facing, 3.) * uGlowScale;`,
        );
    };
    m.customProgramCacheKey = () => `bala-${glow}-${soft}`;
    return m;
  }

  /** Nib introduces him: a nod and a lift. */
  nod() {
    if (this.hopT < 0 && !this.playing) {
      this.hopT = 0;
      this.hopKind = 'nod';
    }
  }

  /**
   * His own wave: the clip, from the still and back to it. False when it cannot
   * play (not loaded, already waving, or, without a click, not allowed to).
   * A nod or blink under way finishes on its own: the clip fades in over it.
   * @param byClick from a click, which lets a browser play what it would not by itself
   */
  wave(byClick = false) {
    const v = this.video;
    if (!this.clipOk || !v || this.playing || (!byClick && !this.autoOk)) return false;
    this.playing = true;
    this.started = false;
    this.lastT = -1;
    this.stuckT = 0;
    this.mixTarget = 0;
    this.flashT = -1;
    v.currentTime = 0;
    // Hand over once the clip's first frame is up (it is the still, so the
    // handover is invisible).
    const show = () => {
      if (this.playing) this.mixTarget = 1;
    };
    if (typeof v.requestVideoFrameCallback === 'function') v.requestVideoFrameCallback(show);
    else (v as HTMLVideoElement).addEventListener('playing', show, { once: true });
    v.play()
      .then(() => {
        if (!this.playing) return;
        this.started = true;
        this.autoOk = true;
      })
      .catch(() => this.rest());
    return true;
  }

  /** Back to the still at once (he left the view, or the clip would not play). */
  rest() {
    this.playing = false;
    this.mix = this.mixTarget = 0;
    this.uniforms.uMix.value = 0;
    this.video?.pause();
  }

  private offReady: () => void;
  private gone = false;

  /** Lets go of the clip (decoder, texture, blob) and the textures only he holds. */
  dispose() {
    this.gone = true;
    this.offReady();
    this.rest();
    const v = this.video;
    if (v) {
      v.removeAttribute('src');
      v.load();
    }
    if (this.clipUrl) URL.revokeObjectURL(this.clipUrl);
    this.vidTex?.dispose();
    this.idleVid.dispose();
    this.uniforms.uDepth.value.dispose();
  }

  /** The brows lift for a moment, the way people say hi across a room. */
  greet() {
    if (!this.playing) this.flashT = 0;
  }

  /** The pointer is on him: he looks up, a little curious. */
  hover(on: boolean) {
    this.hovered = on;
  }

  /** Clicked: head back, a laugh's shake, a lift, a happy squint. */
  laugh() {
    if (this.playing) return;
    this.hopT = 0;
    this.hopKind = 'laugh';
    this.flashT = 0;
    // A happy double blink, never more than two in a row: a blink already
    // running finishes and gets one more (unless it is itself the second),
    // and in the gap of a double the second is on its way already.
    if (this.blinkT >= 0) this.blinkAgain = !this.second;
    else if (!this.chained) {
      this.blinkT = 0;
      this.second = false;
      this.blinkAgain = true;
    }
  }

  /** Blinks every few seconds, now and then twice; brows ease to their target. */
  private face(dt: number, time: number) {
    if (this.blinkT < 0 && time >= this.nextBlink && !this.playing) {
      this.blinkT = 0;
      // A second blink never chains a third.
      this.second = this.chained;
      this.blinkAgain = !this.second && Math.random() < 0.2;
      this.chained = false;
    }
    let shut = 0;
    if (this.blinkT >= 0) {
      this.blinkT += dt / 0.17;
      const t = this.blinkT;
      // Shuts fast, holds a beat, opens a little slower.
      shut = t < 0.4 ? t / 0.4 : t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5);
      shut = shut * shut * (3 - 2 * shut);
      if (t >= 1) {
        this.blinkT = -1;
        // A short gap before a second blink, else a few seconds.
        this.nextBlink = this.blinkAgain ? time + 0.12 : time + 2.6 + Math.random() * 3.8;
        this.chained = this.blinkAgain;
        this.blinkAgain = false;
      }
    }
    this.uniforms.uBlink.value = shut;

    let flash = 0;
    if (this.flashT >= 0) {
      this.flashT += dt / 0.9;
      flash = Math.sin(Math.PI * Math.min(1, this.flashT));
      if (this.flashT >= 1) this.flashT = -1;
    }
    const target = this.playing ? 0 : Math.max(flash, this.hovered ? 0.55 : 0);
    this.brow += (target - this.brow) * ease(12, dt);
    this.uniforms.uBrow.value = this.brow;
  }

  /** The clip's handover: in fast once its first frame is up, out just before its end. */
  private clip(dt: number) {
    const v = this.video;
    if (this.playing && v) {
      // Paused or frozen by the browser (an app switch on iOS, a decode error):
      // treated as the end, so he never stays stuck on a mid-wave frame.
      if (this.started) {
        this.stuckT = v.paused || v.currentTime === this.lastT ? this.stuckT + dt : 0;
        this.lastT = v.currentTime;
      }
      const stuck = this.started && !v.ended && (v.paused || this.stuckT > 1);
      const end = stuck || v.ended || (v.duration > 0 && v.currentTime >= v.duration - 0.22);
      if (end) this.mixTarget = 0;
      if (end && this.mix < 0.002) this.rest();
    }
    // A bound video texture is re-uploaded each frame in browsers without
    // requestVideoFrameCallback: bind it only while it is needed.
    const live = this.vidTex && (this.playing || this.warming || this.mix > 0);
    this.uniforms.uVid.value = live ? this.vidTex! : this.idleVid;
    this.mix += (this.mixTarget - this.mix) * ease(this.mixTarget > this.mix ? 30 : 16, dt);
    this.uniforms.uMix.value = this.mix;
  }

  /**
   * @param eye camera position (world)
   * @param dark 0 daylight … 1 night
   * @param pointer -1…1 screen pointer, for where he glances
   */
  update(dt: number, time: number, eye: THREE.Vector3, dark: number, pointer: THREE.Vector2, reduced: boolean) {
    this.clip(dt);
    const p = this.group.position;
    const dx = eye.x - p.x;
    const dz = eye.z - p.z;
    const toEye = Math.atan2(dx, dz);
    // The body turns only part way and lags; the head makes up the rest.
    const bodyTarget = clamp(toEye, -0.65, 0.65);
    this.heading += (bodyTarget - this.heading) * ease(reduced ? 1.2 : 2.2, dt);
    const idle = reduced ? 0 : Math.sin(time * 0.37) * 0.06 + Math.sin(time * 0.91) * 0.025;
    const glance = reduced ? 0 : 1;
    // In the clip his head moves of its own accord: ours follows only a little.
    const own = 1 - this.mix * 0.75;
    let yawT = (clamp(toEye - this.heading, -0.6, 0.6) + pointer.x * 0.12 * glance + idle) * own;
    const headY = p.y + PIVOT_Y + 0.15;
    let pitchT = (clamp(Math.atan2(headY - eye.y, Math.hypot(dx, dz)), -0.2, 0.25) + pointer.y * 0.05 * glance) * own;

    // Nod or laugh, and the lift that goes with both.
    let lift = 0;
    if (reduced) this.hopT = -1;
    if (this.hopT >= 0) {
      this.hopT += dt / (this.hopKind === 'laugh' ? 0.9 : 0.7);
      const t = Math.min(1, this.hopT);
      const bell = Math.sin(Math.PI * t);
      if (this.hopKind === 'nod') {
        pitchT += Math.sin(Math.PI * 2 * t) * 0.22;
        lift = bell * 0.06;
      } else {
        pitchT -= bell * 0.24;
        yawT += Math.sin(t * 34) * 0.05 * bell;
        lift = Math.abs(Math.sin(t * Math.PI * 3)) * 0.07 * bell;
      }
      if (this.hopT >= 1) this.hopT = -1;
    }
    const k = ease(this.hopT >= 0 ? 14 : reduced ? 2.5 : 5, dt);
    this.yaw += (yawT - this.yaw) * k;
    this.pitch += (pitchT - this.pitch) * k;

    this.face(dt, time);
    this.body.rotation.y = this.heading;
    this.body.position.y = lift;
    this.uniforms.uHead.value.set(this.yaw, this.pitch);
    this.uniforms.uHeadX.value.y = HEAD_R + (HEAD_R_CLIP - HEAD_R) * this.mix;
    this.uniforms.uBreath.value = reduced ? 0 : Math.sin(time * 1.7) * 0.035 * (1 - this.mix);
    // A little more of his own light in the dark halls.
    this.uniforms.uGlow.value = 0.38 + dark * 0.14;
    this.uniforms.uRim.value.copy(RIM_DAY).lerp(RIM_NIGHT, dark);
    this.shadow.opacity = 0.6 * (1 - lift * 3);
  }
}

/** Where he reaches over the whole clip (the depth image's green), as a test on uv. */
function reachOf(img: HTMLImageElement | ImageBitmap) {
  const w = img.width;
  const h = img.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, w, h).data;
  return (u: number, v: number) => {
    const x = clamp(Math.round(u * (w - 1)), 0, w - 1);
    const y = clamp(Math.round((1 - v) * (h - 1)), 0, h - 1);
    return px[(y * w + x) * 4 + 1] > 127;
  };
}

/**
 * A grid over the crop, front and back shells (position.z is the shell: 1 or
 * -BACK; the shader pushes it out by the depth). Only cells he reaches in the
 * clip are kept.
 */
function buildGrid(reach: ((u: number, v: number) => boolean) | null) {
  const cols = COLS;
  const rows = ROWS;
  const stride = cols + 1;
  const n = stride * (rows + 1);
  const pos = new Float32Array(n * 2 * 3);
  const nor = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const k = j * stride + i;
      const u = i / cols;
      const v = j / rows;
      const x = (u * CROP_W - FIG_CX) / PX;
      const y = (v * CROP_H - (CROP_H - FEET_Y)) / PX;
      pos.set([x, y, 1], k * 3);
      pos.set([x, y, -BACK], (n + k) * 3);
      nor.set([0, 0, 1], k * 3);
      nor.set([0, 0, -1], (n + k) * 3);
      uv.set([u, v], k * 2);
      uv.set([u, v], (n + k) * 2);
    }
  const front: number[] = [];
  const back: number[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      if (reach) {
        const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows;
        if (!reach(u0, v0) && !reach(u1, v0) && !reach(u0, v1) && !reach(u1, v1) && !reach((u0 + u1) / 2, (v0 + v1) / 2)) continue;
      }
      const a = j * stride + i;
      const b = a + 1;
      const cc = a + stride;
      const dd = cc + 1;
      front.push(a, b, dd, a, dd, cc);
      back.push(n + a, n + dd, n + b, n + a, n + cc, n + dd);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex([...front, ...back]);
  geo.addGroup(0, front.length, 0);
  geo.addGroup(front.length, back.length, 1);
  // The shells move in the shader (up to MAX_DEPTH out, the head turning): a
  // generous sphere so he is never culled at the edge of the view.
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, HEIGHT / 2, 0), HEIGHT * 0.75);
  return geo;
}

/** A radial blur for the contact shadow. */
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,0.85)');
  r.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
