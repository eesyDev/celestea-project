// Средняя Чёрная Луна (средний апогей лунной орбиты), тропический зодиак.
// Формулы среднего перигея и узла: Ж. Меёс, «Астрономические алгоритмы»; наклон орбиты 5,145°.
const DAY = 86400000;
const RAD = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;
export const YEAR_FROM = 1920;
export const YEAR_TO = 2040;

export function lilithLongitude(ms: number): number {
  const T = (ms + 60000 - Date.UTC(2000, 0, 1, 12)) / DAY / 36525;
  const apogee = 263.3532465 + 4069.0137287 * T - 0.01032 * T * T - (T * T * T) / 80053;
  const node = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441;
  // Проекция наклонной орбиты на эклиптику
  const u = (apogee - node) * RAD;
  const onEcliptic = node + Math.atan2(Math.sin(u) * Math.cos(5.145 * RAD), Math.cos(u)) / RAD;
  return norm(onEcliptic - 0.00478 * Math.sin(node * RAD));
}
export const lilithSign = (ms: number) => Math.floor(lilithLongitude(ms) / 30);

/** Момент перехода Лилит в другой знак внутри отрезка, если он был */
export function lilithChange(from: number, to: number): number | null {
  const next = lilithSign(to);
  if (lilithSign(from) === next) return null;
  let [a, b] = [from, to];
  while (b - a > 30000) { const m = (a + b) / 2; if (lilithSign(m) === next) b = m; else a = m; }
  return b;
}
/** Все переходы по знакам за годы [from, to] */
export function lilithIngresses(from: number, to: number) {
  const list: { t: number; sign: number }[] = [];
  for (let t = Date.UTC(from, 0, 1); t < Date.UTC(to + 1, 0, 1); t += 5 * DAY) {
    const c = lilithChange(t, t + 5 * DAY);
    if (c !== null) list.push({ t: c, sign: lilithSign(t + 5 * DAY) });
  }
  return list;
}
