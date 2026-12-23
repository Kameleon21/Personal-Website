/**
 * The moving harbour: the camera, what can be clicked, and the frame loop.
 * It knows nothing about panels. It asks for one with `goTo`, and the page
 * tells it where to look with `visit`.
 */

import * as THREE from 'three';
import { irishMinutes } from '../../lib/daylight';
import { MOORINGS } from '../../lib/moorings';
import { stage } from './kit';
import { buildLight } from './light';
import { buildWorld, LIGHTHOUSE } from './world';

export type Scene = {
  /** Move the camera to a section or a boat. */
  visit(id: string): void;
  /** A flash from the lighthouse. */
  flashLamp(): void;
};

type Options = {
  /** The visitor asked for less motion: no bobbing, no gliding. */
  calm: boolean;
  /** Where to look first. */
  start: string;
  goTo(id: string): void;
};

const HOME = 'harbour';
const { clamp } = THREE.MathUtils;
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ── Picture quality: start sharp, and step down only if this device can't keep up ── */

const QUALITY = [
  { pixels: 2, shadows: 2048 },
  { pixels: 1.5, shadows: 1024 },
  { pixels: 1, shadows: 1024 },
  { pixels: 0.75, shadows: 0 },
];
/** Milliseconds a frame. 38 is 26 frames a second; past 90 the still picture is kinder. */
const SLOW = 38;
const HOPELESS = 90;

const isPhone = () => innerWidth <= 820 && innerHeight > innerWidth * 0.8;
const isPortrait = () => innerWidth < innerHeight;

/* ── Where the camera goes ── */

type Place = {
  look: THREE.Vector3;
  from: THREE.Vector3;
  /** Step back this much on a phone, where the panel covers half the view. */
  phoneDistance?: number;
};
type Sign = { id: string; text: string; at: THREE.Vector3; boat: boolean };

const PLACES: Record<string, Place> = {
  [HOME]: { look: at(-0.8, 7.9, 0), from: at(-1.5, 13.2, 51) },
  about: { look: at(-3.75, 3.3, -1.2), from: at(-1.4, 5, 16) },
  experience: { look: at(-18, 4.6, -2), from: at(-13.6, 6, 17), phoneDistance: 2.3 },
  projects: { look: at(-1.4, 4.4, 3), from: at(-2.4, 13.5, 62), phoneDistance: 2.2 },
  writing: { look: at(-10.6, 2.8, -1.2), from: at(-12, 4.4, 14.5) },
  contact: { look: at(LIGHTHOUSE.x - 1.2, 7.3, LIGHTHOUSE.z), from: at(LIGHTHOUSE.x - 9, 8.6, 21), phoneDistance: 2.5 },
};
for (const [id, { x, z, signHeight }] of Object.entries(MOORINGS)) {
  const tall = signHeight > 5;
  PLACES[id] = { look: at(x, tall ? 2.3 : 1.5, z), from: at(x + 1.5, tall ? 5 : 4.6, z + (tall ? 17 : 14)) };
}

const SECTION_SIGNS: Sign[] = [
  { id: 'about', text: 'About me', at: at(-3.75, 7.3, -2), boat: false },
  { id: 'experience', text: 'Background', at: at(-18.2, 8.9, -2.4), boat: false },
  { id: 'projects', text: 'Projects', at: at(-1.6, 3.9, 4.4), boat: false },
  { id: 'writing', text: 'Writing', at: at(-10.6, 6, -2), boat: false },
  { id: 'contact', text: 'Work with me', at: at(LIGHTHOUSE.x, 12.6, LIGHTHOUSE.z), boat: false },
];

