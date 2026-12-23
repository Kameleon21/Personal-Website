import { expect, test } from 'bun:test';
import work from '../data/work.json';
import { hullOf, MOORINGS } from './moorings';

test('every project has a boat, and every boat has a project', () => {
  expect(Object.keys(MOORINGS).sort()).toEqual(work.projects.map((project) => project.id).sort());
});

test('a project without a boat still gets a colour', () => {
  expect(hullOf('oku')).toBe('#c8372d');
  expect(hullOf('not-moored-yet')).toMatch(/^#[0-9a-f]{6}$/);
});
