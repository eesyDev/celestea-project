// Пересчитывает src/data/venusEphemeris.json. Нужен только для обновления данных:
//   npm i --no-save astronomy-engine && node scripts/generate-venus.mjs
// Геоцентрическая видимая долгота Венеры, тропический зодиак, время UTC.
import * as A from 'astronomy-engine';
import { writeFileSync } from 'node:fs';

const FROM = 1930, TO = 2035, H = 36e5;
const wrap = (x) => ((x + 540) % 360) - 180;
const lon = (ms) => A.Ecliptic(A.GeoVector('Venus', A.MakeTime(new Date(ms)), true)).elon;
const speed = (ms) => wrap(lon(ms + 3 * H) - lon(ms - 3 * H));
const bisect = (f, a, b) => {
  const neg = f(a) < 0;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((f(m) < 0) === neg) a = m; else b = m; }
  return Math.round((a + b) / 2 / 6e4);
};
const t0 = Date.UTC(FROM, 0, 1), end = Date.UTC(TO + 1, 0, 1), step = 12 * H;
const ingresses = [], stations = [];
let last = t0 / 6e4, lastS = t0 / 6e4, p = lon(t0), ps = speed(t0);
if (ps < 0) throw new Error('Начало диапазона попало на ретроград');
const startSign = Math.floor(p / 30);
for (let t = t0; t < end; t += step) {
  const q = lon(t + step), qs = speed(t + step);
  if (Math.floor(p / 30) !== Math.floor(q / 30)) {
    const up = wrap(q - p) > 0, edge = Math.floor((up ? q : p) / 30) * 30;
    const x = bisect((m) => wrap(lon(m) - edge), t, t + step);
    ingresses.push((up ? 1 : -1) * (x - last)); last = x;
  }
  if ((ps < 0) !== (qs < 0)) { const x = bisect(speed, t, t + step); stations.push(x - lastS); lastS = x; }
  p = q; ps = qs;
}
// ingresses: минуты от предыдущего перехода; минус = Венера вернулась в предыдущий знак
// stations: минуты между разворотами (ретроградный, прямой, ретроградный…)
writeFileSync('src/data/venusEphemeris.json', JSON.stringify({ from: FROM, to: TO, startSign, ingresses, stations }) + '\n');
console.log(ingresses.length, stations.length);
