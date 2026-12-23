/** Sky, sun and lamps, coloured by the real height of the sun over Waterford. */

import * as THREE from 'three';
import { lightAt, sunAt } from '../../lib/daylight';
import { keepApart, lit, stage } from './kit';
import type { World } from './world';

type Mood = {
  /** Height of the sun in degrees at which this mood is exact; in between, neighbours mix. */
  altitude: number;
  top: string;
  middle: string;
  low: string;
  sun: string;
  sunPower: number;
  skyGlow: string;
  groundGlow: string;
  glowPower: number;
  sea: string;
  fog: string;
  cloud: string;
  /** How much the windows and lamps are lit. */
  lamps: number;
};

const MOODS: Mood[] = [
  { altitude: -14, top: '#101c44', middle: '#22386e', low: '#40588c', sun: '#8fa8e6', sunPower: 0.75, skyGlow: '#5a74b8', groundGlow: '#26304c', glowPower: 1.0, sea: '#1d3f68', fog: '#33497c', cloud: '#4a5d92', lamps: 1 },
  { altitude: -5, top: '#2b3f82', middle: '#8a75a8', low: '#f0a48a', sun: '#c2a5dc', sunPower: 0.8, skyGlow: '#8f8fce', groundGlow: '#4c4560', glowPower: 1.25, sea: '#35588a', fog: '#b08aa2', cloud: '#c793ab', lamps: 0.85 },
  { altitude: 1, top: '#5f8fc4', middle: '#f4c79c', low: '#ffb27a', sun: '#ff9d5c', sunPower: 2.6, skyGlow: '#c9c3dd', groundGlow: '#7c6a62', glowPower: 1.35, sea: '#4a83a0', fog: '#f0bd9c', cloud: '#ffd2b0', lamps: 0.35 },
  { altitude: 9, top: '#5ba7d6', middle: '#b4dcea', low: '#fbe9c8', sun: '#ffe2b0', sunPower: 3.1, skyGlow: '#dcecf5', groundGlow: '#8a8468', glowPower: 1.45, sea: '#2f8ba3', fog: '#d8e6e2', cloud: '#ffffff', lamps: 0 },
  { altitude: 40, top: '#3f97d3', middle: '#9ad3ec', low: '#dff1f3', sun: '#fff4dc', sunPower: 3.3, skyGlow: '#e4f3fb', groundGlow: '#8f9468', glowPower: 1.55, sea: '#2390a8', fog: '#cfe6ec', cloud: '#ffffff', lamps: 0 },
];

const skyColors = {
  top: { value: new THREE.Color() },
  middle: { value: new THREE.Color() },
  low: { value: new THREE.Color() },
  stars: { value: 0 },
};

function buildSky() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(190, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyColors,
      vertexShader: `
        varying vec3 p;
        void main() {
          p = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec3 p;
        uniform vec3 top, middle, low;
        uniform float stars;
        float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          float y = p.y;
          vec3 c = mix(low, middle, smoothstep(-.03, .10, y));
          c = mix(c, top, smoothstep(.08, .42, y));
          vec2 grid = vec2(atan(p.x, -p.z) * 70., asin(p.y) * 70.);
          vec2 id = floor(grid);
          vec2 f = fract(grid) - .5;
          vec2 o = vec2(hash(id + 3.), hash(id + 9.)) * .6 - .3;
          c += stars * step(.90, hash(id)) * smoothstep(.09, .0, length(f - o))
             * (.35 + .65 * hash(id + 5.)) * smoothstep(.02, .16, y);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  stage.add(keepApart(sky));
}

export function buildLight(shadowSize: number) {
  buildSky();
  const fog = new THREE.Fog('#fff', 55, 150);
  stage.fog = fog;

  const glow = new THREE.HemisphereLight('#fff', '#667', 1);
  const sun = new THREE.DirectionalLight('#fff', 2);
  sun.castShadow = shadowSize > 0;
  sun.shadow.mapSize.setScalar(shadowSize);
  sun.shadow.autoUpdate = false;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -18, near: 5, far: 120 });
  stage.add(glow, sun, sun.target);

  const from = new THREE.Color();
  const to = new THREE.Color();

  return {
    fog,
    sun,
    /** 0 in daylight, 1 in the dark. */
    darkness: 0,

    setTime(minutes: number, world: World) {
      const { altitude, hourAngle } = sunAt(minutes, new Date());
      let i = 0;
      while (i < MOODS.length - 2 && altitude > MOODS[i + 1].altitude) i++;
      const a = MOODS[i];
      const b = MOODS[i + 1];
      const t = THREE.MathUtils.clamp((altitude - a.altitude) / (b.altitude - a.altitude), 0, 1);
      type ColorKey = 'top' | 'middle' | 'low' | 'sun' | 'skyGlow' | 'groundGlow' | 'sea' | 'fog' | 'cloud';
      const color = (key: ColorKey, out: THREE.Color) => out.copy(from.set(a[key])).lerp(to.set(b[key]), t);
      const amount = (key: 'sunPower' | 'glowPower' | 'lamps') => a[key] + (b[key] - a[key]) * t;

      color('top', skyColors.top.value);
      color('middle', skyColors.middle.value);
      color('low', skyColors.low.value);
      color('sun', sun.color);
      color('skyGlow', glow.color);
      color('groundGlow', glow.groundColor);
      color('sea', world.sea.color);
      color('fog', fog.color);
      color('cloud', world.cloudPaint.color);
      sun.intensity = amount('sunPower');
      glow.intensity = amount('glowPower');
      skyColors.stars.value = THREE.MathUtils.smoothstep(-altitude, 4, 12);

      const across = Math.sin(hourAngle);
      sun.position.set(-4 - across * 26, 13 + Math.max(0, altitude) * 0.45, 30 - Math.abs(across) * 6);
      sun.target.position.set(-2, 0, -4);

      this.darkness = amount('lamps');
      for (const { material, brightness } of lit) material.emissiveIntensity = this.darkness * brightness;
      for (const lamp of world.lamps) lamp.intensity = this.darkness * 26;
      document.documentElement.dataset.light = lightAt(altitude);
    },
  };
}

export type Lighting = ReturnType<typeof buildLight>;
