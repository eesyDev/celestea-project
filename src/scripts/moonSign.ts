import { moonState } from './moon';

export const YEAR_FROM = 1930;
export const YEAR_TO = 2035;

/** Момент смены знака Луны внутри отрезка (не длиннее суток) или null */
export function moonChange(from: number, to: number): number | null {
  const first = moonState(from).sign;
  if (moonState(to).sign === first) return null;
  let [a, b] = [from, to];
  while (b - a > 1000) {
    const mid = (a + b) / 2;
    if (moonState(mid).sign === first) a = mid; else b = mid;
  }
  return b;
}
