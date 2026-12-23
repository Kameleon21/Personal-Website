/** Everything you can see in the harbour, from the hills behind the town to the boats. */

import * as THREE from 'three';
import { MOORINGS } from '../../lib/moorings';
import { bake, box, cylinder, glass, hull, keepApart, lettering, mesh, paint, pick, random, roof, stage } from './kit';

const TAU = Math.PI * 2;
/** Height of the quay above the water. */
const QUAY = 1.1;
const LIGHTHOUSE = { x: 16.6, y: 3.45, z: -5 };

const DARK = '#23303a';
const RED = '#c8372d';
const WHITE = '#f7f3e8';
const CREAM = '#fff6dd';
const YELLOW = '#f0b72f';
const SLATE = '#4d5661';
const STONE = '#a39a8b';
const KERB = '#c4bba9';

/* ── Sea ── */

function buildSea() {
  const geometry = new THREE.PlaneGeometry(300, 150, 110, 64);
  geometry.rotateX(-Math.PI / 2);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    points.setXYZ(i, points.getX(i) + random(-1, 1), 0, points.getZ(i) + random(-0.9, 0.9));
  }

  const material = new THREE.MeshStandardMaterial({ color: '#2f7f97', roughness: 0.42, metalness: 0.05, flatShading: true });
  const tide = { value: 0 };
  // The graphics chip moves the water, so the processor doesn't have to.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tide = tide;
    shader.vertexShader = `uniform float tide;\n${shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       transformed.y += sin(position.x * .55 + tide * .9) * .1
                      + sin(position.z * .8 - tide * .7 + position.x * .2) * .1;`,
    )}`;
  };

  const water = keepApart(new THREE.Mesh(geometry, material));
  water.position.set(0, 0, -10);
  water.receiveShadow = true;
  stage.add(water);
  return { material, tide };
}

/* ── Land ── */

type Height = (x: number, z: number) => number;
type Bounds = [left: number, right: number, back: number, front: number];

const mound = (x: number, z: number, cx: number, cz: number, rx: number, rz: number, h: number) =>
  h * Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));

const hills: Height = (x, z) =>
  -1.2 +
  mound(x, z, -13, -15, 10, 7, 7.2) +
  mound(x, z, 2, -17, 9, 6.5, 5.6) +
  mound(x, z, -4, -7, 15, 4.5, 2.6) +
  mound(x, z, -27, -14, 8, 6, 3.6);

const headland: Height = (x, z) => {
  const r = Math.hypot((x - 16.5) / 6.2, (z + 5) / 6.2) + Math.sin(x * 1.3) * 0.06 + Math.sin(z * 1.7 + 1) * 0.07;
  if (r < 0.72) return 3.1 + mound(x, z, 16.5, -5, 4, 4, 0.5);
  return THREE.MathUtils.lerp(3.1, -1.4, Math.min(1, (r - 0.72) / 0.3));
};

/** Joins the town to the headland. */
const spit: Height = (x, z) => -1 + mound(x, z, 9.5, -8.6, 6, 2.6, 3.1);

/** Ground with a patchwork of fields: each patch is the land nearest to one random point. */
function land([x0, x1, z0, z1]: Bounds, height: Height, fieldCount: number, step = 0.8) {
  const w = x1 - x0;
  const d = z1 - z0;
  const grid = new THREE.PlaneGeometry(w, d, Math.round(w / step), Math.round(d / step));
  grid.rotateX(-Math.PI / 2);
  grid.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const corners = grid.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    const x = corners.getX(i) + random(-0.18, 0.18);
    const z = corners.getZ(i) + random(-0.18, 0.18);
    corners.setXYZ(i, x, height(x, z), z);
  }
  const geometry = grid.toNonIndexed();
  geometry.computeVertexNormals();

  const greens = ['#6f9b45', '#84ad4c', '#5b8a43', '#9bb653', '#79a551', '#c3b861', '#4f7d43'];
  const fields = Array.from({ length: fieldCount }, () => ({ x: random(x0, x1), z: random(z0, z1), green: pick(greens) }));
  const points = geometry.attributes.position;
  const colors = new Float32Array(points.count * 3);
  const color = new THREE.Color();
  const middle = (get: (i: number) => number, i: number) => (get(i) + get(i + 1) + get(i + 2)) / 3;
  for (let i = 0; i < points.count; i += 3) {
    const x = middle((n) => points.getX(n), i);
    const y = middle((n) => points.getY(n), i);
    const z = middle((n) => points.getZ(n), i);
    let nearest = Infinity;
    let second = Infinity;
    let green = greens[0];
    for (const field of fields) {
      const distance = Math.hypot(field.x - x, (field.z - z) * 1.3);
      if (distance < nearest) {
        second = nearest;
        nearest = distance;
        green = field.green;
      } else if (distance < second) second = distance;
    }
    const hedge = second - nearest < 0.42;
    color.set(hedge ? '#38603a' : green);
    const cliff = Math.abs(geometry.attributes.normal.getY(i)) < 0.62;
    if (y < 0.55 || cliff) color.set(y < 0.3 ? '#6d6257' : '#8d8071');
    for (let j = 0; j < 3; j++) color.toArray(colors, (i + j) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
}

function tree(x: number, z: number, size: number) {
  const group = new THREE.Group();
  group.position.set(x, hills(x, z), z);
  group.scale.setScalar(size);
  stage.add(group);
  cylinder(0.08, 0.12, 0.7, '#5d4636', 0, 0, 0, group, 6);
  const leaves = mesh(new THREE.IcosahedronGeometry(0.62, 1), pick(['#3f6e3c', '#4b7a3e', '#35603a']), 0, 1.1, 0, group);
  leaves.scale.set(1, random(1, 1.3), 1);
}

function buildLand() {
  land([-42, 14, -30, -3.4], hills, 46);
  land([7.5, 26, -14, 4], headland, 9, 0.62);
  land([4, 16, -13, -4], spit, 5);
  const farCoast = [
    [-62, -78, 26, 7],
    [-34, -92, 30, 10],
    [52, -84, 30, 8],
    [84, -70, 24, 5],
  ];
  for (const [x, z, width, height] of farCoast) {
    const hill = mesh(new THREE.SphereGeometry(1, 14, 8), '#6f9079', x, -1, z);
    hill.scale.set(width, height, 9);
    hill.castShadow = false;
  }
  for (let i = 0; i < 26; i++) {
    const x = random(-26, 5);
    const z = random(-15, -6.4);
    if (hills(x, z) > 0.8) tree(x, z, random(0.6, 1.15));
  }
}

/* ── Quay ── */

function buildQuay() {
  box(25, QUAY + 1.4, 6.2, STONE, -7.5, -1.4, -2.2);
  box(25.2, 0.16, 0.5, KERB, -7.5, QUAY - 0.02, 0.72);
  for (let i = 0; i < 22; i++) {
    box(random(0.7, 1.4), random(0.18, 0.3), 0.06, '#8d8577', -19.4 + i * 1.12, random(0.05, 0.7), 0.9);
  }
  // The pier and its steps
  box(2, QUAY + 1.1, 6.4, STONE, 3.6, -1.2, 3.2);
  box(2.1, 0.14, 6.5, KERB, 3.6, QUAY - 0.1, 3.2);
  for (let i = 0; i < 6; i++) box(1.2, 0.2, 0.5, '#8d8577', 2.2, QUAY - 0.25 - i * 0.2, 1.3 + i * 0.44);
  // Bollards
  for (const x of [-18, -14.6, -11.2, -7.8, -4.4, -1]) {
    cylinder(0.1, 0.13, 0.32, DARK, x, QUAY, 0.55, stage, 8);
    cylinder(0.16, 0.16, 0.08, DARK, x, QUAY + 0.3, 0.55, stage, 8);
  }

  return [
    [-16.4, 0.1],
    [-9.4, 0.1],
    [-2.8, 0.1],
    [3.6, 5.6],
  ].map(([x, z]) => {
    cylinder(0.05, 0.08, 2.1, DARK, x, QUAY, z, stage, 6);
    box(0.3, 0.06, 0.3, DARK, x, QUAY + 2.5, z);
    box(0.22, 0.36, 0.22, glass('#e9e2cf', 2.6), x, QUAY + 2.13, z);
    const lamp = new THREE.PointLight('#ffb454', 0, 11, 1.6);
    lamp.position.set(x, QUAY + 2.2, z + 0.5);
    stage.add(lamp);
    return lamp;
  });
}

function buildQuaysideClutter() {
  // A bench
  box(1.3, 0.08, 0.4, '#8a5a3a', -5.9, QUAY + 0.4, -0.5);
  box(1.3, 0.35, 0.07, '#8a5a3a', -5.9, QUAY + 0.55, -0.72);
  for (const side of [-0.5, 0.5]) box(0.08, 0.4, 0.36, DARK, -5.9 + side, QUAY, -0.5);
  // Fish crates, one on top of the other two
  box(0.52, 0.34, 0.42, RED, -13, QUAY, 0.1);
  box(0.52, 0.34, 0.42, '#2c6e8f', -12.4, QUAY, 0.2);
  box(0.52, 0.34, 0.42, YELLOW, -12.7, QUAY + 0.34, 0.15);
  // Lobster pots on the pier
  for (let i = 0; i < 4; i++) {
    const shape = new THREE.CylinderGeometry(0.24, 0.24, 0.6, 8, 1, false, 0, Math.PI);
    const pot = mesh(shape, '#6a4b34', 3.2 + (i % 2) * 0.62, QUAY + 0.06, 3.2 + Math.floor(i / 2) * 0.7);
    pot.rotation.z = Math.PI / 2;
  }
}

/* ── The terrace ── */

type House = {
  x: number;
  width: number;
  height: number;
  wall: string;
  trim: string;
  door: string;
  /** A shop front instead of a front door. */
  shop?: { name: string; sign: string };
};

function house({ x, width: w, height: h, wall, trim, door, shop }: House) {
  const group = new THREE.Group();
  group.position.set(x, QUAY, -2.6);
  stage.add(group);
  const depth = 2.8;
  const front = depth / 2;

  box(w, h, depth, wall, 0, 0, 0, group);
  box(w + 0.02, 0.3, 0.06, trim, 0, 0, front + 0.03, group);
  mesh(roof(w + 0.06, depth + 0.35, 1.15), SLATE, 0, h, 0, group);
  box(0.5, 1, 0.55, wall, w / 2 - 0.28, h + 0.55, 0, group);
  for (const side of [-0.12, 0.12]) {
    cylinder(0.07, 0.08, 0.24, '#b5603f', w / 2 - 0.28 + side, h + 1.55, 0, group, 8);
  }

  const sash = (sx: number, sy: number, sw = 0.52, sh = 0.8) => {
    box(sw + 0.18, sh + 0.18, 0.06, trim, sx, sy - 0.09, front + 0.02, group);
    box(sw, sh, 0.05, glass(), sx, sy, front + 0.05, group);
    box(0.05, sh, 0.03, trim, sx, sy, front + 0.09, group);
    box(sw, 0.05, 0.03, trim, sx, sy + sh / 2, front + 0.09, group);
    box(sw + 0.26, 0.08, 0.16, trim, sx, sy - 0.16, front + 0.08, group);
  };
  const wide = w > 2.1;
  for (let y = 2.05; y + 0.8 < h; y += 1.35) {
    for (const side of wide ? [-1, 0, 1] : [-1, 1]) sash(side * w * (wide ? 0.32 : 0.24), y);
  }

  if (shop) {
    box(w - 0.2, 0.42, 0.14, shop.sign, 0, 1.45, front + 0.07, group);
    const name = lettering(shop.name, w - 0.3, 0.38, 0.78);
    name.position.set(0, 1.66, front + 0.16);
    group.add(name);
    box(w * 0.55, 0.95, 0.06, glass(), -w * 0.16, 0.36, front + 0.05, group);
    box(0.55, 1.3, 0.08, door, w * 0.3, 0, front + 0.05, group);
    const books = [RED, YELLOW, '#2c6e8f', '#e9e2cf', '#4b7a3e'];
    for (let i = 0; i < 9; i++) {
      box(0.09, random(0.25, 0.42), 0.05, books[i % 5], -w * 0.39 + i * w * 0.056, 0.4, front + 0.1, group);
    }
    const awning = box(w * 0.62, 0.05, 0.75, shop.sign, -w * 0.16, 1.335, front + 0.4, group);
    awning.rotation.x = 0.42;
  } else {
    box(0.72, 1.45, 0.05, trim, -w * 0.24, 0, front + 0.03, group);
    box(0.54, 1.3, 0.08, door, -w * 0.24, 0, front + 0.05, group);
    sash(w * 0.22, 0.6, 0.6, 0.78);
  }
  return group;
}

function buildTerrace() {
  house({ x: -14.9, width: 1.9, height: 3.5, wall: '#e9e2cf', trim: '#fff', door: '#2c6e8f' });
  house({ x: -12.95, width: 1.95, height: 4.4, wall: '#d9604c', trim: '#fff3e4', door: DARK });
  const bookshop = house({ x: -10.6, width: 2.7, height: 3.7, wall: '#2c6e8f', trim: '#fff', door: RED, shop: { name: 'Bookshop', sign: '#173f57' } });
  house({ x: -8.2, width: 2.05, height: 4.7, wall: '#f3efe4', trim: '#38603a', door: '#38603a' });
  house({ x: -6.1, width: 2.1, height: 3.5, wall: '#d98aa0', trim: '#fff', door: '#6b2f49' });
  const home = house({ x: -3.75, width: 2.55, height: 4.5, wall: '#f2b632', trim: '#fff', door: RED });
  house({ x: -1.4, width: 2.1, height: 3.7, wall: '#7fb09a', trim: '#fff', door: '#f2b632' });
  house({ x: 0.7, width: 2.05, height: 4.3, wall: '#7a5a94', trim: '#f6ecdb', door: '#f2b632' });
  return { bookshop, home };
}

/* ── The round tower ── */

function buildTower() {
  const group = new THREE.Group();
  group.position.set(-18.2, QUAY, -2.4);
  stage.add(group);
  const wall = '#b1a692';
  /** Stand something against the round wall, facing out at `angle`. */
  const around = (angle: number, radius: number, part: THREE.Mesh) => {
    part.position.x = Math.sin(angle) * radius;
    part.position.z = Math.cos(angle) * radius;
    part.rotation.y = angle;
  };

  cylinder(1.55, 1.75, 4.5, wall, 0, 0, 0, group, 18);
  cylinder(1.72, 1.6, 0.4, '#9d927f', 0, 4.3, 0, group, 18);
  for (let i = 0; i < 12; i++) around((i / 12) * TAU, 1.58, box(0.42, 0.42, 0.25, wall, 0, 4.7, 0, group));
  mesh(new THREE.ConeGeometry(1.45, 1.9, 18), '#59626c', 0, 5.55, 0, group);
  cylinder(0.03, 0.03, 1.4, DARK, 0, 6.4, 0, group, 5);

  const cloth = new THREE.PlaneGeometry(0.9, 0.5, 6, 1);
  const flag = mesh(cloth, new THREE.MeshStandardMaterial({ color: RED, side: THREE.DoubleSide }), 0.46, 7.5, 0, group);
  keepApart(flag);

  for (let i = 0; i < 46; i++) {
    const angle = random(-1.4, 1.4);
    const y = random(0.2, 4.1);
    const stone = random() > 0.5 ? '#a39884' : '#c0b5a0';
    around(angle, 1.75 - y * 0.044, box(random(0.3, 0.6), 0.2, 0.06, stone, 0, y, 0, group));
  }
  for (const [angle, y] of [
    [-0.5, 2.7],
    [0.5, 2.7],
    [0, 3.5],
  ]) {
    around(angle, 1.63, box(0.22, 0.65, 0.12, glass(), 0, y, 0, group));
  }
  box(0.8, 1.35, 0.2, '#5d4636', 0, 0, 1.68, group);
  return { group, flag: cloth };
}

/* ── The lighthouse ── */

function buildLighthouse() {
  const group = new THREE.Group();
  group.position.set(LIGHTHOUSE.x, LIGHTHOUSE.y, LIGHTHOUSE.z);
  stage.add(group);
  const BLACK = '#1d252d';
  const radius = (y: number) => 1.65 - y * 0.085;

  let y = 0;
  for (const [height, color] of [
    [1.5, WHITE],
    [1.05, BLACK],
    [1.35, WHITE],
    [1.05, BLACK],
    [0.95, WHITE],
  ] as const) {
    cylinder(radius(y + height), radius(y), height, paint(color, { flatShading: false }), 0, y, 0, group, 36);
    y += height;
  }

  // The gallery, the lamp and the dome
  cylinder(1.42, 1.2, 0.28, WHITE, 0, y, 0, group, 28);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * TAU;
    cylinder(0.025, 0.025, 0.42, BLACK, Math.sin(angle) * 1.32, y + 0.28, Math.cos(angle) * 1.32, group, 4);
  }
  const rail = mesh(new THREE.TorusGeometry(1.32, 0.03, 5, 36), BLACK, 0, y + 0.7, 0, group);
  rail.rotation.x = Math.PI / 2;
  cylinder(0.62, 0.66, 0.5, WHITE, 0, y + 0.28, 0, group, 20);
  const lamp = new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: '#ffd766', emissiveIntensity: 0.3 });
  cylinder(0.5, 0.5, 0.85, lamp, 0, y + 0.78, 0, group, 12);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TAU;
    cylinder(0.03, 0.03, 0.85, BLACK, Math.sin(angle) * 0.54, y + 0.78, Math.cos(angle) * 0.54, group, 4);
  }
  const dome = mesh(new THREE.SphereGeometry(0.68, 18, 9, 0, TAU, 0, Math.PI / 2), RED, 0, y + 1.6, 0, group);
  dome.scale.y = 0.75;
  cylinder(0.03, 0.03, 0.6, BLACK, 0, y + 2.05, 0, group, 4);

  box(0.75, 1.35, 0.3, RED, -0.25, 0, 1.58, group);
  for (const height of [3, 5.1]) box(0.3, 0.5, 0.2, glass(), 0, height, radius(height) - 0.04, group);

  // The keeper's cottage
  const cottage = new THREE.Group();
  cottage.position.set(-3, -0.25, 0.3);
  group.add(cottage);
  box(2.3, 1.35, 1.6, WHITE, 0, 0, 0, cottage);
  mesh(roof(2.45, 1.9, 0.85), SLATE, 0, 1.35, 0, cottage);
  box(0.4, 0.85, 0.06, RED, 0, 0, 0.82, cottage);
  for (const side of [-0.72, 0.72]) box(0.42, 0.45, 0.06, glass(), side, 0.5, 0.82, cottage);
  box(0.35, 0.7, 0.35, WHITE, 0.8, 1.7, 0, cottage);

  return { group, lamp, beam: buildBeam(y + 1.2) };
}

/** Two soft cones of light, one each way. */
function buildBeam(y: number) {
  const cone = new THREE.ConeGeometry(2.7, 40, 24, 1, true);
  cone.translate(0, -20, 0);
  cone.rotateZ(Math.PI / 2);
  const strength = { value: 0 };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { strength },
    vertexShader: `
      varying float along;
      varying vec3 n, v;
      void main() {
        along = abs(position.x) / 40.;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        n = normalize(normalMatrix * normal);
        v = normalize(-p.xyz);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying float along;
      varying vec3 n, v;
      uniform float strength;
      void main() {
        float edge = pow(abs(dot(normalize(n), normalize(v))), 1.6);
        gl_FragColor = vec4(vec3(1., .86, .52) * strength * edge * pow(1. - along, 1.7), 1.);
      }`,
  });
  const beam = keepApart(new THREE.Group());
  const there = new THREE.Mesh(cone, material);
  const back = there.clone();
  back.rotation.y = Math.PI;
  beam.add(there, back);
  beam.position.y = y;
  return { group: beam, strength };
}

/* ── Boats, one per project ── */

type Fittings = { deck: THREE.Group; length: number; width: number; height: number };

function wheelhouse({ deck, length: L, width: W, height: H }: Fittings, wall: string, x = 0.08) {
  box(L * 0.24, 1.15, W * 0.6, wall, L * x, H - 0.3, 0, deck);
  box(L * 0.3, 0.09, W * 0.72, CREAM, L * x, H + 0.85, 0, deck);
  box(L * 0.25, 0.4, W * 0.5, glass(), L * x + 0.02, H + 0.25, 0, deck);
  box(L * 0.19, 0.4, W * 0.62, glass(), L * x, H + 0.25, 0, deck);
}

const mast = (deck: THREE.Group, x: number, height: number) =>
  cylinder(0.045, 0.06, height, '#7a5236', x, 0.5, 0, deck, 6);

const sail = (shape: THREE.Shape, color: string) => ({
  geometry: new THREE.ShapeGeometry(shape, 8),
  material: new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }),
});

/** What makes each boat its own. A project without an entry gets a plain working boat. */
const FIT_OUT: Record<string, (fittings: Fittings) => void> = {
  // A working boat with a derrick
  tokenlens(fittings) {
    const { deck, length: L } = fittings;
    wheelhouse(fittings, WHITE);
    mast(deck, -L * 0.12, 3);
    const derrick = box(0.05, 2, 0.05, '#7a5236', 0, 0, 0, deck);
    derrick.position.set(-L * 0.3, 2.1, 0);
    derrick.rotation.z = 0.9;
  },
  // A small sailing boat
  oku({ deck, length: L }) {
    mast(deck, L * 0.08, 4.4);
    box(L * 0.52, 0.07, 0.07, '#7a5236', -L * 0.18, 1.05, 0, deck);
    const main = new THREE.Shape();
    main.moveTo(0, 0);
    main.quadraticCurveTo(-0.25, 1.9, 0, 3.5);
    main.quadraticCurveTo(-1.2, 1.4, -L * 0.5, 0);
    main.lineTo(0, 0);
    const jib = new THREE.Shape();
    jib.moveTo(0, 0);
    jib.lineTo(0, 3);
    jib.lineTo(L * 0.36, -0.1);
    const mainSail = sail(main, '#f7ead0');
    const jibSail = sail(jib, YELLOW);
    mesh(mainSail.geometry, mainSail.material, L * 0.06, 1.18, 0.02, deck);
    mesh(jibSail.geometry, jibSail.material, L * 0.12, 1.1, 0.02, deck);
  },
  // A little ferry with a long cabin, like a tram
  tramly({ deck, length: L, width: W, height: H }) {
    box(L * 0.52, 1, W * 0.64, YELLOW, -L * 0.06, H - 0.3, 0, deck);
    box(L * 0.56, 0.1, W * 0.74, CREAM, -L * 0.06, H + 0.7, 0, deck);
    for (let i = 0; i < 5; i++) {
      box(L * 0.075, 0.42, W * 0.66, glass(), -L * 0.27 + i * L * 0.104, H + 0.12, 0, deck);
    }
    cylinder(0.16, 0.2, 0.7, RED, -L * 0.2, H + 0.78, 0, deck, 12);
  },
  // A rowing boat, with room for someone new
  firstdevjob({ deck, length: L, width: W, height: H }) {
    for (const x of [-0.24, 0.06]) box(0.36, 0.07, W * 0.8, '#d9b382', L * x, H - 0.14, 0, deck);
    for (const side of [1, -1]) {
      const oar = cylinder(0.035, 0.035, 2.4, '#d9b382', 0, 0, 0, deck, 5);
      oar.position.set(-L * 0.08, H + 0.12, side * W * 0.42);
      oar.rotation.set(0, side * 0.1, 1.42);
    }
  },
  // A cargo boat with a crane
  'ce-equipment'(fittings) {
    const { deck, length: L, height: H } = fittings;
    wheelhouse(fittings, '#d9604c', -0.2);
    mast(deck, L * 0.1, 2.6);
    const crane = box(0.09, 2.3, 0.09, YELLOW, 0, 0, 0, deck);
    crane.position.set(L * 0.23, 2.5, 0);
    crane.rotation.z = -0.95;
    box(0.7, 0.45, 0.6, '#b98a5c', L * 0.16, H - 0.26, 0, deck);
  },
};

export type Boat = {
  id: string;
  name: string;
  group: THREE.Group;
  /** The part that bobs on the water. */
  deck: THREE.Group;
  /** Where in its bobbing this boat starts, so they don't move as one. */
  phase: number;
  /** How far it has risen under the pointer. */
  lift: number;
};

function buildBoat(id: string, name: string): Boat {
  const { hull: color, x, z, turn, length: L } = MOORINGS[id];
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = turn;
  stage.add(group);
  const deck = new THREE.Group();
  group.add(deck);

  const W = L * 0.36;
  const H = 0.85;
  const side = THREE.DoubleSide;
  mesh(hull(L, W, H), new THREE.MeshStandardMaterial({ color, roughness: 0.7, side, flatShading: true }), 0, -0.18, 0, deck);
  const stripe = new THREE.MeshStandardMaterial({ color: CREAM, side, flatShading: true });
  mesh(hull(L * 1.012, W * 1.03, 0.16), stripe, 0, H - 0.3, 0, deck).scale.y = 1.6;
  box(L * 0.74, 0.06, W * 0.72, '#b98a5c', -L * 0.08, H - 0.32, 0, deck);

  const fittings = { deck, length: L, width: W, height: H };
  const fitOut = FIT_OUT[id];
  if (fitOut) fitOut(fittings);
  else wheelhouse(fittings, WHITE);

  for (const facing of [1, -1]) {
    const board = lettering(name, L * 0.5, 0.46, 0.8);
    board.position.set(-L * 0.08, 0.4, facing * (W * 0.5 + 0.035));
    board.rotation.set(facing * 0.26, facing < 0 ? Math.PI : 0, 0);
    deck.add(board);
  }
  for (const along of [-0.4, 0.24]) {
    mesh(new THREE.SphereGeometry(0.15, 10, 8), YELLOW, L * along, 0.42, W * 0.52, deck).scale.y = 1.4;
  }
  return { id, name, group, deck, phase: random(0, 6), lift: 0 };
}

/* ── Sky life ── */

function buildGulls() {
  const feathers = new THREE.MeshStandardMaterial({ color: '#fff', side: THREE.DoubleSide });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.13, 0, 0, 0.13, 0.85, 0.12, -0.12], 3));
  wing.computeVertexNormals();
  return Array.from({ length: 6 }, (_, i) => {
    const group = new THREE.Group();
    const right = new THREE.Mesh(wing, feathers);
    const left = new THREE.Mesh(wing, feathers);
    left.scale.x = -1;
    group.add(right, left);
    stage.add(group);
    return {
      group,
      right,
      left,
      radius: random(3, 7),
      speed: random(0.22, 0.38),
      offset: i * 1.3,
      height: random(8.5, 11.5),
      x: i % 2 ? 13 : 5,
      z: -4,
    };
  });
}

function buildClouds() {
  const material = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, flatShading: true, fog: false });
  const groups = [
    [2, 25, -100, 1.1],
    [34, 19, -92, 0.75],
    [84, 24, -96, 1.2],
  ].map(([x, y, z, size]) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(size);
    stage.add(group);
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(random(2.4, 4.2), 1), material);
      puff.position.set((i - 2.5) * 3.2, random(-0.4, 1.2), random(-1, 1));
      puff.scale.y = 0.55;
      group.add(puff);
    }
    return group;
  });
  return { material, groups };
}

/* ── All together ── */

export function buildWorld(projects: { id: string; name: string }[]) {
  const sea = buildSea();
  buildLand();
  const lamps = buildQuay();
  const { bookshop, home } = buildTerrace();
  buildQuaysideClutter();
  const tower = buildTower();
  const lighthouse = buildLighthouse();
  const boats = projects.filter(({ id }) => id in MOORINGS).map(({ id, name }) => buildBoat(id, name));

  // Generous invisible boxes around each clickable thing: easier to hit with a thumb than the thing itself.
  const targets: THREE.Mesh[] = [];
  const addTarget = (id: string, group: THREE.Object3D, padding: number, top = Infinity) => {
    const bounds = new THREE.Box3().setFromObject(group).expandByScalar(padding);
    bounds.max.y = Math.min(bounds.max.y, top);
    const size = bounds.getSize(new THREE.Vector3());
    const target = keepApart(new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z)));
    bounds.getCenter(target.position);
    target.visible = false;
    target.name = id;
    target.updateMatrixWorld();
    stage.add(target);
    targets.push(target);
  };
  addTarget('writing', bookshop, 0.1);
  addTarget('about', home, 0.1);
  addTarget('experience', tower.group, 0.1);
  addTarget('contact', lighthouse.group, 0.1);
  // A box as tall as a sail would cover the houses behind it, so masts and sails count by their real shape.
  const DECK_HEIGHT = 2;
  for (const boat of boats) addTarget(boat.id, boat.group, 0.35, DECK_HEIGHT);

  lighthouse.group.add(lighthouse.beam.group);
  for (const boat of boats) {
    bake(boat.deck);
    boat.deck.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.name = boat.id;
      targets.push(part);
    });
  }
  bake(stage);

  const gulls = buildGulls();
  const clouds = buildClouds();

  return {
    sea: { color: sea.material.color, tide: sea.tide },
    lamps,
    boats,
    targets,
    gulls,
    clouds: clouds.groups,
    cloudPaint: clouds.material,
    flag: tower.flag,
    beam: lighthouse.beam,
    lighthouseLamp: lighthouse.lamp,
  };
}

export type World = ReturnType<typeof buildWorld>;
export { LIGHTHOUSE };
