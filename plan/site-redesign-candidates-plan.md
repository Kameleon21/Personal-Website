# Site redesign: three candidates

Goal: a visitor learns who Kamil is, what he does, his background and current work, and how to
reach him, without hunting. It should also look like nobody else's site.

Rule for every candidate: name, role, place and an email link are on the first screen, in plain
words, before anyone has to interact with anything.

Already used, so ruled out: system-design diagram, draggable whiteboard, terminal theme, keyboard
prism. Ruled out as too common: isometric desk/room, drive-around world, campsite, transit-map CV,
black background with one neon accent.

## 1. The harbour (most ambitious)

A small 3D harbour on Ireland's south-east coast. Each section is a building or a boat.

- Grounded in: Waterford, painted terraces, the black-banded lighthouse at the harbour mouth.
- Yellow house = about, round tower = background, boats = projects, bookshop = writing,
  lighthouse = contact.
- The sky follows the sun's real height over Waterford right now. A slider lets visitors move time.
- Colour: painted-shopfront colours against sea and sky. Type: Overlock (hand-painted signage).
- Risk: 3D weight (Three.js), and content is one click away. Answer: labels always visible, a normal
  text menu, and a "plain page" view of the same content.

## 2. The pop-up book (most hand-made)

A paper pop-up book with five spreads. Turning a page folds one scene down and stands the next up.

- Grounded in: reading (Kamil built Oku) and wycinanki, Polish layered paper-cut art.
- Colour: poppy red table; cut paper in black, cobalt, sunflower, pink and leaf green.
- Type: Poltawski Nowy, a revival of a typeface drawn in 1920s Poland for Polish text.
- CSS 3D and SVG only, no 3D library.
- Risk: every new section needs its own illustration.

## 3. How long have you got? (clearest)

The visitor picks 5 seconds, 20 seconds, 1 minute or everything, and the page rewrites itself to fit.
New words slot in between the ones already there. Short versions are huge type; long ones are calm.

- Grounded in: the pace forecast in Oku, plus how recruiters actually read.
- Colour: loud when short (orange, lilac), quiet when long (pale blue, white).
- Type: Literata, designed for long reading on screens, used at every size.
- Little JavaScript and no 3D, so it is the easiest to maintain.
- Risk: rests entirely on the writing.

## Next

Prototypes: https://claude.ai/artifact/TifadC1NFe1PEA4MEoANmM (all three also laid out for phones)

- [x] Kamil picks one: **the harbour** (23 December 2026)
- [x] Prototype: every boat is clickable and opens its own project at the side
- [x] Prototype: still picture first, 3D fades in, quality steps down on slow devices
- [ ] Try it on a real mid-range Android phone and an older iPhone
- [x] Check copy and facts against the old site
- [x] Build in Astro using src/data and src/lib/profile.ts, keep blog, RSS, SEO and the contact form

## Harbour: rules to keep when building it for real

- The page works without the 3D. Menu, panels and projects are normal HTML; the scene only listens.
- A still picture (day, dusk or night, tall or wide) shows first and stays if there is no graphics
  chip, data saver is on, the 3D library fails, or the frame rate is hopeless.
- Bake everything that never moves into a few large meshes (564 draw calls became 56).
- Budget: about 140 KB of Three.js, 25 KB of our code and one still of 60 to 110 KB, compressed.
- Blog posts stay as normal pages at their current addresses.
- Projects and boats stay in step: each project in `work.json` has a mooring in `src/lib/moorings.ts`,
  and a test fails when one is missing.

## Blog and 404

- The blog uses the harbour's lettering and colours. The list opens with the bookshop in the current light.
- Posts have no picture and no 3D, so they stay quick to open and calm to read.
- The 404 page keeps its cut-cable joke, in the new colours.
