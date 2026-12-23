# Kamil Rogozinski's website

A small 3D harbour on Ireland's south-east coast. Each building is a section and each boat is a project.
Live at <https://kameleon21.github.io/Personal-Website/>.

## How the home page works

- **It is ordinary HTML first.** `src/pages/index.astro` renders every section. Without scripts, or after pressing
  "Read as a plain page", it is a normal scrolling page.
- **The address decides what is open.** `#oku` opens Oku's panel, so the Back button and shared links work.
  `src/scripts/harbour/page.ts` does this.
- **The 3D is an extra.** `scene.ts` loads after the page has painted. If there is no graphics chip, data saver is on, or
  the scene fails, a still picture of the harbour stays and everything else works the same.
- **The light is real.** `src/lib/daylight.ts` works out how high the sun is over Waterford.

## Common changes

| To change | Edit |
| --- | --- |
| Projects | `src/data/work.json`, then give the new boat a place in `src/lib/moorings.ts` (a test reminds you) |
| Jobs and education | `src/data/career.ts` |
| Name, links, introduction, skills | `src/lib/profile.ts` |
| Recordings of projects | `public/media/<name>.webm`, `.mp4` and `-poster.jpg` |
| Boats, houses and hills | `src/scripts/harbour/world.ts` |

Write a blog post with `bun run new-post`. Posts are Markdown files in `src/content/blog`.

## Running it

Needs [Bun](https://bun.sh).

```bash
bun install
bun run dev      # http://localhost:4321/Personal-Website/
bun test
bun run build
```

Every pull request is tested and built. Merging to `Master` deploys to GitHub Pages
(`.github/workflows/deploy.yml`).
