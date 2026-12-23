import { expect, test } from 'bun:test';
import { deploymentsLine, version } from './profile';

test('version comes from the current role start', () => {
  expect(version).toBe('v25.9');
});

test('the deployment count follows the list', () => {
  expect(deploymentsLine(['a', 'b'])).toBe('2 deployments');
  expect(deploymentsLine(['a'])).toBe('1 deployment');
});
