/**
 * Where the sun is over Waterford, so the harbour's sky matches the real one.
 * Pure functions of a time; the page and the 3D scene share them.
 */

const TIME_ZONE = 'Europe/Dublin';
const LATITUDE = 52.26;
/** Clocks run on Greenwich time, but the sun reaches Waterford, 7 degrees west, this much later. */
const MINUTES_BEHIND_GREENWICH = 28;

const RAD = Math.PI / 180;

/** Minutes past midnight on an Irish clock. */
export function irishMinutes(now: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return value('hour') * 60 + value('minute');
}

function isIrishSummerTime(now: Date): boolean {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' })
    .format(now)
    .includes('+01');
}

/**
 * The sun at `minutes` past midnight, Irish clock time, on the day of `now`.
 * `altitude` is degrees above the horizon; `hourAngle` is radians, negative
 * in the morning and positive in the afternoon.
 */
export function sunAt(minutes: number, now: Date): { altitude: number; hourAngle: number } {
  const dayOfYear = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86_400_000;
  const tilt = -23.44 * Math.cos(((dayOfYear + 10) / 365) * 2 * Math.PI) * RAD;
  const solarMinutes = minutes - (isIrishSummerTime(now) ? 60 : 0) - MINUTES_BEHIND_GREENWICH;
  const hourAngle = ((solarMinutes / 60 - 12) * Math.PI) / 12;
  const sine =
    Math.sin(LATITUDE * RAD) * Math.sin(tilt) + Math.cos(LATITUDE * RAD) * Math.cos(tilt) * Math.cos(hourAngle);
  return { altitude: Math.asin(sine) / RAD, hourAngle };
}

export type Light = 'day' | 'dusk' | 'night';

/** Which picture of the harbour fits, and so whether text on the sky is dark or light. */
export function lightAt(altitude: number): Light {
  if (altitude > 0) return 'day';
  return altitude > -9 ? 'dusk' : 'night';
}
