import raw from '../data/birthCities.json';

export const YEAR_FROM = 1930;
export const YEAR_TO = 2035;
export const MIN = 60000;
const DAY = 86400000;
const R = Math.PI / 180;
const norm360 = (a: number) => ((a % 360) + 360) % 360;

export interface City { name: string; label: string; zone: string; lat: number; lon: number; alias: string[] }

export const cities: City[] = raw.rows.split('\n').map((row) => {
  const [name, label, zone, lat, lon, alias] = row.split('|');
  return { name, label: raw.labels[+label], zone: raw.zones[+zone], lat: +lat, lon: +lon, alias: alias ? alias.split(',') : [] };
});

export const plain = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9]/g, '');
const keys = cities.map((c) => [c.name, ...c.alias].map(plain));

/** Города по началу названия, старые имена тоже находятся. Крупные идут первыми */
export function findCities(query: string, limit = 8): City[] {
  const q = plain(query);
  if (!q) return [];
  const exact: City[] = [], start: City[] = [];
  keys.forEach((k, i) => {
    if (k.includes(q)) exact.push(cities[i]);
    else if (k.some((n) => n.startsWith(q))) start.push(cities[i]);
  });
  return [...exact, ...start].slice(0, limit);
}

/** Градус эклиптики, который восходит на востоке */
export function ascendant(ms: number, lat: number, lon: number): number {
  const d = ms / DAY + 2440587.5 - 2451545;
  const T = d / 36525;
  const ramc = norm360(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T + lon) * R;
  const eps = (23.4392911 - 0.0130042 * T) * R;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat * R) * Math.sin(eps))) / R;
  const mc = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) / R;
  // За полярным кругом точка может оказаться с другой стороны от зенита: тогда, как в Swiss Ephemeris, берём противоположную
  return norm360(norm360(asc - mc) > 180 ? asc + 180 : asc);
}

const formats = new Map<string, Intl.DateTimeFormat>();
/** Сдвиг местного времени от UTC в миллисекундах на этот момент, с учётом истории часового пояса */
export function zoneOffset(ms: number, zone: string): number {
  let f = formats.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    formats.set(zone, f);
  }
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(ms)) p[x.type] = Number(x.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

/**
 * Местное время → момент UTC. Обычно один ответ. Два, если стрелки переводили назад и этот час был дважды.
 * Если час пропал при переводе вперёд, берём сдвиг, который действовал до перевода.
 */
export function toUtc(local: number, zone: string): number[] {
  const offsets = [...new Set([zoneOffset(local - DAY, zone), zoneOffset(local + DAY, zone)])];
  const found = offsets.map((o) => local - o).filter((t) => zoneOffset(t, zone) === local - t);
  return found.length ? found.sort((a, b) => a - b) : [local - offsets[0]];
}

const signAt = (t: number, c: City) => Math.floor(ascendant(t, c.lat, c.lon) / 30);

function edge(a: number, b: number, c: City): number {
  const s = signAt(a, c);
  while (b - a > 1000) { const m = (a + b) / 2; if (signAt(m, c) === s) a = m; else b = m; }
  return b;
}

/** Когда этот знак начал и закончил восходить */
export function signWindow(t: number, c: City): { from: number; to: number } {
  const s = signAt(t, c);
  let a = t, b = t;
  while (signAt(a - MIN, c) === s && t - a < DAY) a -= MIN;
  while (signAt(b + MIN, c) === s && b - t < DAY) b += MIN;
  return { from: edge(a - MIN, a, c), to: edge(b, b + MIN, c) };
}

/** Все асценденты за отрезок времени */
export function signsBetween(from: number, to: number, c: City): { sign: number; from: number; to: number }[] {
  const out = [{ sign: signAt(from, c), from, to }];
  for (let t = from; t < to; t += MIN) {
    const next = Math.min(t + MIN, to);
    const s = signAt(next, c);
    if (s === out[out.length - 1].sign) continue;
    const at = edge(t, next, c);
    out[out.length - 1].to = at;
    out.push({ sign: s, from: at, to });
  }
  return out;
}