/** Throws when there is no graphics chip to draw with; the page then keeps its still picture. */
function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, failIfMajorPerformanceCaveat: true });
  // Some browsers quietly draw 3D on the processor instead. That works, but far too slowly.
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(chip)) {
    renderer.dispose();
    throw new Error(`No graphics chip, only ${chip}`);
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function startScene({ calm, start, goTo }: Options): Scene {
  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
  const renderer = createRenderer(canvas);
  let quality = isPhone() ? 1 : 0;

  // Project names come from the page, so they are only written down once.
  const projects = [...document.querySelectorAll<HTMLElement>('.panel[data-menu="projects"]')]
    .filter((panel) => panel.id !== 'projects')
    .map((panel) => ({ id: panel.id, name: panel.querySelector('.title')!.textContent!.trim() }));
  const world = buildWorld(projects);
  const light = buildLight(QUALITY[quality].shadows);

  let stopped = false;
  const stop = () => {
    stopped = true;
    root.dataset.scene = 'off';
  };
  canvas.addEventListener('webglcontextlost', stop);

  /* ── Time of day ── */

  const clock = document.querySelector<HTMLOutputElement>('#clock')!;
  const hour = document.querySelector<HTMLInputElement>('#hour')!;
  const nowButton = document.querySelector<HTMLButtonElement>('#now')!;
  let minutes = 0;
  let shownMinutes = 0;
  let followClock = true;

  const setClock = (value: number) => {
    minutes = value;
    const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
    const place = document.createElement('span');
    place.textContent = ' in Waterford';
    clock.replaceChildren(`${pad(value / 60)}:${pad(value % 60)}`, place);
    if (followClock) hour.value = String(value);
    nowButton.hidden = followClock;
  };
  setClock(irishMinutes(new Date()));
  shownMinutes = minutes;
  light.setTime(minutes, world);
  hour.addEventListener('input', () => {
    followClock = false;
    setClock(Number(hour.value));
  });
  nowButton.addEventListener('click', () => {
    followClock = true;
    setClock(irishMinutes(new Date()));
  });
  setInterval(() => followClock && setClock(irishMinutes(new Date())), 20_000);

  /* ── Signs ── */

  const boatSigns: Sign[] = world.boats.map(({ id, name }) => {
    const { x, z, signHeight } = MOORINGS[id];
    return { id, text: name, at: at(x, signHeight, z), boat: true };
  });
  const signs = [...SECTION_SIGNS, ...boatSigns].map((sign) => {
    const link = document.createElement('a');
    link.href = `#${sign.id}`;
    link.className = sign.boat ? 'sign boat' : 'sign';
    link.hidden = true;
    const label = document.createElement('b');
    label.textContent = sign.text;
    link.append(label);
    return { ...sign, link, label, halfWidth: 0 };
  });
  document.querySelector('#signs')!.append(...signs.map((sign) => sign.link));
  const measureSigns = () => signs.forEach((sign) => (sign.halfWidth = 0));
  document.fonts.ready.then(measureSigns);

  /* ── Camera ── */

  const camera = new THREE.PerspectiveCamera(26, 1, 1, 400);
  const panel = document.querySelector<HTMLElement>('.panel')!;
  let place = start;
  /** How far a visitor has dragged along the quay on a narrow screen. */
  let pan = -5;
  let aim = aimAt(place);
  const view = { from: at(0, 0, 0), look: at(0, 0, 0), right: 0, down: 0 };

  function aimAt(id: string) {
    const { look, from, phoneDistance = 1.75 } = PLACES[id] ?? PLACES.projects;
    const aspect = innerWidth / innerHeight;
    const target = { look: look.clone(), from: from.clone(), right: 0, down: 0 };
    let distance = 1;
    if (id === HOME) distance = aspect < 1.62 ? Math.min(1.42, 1.62 / aspect) : 1;
    else if (isPhone()) distance = phoneDistance;
    else if (aspect < 1.5) distance = 1.25;
    target.from.sub(look).multiplyScalar(distance).add(look);

    if (id === HOME) {
      if (isPortrait()) {
        target.look.y += 3.2;
        target.look.x += pan;
        target.from.x += pan;
      }
    } else if (isPhone()) target.down = innerHeight * 0.27;
    else target.right = panel.offsetWidth / 2;
    return target;
  }
  const jumpToAim = () => {
    view.from.copy(aim.from);
    view.look.copy(aim.look);
    view.right = aim.right;
    view.down = aim.down;
  };

  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[quality].pixels));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    measureSigns();
    aim = aimAt(place);
    jumpToAim();
  }
  addEventListener('resize', resize);
  resize();
  // On a phone, glide in from the lighthouse, which shows there is more to drag to.
  if (isPortrait() && !calm && place === HOME) {
    view.from.x += 20;
    view.look.x += 20;
  }

  /* ── Pointer: click the things themselves, drag along the quay ── */

  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector2();
  /** Id of whatever is under a point on the screen. */
  const under = (x: number, y: number): string | null => {
    spot.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
    ray.setFromCamera(spot, camera);
    return ray.intersectObjects(world.targets, false)[0]?.object.name ?? null;
  };

  const lean = { x: 0, y: 0, toX: 0, toY: 0 };
  let hover: string | null = null;
  let pointer: { x: number; y: number } | null = null;
  let drag: { x: number; pan: number } | null = null;
  let dragged = false;

  canvas.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, pan };
    dragged = false;
  });
  addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') {
      lean.toX = event.clientX / innerWidth - 0.5;
      lean.toY = event.clientY / innerHeight - 0.5;
    }
    if (!drag || place !== HOME || !isPortrait()) return;
    const distance = event.clientX - drag.x;
    if (Math.abs(distance) > 6) dragged = true;
    pan = clamp(drag.pan - distance * 0.055, -17, 17);
    aim = aimAt(place);
  });
  const drop = () => (drag = null);
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') pointer = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = hover = null;
  });
  // Open water goes back to the whole harbour.
  canvas.addEventListener('click', (event) => {
    if (!dragged) goTo(under(event.clientX, event.clientY) ?? HOME);
  });

  /* ── Keeping up ── */

  let slowTime = 0;
  let slowFrames = 0;
  const startedAt = performance.now();
  function keepUp(gap: number) {
    if (performance.now() - startedAt < 2500) return; // still settling
    if (gap > 400) return; // the tab was in the background
    slowFrames++;
    slowTime += gap;
    if (slowTime < 1200 || slowFrames < 8) return;
    const average = slowTime / slowFrames;
    slowFrames = slowTime = 0;
    if (average <= SLOW) return;
    if (quality === QUALITY.length - 1) {
      if (average > HOPELESS) stop();
      return;
    }
    const { pixels, shadows } = QUALITY[++quality];
    renderer.setPixelRatio(Math.min(devicePixelRatio, pixels));
    renderer.setSize(innerWidth, innerHeight, false);
    light.sun.castShadow = shadows > 0;
    if (shadows) {
      light.sun.shadow.map?.dispose();
      light.sun.shadow.map = null;
      light.sun.shadow.mapSize.setScalar(shadows);
    }
    light.sun.shadow.needsUpdate = true;
  }

  /* ── The frame loop ── */

  let previous = 0;
  let frames = 0;
  let beamAngle = 2.2;
  let flash = 0;

  function moveCamera(ease: number) {
    view.from.lerp(aim.from, ease);
    view.look.lerp(aim.look, ease);
    view.right += (aim.right - view.right) * ease;
    view.down += (aim.down - view.down) * ease;
    lean.x += (lean.toX - lean.x) * ease;
    lean.y += (lean.toY - lean.y) * ease;
    const amount = calm ? 0 : place === HOME ? 1 : 0.3;
    camera.position.set(view.from.x + lean.x * 5 * amount, view.from.y - lean.y * 2 * amount, view.from.z);
    camera.lookAt(view.look);
    // Slide the picture sideways, or up on a phone, so the place sits beside the panel and not behind it.
    camera.setViewOffset(innerWidth, innerHeight, view.right, view.down, innerWidth, innerHeight);
    const distance = view.from.distanceTo(view.look);
    light.fog.near = distance + 6;
    light.fog.far = distance + 108;
  }

  function moveWorld(t: number, step: number, ease: number) {
    world.sea.tide.value = t;
    for (const boat of world.boats) {
      boat.lift += ((hover === boat.id ? 0.22 : 0) - boat.lift) * (calm ? 1 : ease);
      boat.deck.position.y = Math.sin(t * 1.1 + boat.phase) * 0.07 + boat.lift;
      boat.deck.rotation.z = Math.sin(t * 0.8 + boat.phase) * 0.022;
      boat.deck.rotation.x = Math.sin(t + boat.phase * 2) * 0.035;
    }
    for (const gull of world.gulls) {
      const angle = t * gull.speed + gull.offset;
      gull.group.visible = light.darkness < 0.7;
      gull.group.position.set(
        gull.x + Math.cos(angle) * gull.radius * 1.5,
        gull.height + Math.sin(angle * 2) * 0.4,
        gull.z + Math.sin(angle) * gull.radius,
      );
      gull.group.rotation.y = Math.PI - angle;
      const gliding = Math.sin(angle * 3) <= 0;
      const flap = Math.sin(t * 7 + gull.offset) * 0.35 * (gliding ? 0.15 : 1);
      gull.right.rotation.z = flap;
      gull.left.rotation.z = -flap;
    }
    // Clouds stay out from behind the words on small screens.
    const roomForClouds = !isPortrait() && innerHeight > 480;
    world.clouds.forEach((cloud, i) => {
      cloud.visible = roomForClouds && (i > 0 || innerWidth > 1250);
      if (!calm) cloud.position.x += step * (0.06 + i * 0.03);
      if (cloud.position.x > 110) cloud.position.x = -110;
    });
    const cloth = world.flag.attributes.position;
    for (let i = 0; i < cloth.count; i++) {
      const x = cloth.getX(i);
      cloth.setZ(i, Math.sin(x * 5 - t * 5) * 0.07 * (x + 0.45));
    }
    cloth.needsUpdate = true;
  }

  function moveBeam(step: number, ease: number) {
    flash *= Math.exp(-step * 1.2);
    const visiting = place === 'contact';
    if (visiting) {
      const turn = -1.15 - beamAngle; // towards the viewer, the short way round
      beamAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (calm ? 1 : ease * 0.6);
    } else if (!calm) beamAngle += step * 0.42;
    const strength = Math.max(light.darkness * 0.75, visiting ? 0.32 : 0) + flash * 0.7;
    world.beam.group.rotation.y = beamAngle;
    world.beam.group.visible = strength > 0.02;
    world.beam.strength.value = strength;
    world.lighthouseLamp.emissiveIntensity = 0.4 + strength * 2.4;
  }

  const onScreen = new THREE.Vector3();
  function moveSigns() {
    const aboard = world.boats.some((boat) => boat.id === place);
    for (const sign of signs) {
      const hot = hover === sign.id;
      const wanted = sign.boat ? place === 'projects' || (aboard && place !== sign.id) : place === HOME;
      onScreen.copy(sign.at).project(camera);
      const show = (wanted || hot) && onScreen.z <= 1 && Math.abs(onScreen.x) <= 1.12;
      sign.link.hidden = !show;
      sign.link.classList.toggle('hot', hot);
      if (!show) continue;
      sign.halfWidth ||= sign.label.offsetWidth / 2;
      const edge = sign.halfWidth + 6; // keep the whole sign in view
      const x = clamp(((onScreen.x + 1) / 2) * innerWidth, edge, innerWidth - edge);
      const y = ((1 - onScreen.y) / 2) * innerHeight - 16;
      sign.link.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }

  function frame(ms: number) {
    if (stopped) return;
    requestAnimationFrame(frame);
    if (document.hidden || root.classList.contains('plain')) {
      previous = 0;
      return;
    }
    const gap = previous ? ms - previous : 16;
    previous = ms;
    keepUp(gap);
    if (pointer) {
      hover = under(pointer.x, pointer.y);
      pointer = null;
      canvas.classList.toggle('hand', hover !== null);
    }

    const step = Math.min(0.05, gap / 1000);
    const ease = 1 - Math.exp(-step * 3.2);
    if (Math.abs(shownMinutes - minutes) > 0.5) {
      shownMinutes += (minutes - shownMinutes) * (calm ? 1 : Math.min(1, step * 6));
      light.setTime(shownMinutes, world);
    }
    moveCamera(ease);
    moveWorld(calm ? 0 : ms / 1000, step, ease);
    moveBeam(step, ease);
    // Boats bob slowly, so their shadows needn't be redrawn on every frame.
    if (frames++ % 4 === 0) light.sun.shadow.needsUpdate = true;
    renderer.render(stage, camera);
    if (frames === 1) root.dataset.scene = 'live';
    moveSigns();
  }
  requestAnimationFrame(frame);

  return {
    visit(id) {
      place = id;
      hover = null;
      aim = aimAt(place);
      if (calm) jumpToAim();
    },
    flashLamp() {
      flash = 1;
    },
  };
}
