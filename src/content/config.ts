import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';
import { resolve } from 'node:path';
import { missingMedia } from '../lib/projects';

const blogCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.date(),
    author: z.string(),
    image: z.string().optional(),
    tags: z.array(z.string()).default([]),
  }),
});

const PUBLIC_MEDIA = resolve('public/media');

const demo = z.object({
  src: z.string().superRefine((src, ctx) => {
    const missing = missingMedia(src, PUBLIC_MEDIA);
    if (missing.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `missing in public/media: ${missing.join(', ')}` });
    }
  }),
  /** What the recording shows, for people who can't see it. */
  alt: z.string(),
});

// Projects render newest first, in file order; `order` keeps that explicit
// because collection order is not guaranteed.
const projectsCollection = defineCollection({
  loader: file('src/data/work.json', {
    parser: (text) =>
      JSON.parse(text).projects.map((project: { id: string }, order: number) => ({ order, ...project })),
  }),
  schema: z.object({
    order: z.number(),
    name: z.string(),
    /** `Open source, Go` */
    kind: z.string(),
    /** One sentence: what it does. */
    line: z.string(),
    text: z.string(),
    tags: z.array(z.string()),
    demo: demo.optional(),
    /** The first link is the main button. */
    links: z.array(z.object({ label: z.string(), href: z.string().url() })).min(1),
  }),
});

export const collections = {
  'blog': blogCollection,
  'projects': projectsCollection,
};
