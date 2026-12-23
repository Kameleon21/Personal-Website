/**
 * Profile facts shared by the harbour and the 404 page. Anything that follows
 * from other data (the version, the project count) is derived here rather
 * than written into the markup.
 */

export const profile = {
  name: 'Kamil Rogozinski',
  email: 'kamilrogozinski29@gmail.com',
  github: 'https://github.com/Kameleon21',
  linkedin: 'https://www.linkedin.com/in/kamil-rogozinski/',
  intro:
    'Software engineer in Waterford, Ireland. I build services and web apps at Citi in Dublin, and my own tools and apps in my own time.',
  /** Start of the current role; the "version" on the 404 page is this date. */
  roleSince: { year: 2025, month: 9 },
  stack: [
    'Java',
    'Spring Boot',
    'Go',
    'TypeScript',
    'JavaScript',
    'Angular',
    'Python',
    'MySQL',
    'REST APIs',
    'Docker',
    'OpenShift',
    'Git',
    'CI/CD',
  ],
} as const;

/** `v25.9`: the current role's start, as a release version. */
export const version = `v${profile.roleSince.year % 100}.${profile.roleSince.month}`;

/** The 404 page's projects node: `5 deployments`. */
export function deploymentsLine(projects: readonly unknown[]): string {
  return `${projects.length} ${projects.length === 1 ? 'deployment' : 'deployments'}`;
}
