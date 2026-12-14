import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

// ───────────────────────────────── dust

const DUST_VERT = /* glsl */ `
attribute vec3 aSeed;
uniform float uTime;
uniform float uSize;
uniform float uPixel;
uniform vec3 uCentre;
uniform vec3 uBox;
varying float vAlpha;
void main() {
  // Each speck drifts slowly on its own...
  vec3 drift = vec3(
    sin(uTime * 0.12 + aSeed.x * 6.2831) * 0.35,
    uTime * 0.03 * (0.25 + aSeed.y),
    cos(uTime * 0.08 + aSeed.z * 6.2831) * 0.35
  );
  // ...inside a box that travels with the camera, so walking streams them past.
  vec3 local = mod(position * uBox + drift - uCentre, uBox) - uBox * 0.5;
  vec3 world = uCentre + local;
  world.y = max(world.y, 0.06);
  vec4 mv = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = -mv.z;
  gl_PointSize = min(uSize * (0.45 + aSeed.z) * uPixel * (6.0 / max(dist, 0.6)), 5.0 * uPixel);
  vAlpha = smoothstep(1.2, 3.5, dist) * (1.0 - smoothstep(uBox.z * 0.35, uBox.z * 0.55, dist)) * (0.3 + aSeed.x * 0.7);
}`;

const DUST_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.08, d) * vAlpha * uOpacity;
  gl_FragColor = vec4(uColor * a, a);
  #include <colorspace_fragment>
}`;

export function makeDust(count: number) {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) {
    pos[i] = Math.random();
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 3.4 },
      uPixel: { value: 1 },
      uCentre: { value: new THREE.Vector3() },
      uBox: { value: new THREE.Vector3(16, 8, 28) },
      uColor: { value: new THREE.Color('#2a2f38') },
      uOpacity: { value: 0.4 },
    },
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return points;
}

// ───────────────────────────────── wet ground at the entrance

const WET = {
  name: 'WetGround',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uWet: { value: 1 },
  },
  vertexShader: /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vWorld;
void main() {
  vUv = textureMatrix * vec4(position, 1.0);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`,
  fragmentShader: /* glsl */ `
uniform vec3 color;
uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uWet;
varying vec4 vUv;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  // Rain lies outside the door and dries off on the threshold.
  float wet = smoothstep(-4.0, 6.0, vWorld.z) * uWet;
  // A sheet of water with a few drier patches, rather than scattered puddles.
  vec2 q = vWorld.xz * 0.09;
  float pool = smoothstep(0.3, 0.55, vnoise(q) * 0.65 + vnoise(q * 2.7 + 3.1) * 0.35);
  // A faint shiver on the surface.
  vec2 r = vec2(vnoise(vWorld.xz * 1.4 + uTime * 0.5), vnoise(vWorld.xz * 1.4 - uTime * 0.4 + 7.0)) - 0.5;
  vec4 uv = vUv;
  uv.xy += r * mix(0.008, 0.003, pool) * uv.w;
  vec3 mirror = texture2DProj(tDiffuse, uv).rgb * 0.82;
  vec3 view = normalize(cameraPosition - vWorld);
  float fresnel = pow(1.0 - clamp(view.y, 0.0, 1.0), 2.4);
  float far = 1.0 - smoothstep(55.0, 120.0, length(cameraPosition - vWorld));
  float a = wet * far * mix(mix(0.3, 0.55, fresnel), mix(0.62, 0.9, fresnel), pool);
  gl_FragColor = vec4(mix(color, mirror, mix(0.6, 0.88, pool)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};

/** A mirror-wet floor in front of the entrance. `scale` is the reflection's resolution. */
export function makeWetGround(scale: number) {
  const size = () => [Math.round(window.innerWidth * Math.min(window.devicePixelRatio, 1.5) * scale), Math.round(window.innerHeight * Math.min(window.devicePixelRatio, 1.5) * scale)];
  const [w, h] = size();
  const ground = new Reflector(new THREE.PlaneGeometry(170, 96), {
    shader: WET,
    color: 0x56606b,
    textureWidth: w,
    textureHeight: h,
    clipBias: 0.003,
    // The reflection is rippled and blended: antialiasing it is never seen,
    // and a 4x multisampled half-float target costs an integrated GPU dearly.
    multisample: 0,
  });
  const material = ground.material as THREE.ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.015, 41);
  ground.renderOrder = 1;
  return {
    mesh: ground,
    uniforms: material.uniforms as { uTime: { value: number }; uWet: { value: number } },
    resize(next: number) {
      scale = next;
      const [nw, nh] = size();
      ground.getRenderTarget().setSize(nw, nh);
    },
  };
}
