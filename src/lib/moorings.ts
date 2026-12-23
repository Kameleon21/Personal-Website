/**
 * Where each project's boat sits in the harbour, keyed by project id in
 * `src/data/work.json`. A project without a mooring still gets its panel and
 * its place in the list; a test fails so the boat isn't forgotten.
 */

export type Mooring = {
  /** Hull colour, also used beside the project's name in the list. */
  hull: string;
  /** Left to right along the quay. */
  x: number;
  /** Out from the quay towards the viewer. */
  z: number;
  /** Radians. */
  turn: number;
  length: number;
  /** How high the name sign floats: just above the boat's tallest part. */
  signHeight: number;
};

export const MOORINGS: Record<string, Mooring> = {
  tokenlens: { hull: '#1f6f63', x: -13.4, z: 4.1, turn: 0.16, length: 4.6, signHeight: 4 },
  oku: { hull: '#c8372d', x: -7.6, z: 6.3, turn: -0.12, length: 3.9, signHeight: 5.6 },
  tramly: { hull: '#5a3d86', x: -1.4, z: 4.4, turn: 0.1, length: 5.1, signHeight: 3.5 },
  firstdevjob: { hull: '#2c6e8f', x: 7.6, z: 5.9, turn: -0.22, length: 3.4, signHeight: 1.9 },
  'ce-equipment': { hull: '#23303a', x: 10.6, z: 1.6, turn: 0.42, length: 4.8, signHeight: 3.5 },
};

const UNMOORED_HULL = '#4d6070';

export function hullOf(projectId: string): string {
  return MOORINGS[projectId]?.hull ?? UNMOORED_HULL;
}
