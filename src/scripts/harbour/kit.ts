/** Small building blocks for the harbour: shapes, paint, and the oven that merges them. */

import * as THREE from 'three';

export const stage = new THREE.Scene();

/** A small seeded random, so the harbour is the same on every visit. */
let seed = 7;
export function random(from = 0, to = 1): number {
  seed = (seed * 16807) % 2147483647;
  return from + (seed / 2147483647) * (to - from);
}
export const pick = <T>(items: readonly T[]): T => items[Math.floor(random(0, items.length))];

/* ── Paint ── */

type Paint = string | THREE.Material;
const paints = new Map<string, THREE.MeshStandardMaterial>();

/** One shared material per colour. */
export function paint(color: string, options: THREE.MeshStandardMaterialParameters = {}) {
  const key = color + JSON.stringify(options);
  let material = paints.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true, ...options });
    paints.set(key, material);
  }
  return material;
}

/** Window glass that lights up after dark, in a few brightnesses shared by every window. */
export const lit: { material: THREE.MeshStandardMaterial; brightness: number }[] = [];
const panes = new Map<string, THREE.MeshStandardMaterial>();

export function glass(color = '#3d5870', brightness = pick([0.6, 0.85, 1.15])) {
  const key = color + brightness;
  let material = panes.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: '#ffbe55', emissiveIntensity: 0 });
    panes.set(key, material);
    lit.push({ material, brightness });
  }
  return material;
}

/* ── Shapes. `y` is the bottom of a box or cylinder, so things stand on what they are given. ── */

export function mesh(geometry: THREE.BufferGeometry, m: Paint, x = 0, y = 0, z = 0, parent: THREE.Object3D = stage) {
  const object = new THREE.Mesh(geometry, typeof m === 'string' ? paint(m) : m);
  object.position.set(x, y, z);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}

export function box(w: number, h: number, d: number, m: Paint, x: number, y: number, z: number, parent?: THREE.Object3D) {
  return mesh(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, parent);
}

export function cylinder(
  top: number,
  bottom: number,
  h: number,
  m: Paint,
  x: number,
  y: number,
  z: number,
  parent?: THREE.Object3D,
  sides = 20,
) {
  return mesh(new THREE.CylinderGeometry(top, bottom, h, sides), m, x, y + h / 2, z, parent);
}

/** A pitched roof, `w` along the ridge. */
export function roof(w: number, d: number, h: number) {
  const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  const geometry = new THREE.ExtrudeGeometry(gable, { depth: w, bevelEnabled: false });
  geometry.translate(0, 0, -w / 2);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

/** A boat's hull, pointing along +x. */
export function hull(length: number, width: number, height: number) {
  const STEPS = 10;
  const points: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const x = (t - 0.5) * length;
    const bow = Math.max(0, (t - 0.45) / 0.55);
    const stern = Math.max(0, (0.12 - t) / 0.12);
    const side = (width / 2) * (1 - bow ** 2.4) * (1 - stern * 0.18);
    const top = height * (1 + bow * bow * 0.55 + stern * 0.12);
    const keel = x - bow * 0.35;
    points.push(x, top, side, keel, 0, side * 0.62, keel, 0, -side * 0.62, x, top, -side);
  }
  for (let i = 0; i < STEPS; i++) {
    for (let j = 0; j < 3; j++) {
      const a = i * 4 + j;
      const b = a + 4;
      faces.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  faces.push(0, 3, 1, 1, 3, 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(faces);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Painted lettering on a see-through board. Redrawn once the sign font has loaded. */
export function lettering(text: string, w: number, h: number, size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round((512 * h) / w);
  const pen = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const draw = () => {
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#fff6dd';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    let px = canvas.height * size;
    pen.font = `900 ${px}px Overlock, sans-serif`;
    const over = pen.measureText(text).width / 470;
    if (over > 1) px /= over;
    pen.font = `900 ${px}px Overlock, sans-serif`;
    pen.fillText(text, 256, canvas.height * 0.54);
    texture.needsUpdate = true;
  };
  draw();
  document.fonts.load('900 40px Overlock').then(draw).catch(() => {});

  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.9 }),
  );
}

/* ── The oven ── */

/** Keep an object, and everything inside it, out of the oven. */
export function keepApart<T extends THREE.Object3D>(object: T): T {
  object.userData.apart = true;
  return object;
}

/**
 * Merge everything under `root` that never moves into a few large meshes,
 * with the colour stored at each corner. A thousand little boxes would mean
 * a thousand separate instructions to the graphics chip on every frame.
 */
export function bake(root: THREE.Object3D) {
  type Batch = { material: THREE.MeshStandardMaterial; glows: boolean; castShadow: boolean; parts: THREE.Mesh[] };
  const batches = new Map<string, Batch>();

  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();

  (function collect(object: THREE.Object3D) {
    if (object.userData.apart || (object !== root && object.userData.baked)) return;
    if (object instanceof THREE.Mesh) {
      const material = object.material as THREE.Material;
      if (material instanceof THREE.MeshStandardMaterial && !material.map) {
        // Things that glow keep their own material, so their light can still be turned up and down.
        const glows = material.emissive.getHex() !== 0;
        const key = glows
          ? material.uuid
          : [material.flatShading, material.side, material.vertexColors, object.castShadow].join();
        let batch = batches.get(key);
        if (!batch) batches.set(key, (batch = { material, glows, castShadow: object.castShadow, parts: [] }));
        batch.parts.push(object);
      }
    }
    object.children.forEach(collect);
  })(root);

  for (const { material, glows, castShadow, parts } of batches.values()) {
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    for (const part of parts) {
      const source = part.geometry as THREE.BufferGeometry;
      const geometry = source.index ? source.toNonIndexed() : source.clone();
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, part.matrixWorld));
      const { position, normal, color } = geometry.attributes;
      const own = part.material as THREE.MeshStandardMaterial;
      const plain = own.color.toArray();
      for (let i = 0; i < position.array.length; i++) {
        positions.push(position.array[i]);
        normals.push(normal.array[i]);
        colors.push(own.vertexColors ? color.array[i] : plain[i % 3]);
      }
      part.removeFromParent();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const { flatShading, side } = material;
    const object = new THREE.Mesh(
      merged,
      glows
        ? material
        : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading, side }),
    );
    object.castShadow = castShadow;
    object.receiveShadow = true;
    root.add(object);
  }
  root.userData.baked = true;
}
