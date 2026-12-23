import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, withBase } from './routes';

/**
 * Project demos: a looping screen recording in the project's panel.
 *
 * Every demo `src` maps to three files in `public/media`: a webm, an mp4
 * fallback and a poster frame. The content schema checks they exist, so a
 * missing recording fails the build instead of shipping a broken panel.
 */

export const MEDIA_DIR = 'media';

/** File names for a demo's recording, relative to the media directory. */
export function mediaFiles(src: string) {
  return {
    webm: `${src}.webm`,
    mp4: `${src}.mp4`,
    poster: `${src}-poster.jpg`,
  };
}

/** Public URLs for a demo's recording under the site base. */
export function mediaPaths(src: string, base = BASE) {
  const files = mediaFiles(src);
  return {
    webm: withBase(`/${MEDIA_DIR}/${files.webm}`, base),
    mp4: withBase(`/${MEDIA_DIR}/${files.mp4}`, base),
    poster: withBase(`/${MEDIA_DIR}/${files.poster}`, base),
  };
}

/** Media files for `src` that are missing from `mediaDir` (e.g. `public/media`). */
export function missingMedia(src: string, mediaDir: string): string[] {
  return Object.values(mediaFiles(src)).filter((file) => !existsSync(join(mediaDir, file)));
}
