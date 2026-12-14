import * as THREE from 'three';

// Nib: a small walking pencil who leads visitors through the pavilion.
// Built from primitives so it needs no model files.

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });

function limb(radius: number, length: number, mat: THREE.Material) {
  const pivot = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), mat);
  m.position.y = -length / 2 - radius * 0.5;
  pivot.add(m);
  return pivot;
}

export class Nib {
  readonly group = new THREE.Group();
  /** Meshes to test pointer hits against. */
  readonly hitbox: THREE.Mesh;
  private body = new THREE.Group();
  private armL: THREE.Group;
  private armR: THREE.Group;
  private legL: THREE.Group;
  private legR: THREE.Group;
  private eyes: THREE.Mesh[] = [];
  private pupils: THREE.Mesh[] = [];
  private shell: THREE.MeshStandardMaterial;
  private phase = 0;
  private walk = 0;
  private heading = 0;
  private hopT = -1;
  private waveT = -1;
  private nextBlink = 2;
  private blinkT = -1;
  private idleFor = 0;
  /** Called each time a foot lands, with which foot (0 or 1). */
  onStep: ((foot: number, strength: number) => void) | null = null;
  private waveRest = 0;

  constructor() {
    this.shell = std('#587bff', { emissive: new THREE.Color('#243a9e'), emissiveIntensity: 0 });
    const dark = std('#1b2030');
    const pink = std('#ff8fb1');
    const metal = std('#cfd3db', { metalness: 0.65, roughness: 0.28 });
    const wood = std('#f3cf9b', { roughness: 0.8 });
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const ink = new THREE.MeshBasicMaterial({ color: '#0b0d14' });

    const R = 0.36;
    // Legs and feet.
    this.legL = limb(0.075, 0.26, dark);
    this.legR = limb(0.075, 0.26, dark);
    this.legL.position.set(-0.14, 0.48, 0);
    this.legR.position.set(0.14, 0.48, 0);

    // Eraser, ferrule, hexagonal body, sharpened tip.
    const eraser = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.9, 0.22, 28), pink);
    eraser.position.y = 0.6;
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.03, R * 1.03, 0.18, 28), metal);
    ferrule.position.y = 0.8;
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.0, 6), this.shell);
    hex.rotation.y = Math.PI / 6;
    hex.position.y = 1.39;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(R, 0.44, 6), wood);
    cone.rotation.y = Math.PI / 6;
    cone.position.y = 2.11;
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.15, 12), ink);
    lead.position.y = 2.28;
    this.hitbox = hex;

    // Face on the front flat of the hexagon.
    const faceZ = R * Math.cos(Math.PI / 6) + 0.005;
    for (const x of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), white);
      eye.scale.set(1, 1.15, 0.45);
      eye.position.set(x, 1.55, faceZ);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), ink);
      pupil.scale.z = 0.5;
      pupil.position.set(x, 1.55, faceZ + 0.03);
      this.eyes.push(eye);
      this.pupils.push(pupil);
    }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 20, Math.PI), ink);
    smile.rotation.z = Math.PI;
    smile.position.set(0, 1.4, faceZ);
    const cheekMat = new THREE.MeshBasicMaterial({ color: '#ff9fbf', transparent: true, opacity: 0.85 });
    const cheeks = [-0.135, 0.135].map((x) => {
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.028, 16), cheekMat);
      c.position.set(x, 1.43, faceZ);
      return c;
    });

    // Arms hang from the shoulders.
    this.armL = limb(0.05, 0.26, dark);
    this.armR = limb(0.05, 0.26, dark);
    this.armL.position.set(-R - 0.02, 1.62, 0);
    this.armR.position.set(R + 0.02, 1.62, 0);

    this.body.add(eraser, ferrule, hex, cone, lead, smile, ...cheeks, ...this.eyes, ...this.pupils, this.armL, this.armR);
    this.group.add(this.body, this.legL, this.legR);

    // Soft contact shadow.
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 24),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.18, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.01;
    this.group.add(shadow);
  }

  /** A happy jump with a full spin. */
  hop() {
    if (this.hopT < 0) this.hopT = 0;
  }

  wave() {
    if (this.waveT < 0) this.waveT = 0;
  }

  /**
   * @param speed camera speed along z (negative = walking into the pavilion)
   * @param pointer -1..1 screen position, for the eyes
   */
  update(dt: number, time: number, speed: number, pointer: THREE.Vector2, dark: number, reduced: boolean) {
    const moving = Math.min(1, Math.abs(speed) / 6);
    this.walk += (moving - this.walk) * Math.min(1, dt * 6);
    const before = Math.floor(this.phase / Math.PI);
    this.phase += dt * (3 + 9 * this.walk);
    const after = Math.floor(this.phase / Math.PI);
    if (after !== before && this.walk > 0.3) this.onStep?.(after & 1, this.walk);
    this.idleFor = this.walk < 0.08 ? this.idleFor + dt : 0;

    // Walk away from the camera while it moves forward; turn round to face it when it stops.
    const target = speed < -0.6 ? Math.PI : 0;
    let diff = target - this.heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.heading += diff * Math.min(1, dt * (reduced ? 20 : 5));

    const swing = Math.sin(this.phase) * 0.7 * this.walk;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.armL.rotation.x = -swing * 0.8;
    this.armR.rotation.x = swing * 0.8;
    this.armL.rotation.z = -0.12;
    this.armR.rotation.z = 0.12;

    const breath = reduced ? 0 : Math.sin(time * 2.2) * 0.015;
    let lift = Math.abs(Math.sin(this.phase)) * 0.07 * this.walk + breath;
    let spin = 0;

    if (this.hopT >= 0) {
      this.hopT += dt / 0.75;
      const t = Math.min(1, this.hopT);
      lift += Math.sin(Math.PI * t) * 0.75;
      spin = (1 - Math.pow(1 - t, 3)) * Math.PI * 2;
      this.armL.rotation.z = -2.4 * Math.sin(Math.PI * t);
      this.armR.rotation.z = 2.4 * Math.sin(Math.PI * t);
      this.body.scale.set(1 + Math.sin(Math.PI * t * 2) * 0.05, 1 - Math.sin(Math.PI * t * 2) * 0.05, 1);
      if (this.hopT >= 1) {
        this.hopT = -1;
        this.body.scale.set(1, 1, 1);
      }
    }

    // Waves after standing still for a moment, then again every few seconds.
    this.waveRest -= dt;
    if (this.idleFor > 2.2 && this.waveT < 0 && this.waveRest <= 0 && !reduced) this.waveT = 0;
    if (this.waveT >= 0) {
      this.waveT += dt / 1.6;
      if (this.walk > 0.3 || this.waveT >= 1) {
        this.waveT = -1;
        this.waveRest = 6;
      } else {
        const up = Math.sin(Math.PI * Math.min(1, this.waveT * 1.3));
        this.armR.rotation.z = 0.12 + up * 2.5;
        this.armR.rotation.x = Math.sin(time * 14) * 0.35 * up;
      }
    }

    this.body.position.y = lift;
    this.legL.position.y = this.legR.position.y = 0.48 + Math.max(0, lift - breath) * 0.6;
    this.body.rotation.z = Math.sin(this.phase) * 0.05 * this.walk;
    this.group.rotation.y = this.heading + spin;

    // Eyes follow the pointer; blink every few seconds.
    const facing = Math.cos(this.heading) > 0.5;
    for (const p of this.pupils) {
      const base = p === this.pupils[0] ? -0.1 : 0.1;
      p.position.x = base + (facing ? pointer.x * 0.028 : 0);
      p.position.y = 1.55 - (facing ? pointer.y * 0.03 : 0);
    }
    if (!reduced) {
      this.nextBlink -= dt;
      if (this.nextBlink <= 0 && this.blinkT < 0) this.blinkT = 0;
      if (this.blinkT >= 0) {
        this.blinkT += dt / 0.16;
        const s = this.blinkT < 1 ? Math.abs(Math.cos(this.blinkT * Math.PI)) : 1;
        for (const e of this.eyes) e.scale.y = 1.15 * Math.max(0.08, s);
        for (const p of this.pupils) p.scale.y = Math.max(0.08, s);
        if (this.blinkT >= 1) {
          this.blinkT = -1;
          this.nextBlink = 2.5 + Math.random() * 3;
        }
      }
    }

    // A faint glow keeps Nib visible in the night halls.
    this.shell.emissiveIntensity = dark * 0.9;
  }
}
