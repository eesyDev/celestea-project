import data from '../data/venusEphemeris.json';

const MIN = 60000;
const t0 = Date.UTC(data.from, 0, 1);
export const YEAR_FROM = data.from;
export const YEAR_TO = data.to;

/** Переходы Венеры по знакам: момент (мс, UTC) и номер знака 0–11 */
export const ingresses: { t: number; sign: number }[] = [];
{
  let t = t0;
  let sign = data.startSign;
  for (const d of data.ingresses) {
    t += Math.abs(d) * MIN;
    sign = (sign + (d > 0 ? 1 : 11)) % 12;
    ingresses.push({ t, sign });
  }
}

/** Периоды ретроградной Венеры */
export const retrogrades: { from: number; to: number }[] = [];
{
  let t = t0;
  for (let i = 0; i + 1 < data.stations.length; i += 2) {
    const from = t + data.stations[i] * MIN;
    const to = from + data.stations[i + 1] * MIN;
    retrogrades.push({ from, to });
    t = to;
  }
}

export function signAt(ms: number): number {
  let lo = 0;
  let hi = ingresses.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ingresses[mid].t <= ms) lo = mid + 1;
    else hi = mid;
  }
  return lo === 0 ? data.startSign : ingresses[lo - 1].sign;
}

export const isRetrograde = (ms: number) => retrogrades.some((r) => ms >= r.from && ms < r.to);
