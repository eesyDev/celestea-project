// Знаки Солнца, Луны и Венеры на дату рождения (полдень по Москве) и сравнение двух карт
import { moonState } from './moon';
import { signAt } from './venus';
import { POINTS, WEIGHTS } from '../data/loveMatch';

const HOUR = 3600000;
const sunSign = (ms: number) => { const s = moonState(ms); return Math.floor((((s.moon - s.elongation) % 360) + 360) % 360 / 30); };

export interface Chart { sun: number; moon: number; venus: number; /** Что меняло знак в этот день */ unsure: ('sun' | 'moon' | 'venus')[] }
export function chart(y: number, m: number, d: number): Chart {
  const start = Date.UTC(y, m, d) - 3 * HOUR;
  const get = { sun: sunSign, moon: (t: number) => moonState(t).sign, venus: signAt };
  const keys = ['sun', 'moon', 'venus'] as const;
  const noon = start + 12 * HOUR;
  return {
    sun: get.sun(noon), moon: get.moon(noon), venus: get.venus(noon),
    unsure: keys.filter((k) => get[k](start) !== get[k](start + 24 * HOUR - 1)),
  };
}

export const distance = (a: number, b: number) => { const d = Math.abs(a - b) % 12; return Math.min(d, 12 - d); };

/** sunScore — оценка пары в любви от 1 до 5 из таблицы совместимости знаков */
export function match(a: Chart, b: Chart, sunScore: number) {
  const venus = distance(a.venus, b.venus);
  const moon = distance(a.moon, b.moon);
  const points = { venus: POINTS[venus] * 10, moon: POINTS[moon] * 10, sun: sunScore * 20 };
  const total = Math.round(points.venus * WEIGHTS.venus + points.moon * WEIGHTS.moon + points.sun * WEIGHTS.sun);
  return { venus, moon, points, total };
}
