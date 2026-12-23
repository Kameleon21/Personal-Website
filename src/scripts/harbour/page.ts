/**
 * The harbour page. Everything here is links and ordinary HTML: the address
 * after the `#` says which panel is open, so the Back button, shared links
 * and the 3D scene all work the same way. The scene is an extra on top. If
 * it can't run, a still picture stays and nothing else changes.
 */

import { irishMinutes, lightAt, sunAt } from '../../lib/daylight';
import { initContactForm } from '../contact-form';
import type { Scene } from './scene';

const HOME = 'harbour';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const panels = [...document.querySelectorAll<HTMLElement>('.panel')];
const menu = [...document.querySelectorAll<HTMLAnchorElement>('nav a')];
const toggle = document.querySelector<HTMLButtonElement>('#toggle')!;

let scene: Scene | undefined;
let current = HOME;
let opener: HTMLElement | null = null;

const isPlain = () => root.classList.contains('plain');

/** The element the address points at, or null for the open harbour. */
function target(): HTMLElement | null {
  return document.getElementById(location.hash.slice(1));
}

function goTo(id: string) {
  if (id !== current) location.hash = id;
}

/** Open the panel the address points at, and close the others. */
function show({ moveFocus = true } = {}) {
  if (isPlain()) return;
  const spot = target();
  const open = spot?.closest<HTMLElement>('.panel') ?? null;
  const id = open?.id ?? HOME;
  const changed = id !== current;
  current = id;

  root.classList.toggle('open', open !== null);
  for (const panel of panels) {
    panel.classList.toggle('on', panel === open);
    const video = panel.querySelector('video');
    if (panel === open && !calm) video?.play().catch(() => {});
    else video?.pause();
  }
  for (const link of menu) {
    if (open && link.hash === `#${open.dataset.menu}`) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }

  if (open) {
    open.scrollTop = spot === open ? 0 : spot!.offsetTop;
    if (moveFocus) open.querySelector<HTMLElement>('.title')!.focus({ preventScroll: true });
  } else if (changed && moveFocus) {
    opener?.focus({ preventScroll: true });
  }
  if (changed) scene?.visit(id);
}

// Following a link moves focus, so remember where a visitor was when they left the harbour.
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLElement>('a[href^="#"]');
  if (link && current === HOME) opener = link;
});
addEventListener('hashchange', () => show());
addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !isPlain()) goTo(HOME);
});

/* ── The plain page ── */

toggle.hidden = false;
toggle.addEventListener('click', () => {
  const plain = !isPlain();
  root.classList.toggle('plain', plain);
  root.classList.toggle('harbour', !plain);
  toggle.textContent = plain ? 'Back to the harbour' : 'Read as a plain page';
  scrollTo(0, 0);
  if (plain) document.querySelectorAll('video').forEach((video) => video.pause());
  else show({ moveFocus: false });
});

/* ── Contact ── */

initContactForm();
const copy = document.querySelector<HTMLButtonElement>('[data-copy]')!;
const copyLabel = copy.textContent;
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.copy!);
    copy.textContent = 'Copied';
    scene?.flashLamp();
  } catch {
    copy.textContent = "Couldn't copy, but it's just above";
  }
  setTimeout(() => (copy.textContent = copyLabel), 2200);
});

/* ── The picture, then the scene ── */

const now = new Date();
root.dataset.light = lightAt(sunAt(irishMinutes(now), now).altitude);
show({ moveFocus: false });
root.dataset.ready = ''; // index.astro falls back to the plain page without this

async function launchScene() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  try {
    const { startScene } = await import('./scene');
    scene = startScene({ calm, start: current, goTo });
  } catch (error) {
    root.dataset.scene = 'off';
    console.info('Keeping the still picture of the harbour.', error);
  }
}
// Let the page paint first, so the words never wait for the 3D.
requestAnimationFrame(() => setTimeout(launchScene));
