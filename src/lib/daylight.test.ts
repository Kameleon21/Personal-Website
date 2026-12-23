import { describe, expect, test } from 'bun:test';
import { irishMinutes, lightAt, sunAt } from './daylight';

const midwinter = new Date('2026-12-21T12:00:00Z');
const midsummer = new Date('2026-06-21T12:00:00Z');
const at = (hour: number, minute = 0) => hour * 60 + minute;

describe('irishMinutes', () => {
  test('follows Irish clocks, summer time included', () => {
    expect(irishMinutes(new Date('2026-12-21T09:05:00Z'))).toBe(at(9, 5));
    expect(irishMinutes(new Date('2026-06-21T09:05:00Z'))).toBe(at(10, 5));
    expect(irishMinutes(new Date('2026-12-21T00:00:00Z'))).toBe(0);
  });
});

describe('sunAt', () => {
  test('the noon sun is low in winter and high in summer', () => {
    expect(sunAt(at(12, 28), midwinter).altitude).toBeCloseTo(14.3, 0);
    expect(sunAt(at(13, 28), midsummer).altitude).toBeCloseTo(61.2, 0);
  });
  test('sunrise and sunset land within a quarter of an hour of the real ones', () => {
    // Roughly 08:38 and 16:11 at midwinter, 05:07 and 21:46 at midsummer.
    // Air bends light at the horizon, so at sunrise the sun is really 0.8 degrees below it.
    for (const [day, rise, set] of [
      [midwinter, at(8, 38), at(16, 11)],
      [midsummer, at(5, 7), at(21, 46)],
    ] as const) {
      expect(sunAt(rise - 15, day).altitude).toBeLessThan(-0.8);
      expect(sunAt(rise + 15, day).altitude).toBeGreaterThan(-0.8);
      expect(sunAt(set - 15, day).altitude).toBeGreaterThan(-0.8);
      expect(sunAt(set + 15, day).altitude).toBeLessThan(-0.8);
    }
  });
  test('the hour angle is negative before noon and positive after', () => {
    expect(sunAt(at(9), midwinter).hourAngle).toBeLessThan(0);
    expect(sunAt(at(15), midwinter).hourAngle).toBeGreaterThan(0);
  });
});

describe('lightAt', () => {
  test('day above the horizon, then dusk, then night', () => {
    expect(lightAt(12)).toBe('day');
    expect(lightAt(-3)).toBe('dusk');
    expect(lightAt(-20)).toBe('night');
  });
});
