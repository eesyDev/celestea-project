// Поиск по соннику: «приснилась мутная вода» должно найти воду
const STOP = new Set('и в во на с со к ко о у за от до по из мне меня мной я ты он она они мы мой моя мое мои чему снится снилось снился снилась снились приснилась приснился приснилось приснились сон сне сны что если когда как бы был была было это не много большой большая'.split(' '));
export const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9\s-]/g, ' ').trim();
const END = /(иями|ями|ами|ого|его|ому|ему|ыми|ими|ах|ях|ов|ев|ей|ой|ий|ый|ая|яя|ое|ее|ые|ие|ую|юю|ых|их|ым|им|ом|ем|ью|ья|ию|ия|а|я|о|е|и|ы|у|ю|ь|й)$/;
// Отрезаем окончание, если от слова остаётся хотя бы три буквы
const stem = (w: string) => { const s = w.replace(END, ''); return s.length >= 3 ? s : w; };
export const tokens = (q: string) => norm(q).split(/[\s-]+/).filter((w) => w.length > 1 && !STOP.has(w));

/** 0 — не подходит; чем больше, тем точнее */
export function score(q: string, name: string, words: string): number {
  const ts = tokens(q);
  if (!ts.length) return 0;
  const n = tokens(name), w = tokens(words);
  let sum = 0;
  for (const t of ts) {
    const s = stem(t);
    const near = (x: string) => {
      const y = stem(x);
      if (y === s) return true;
      const [short, long] = y.length < s.length ? [y, s] : [s, y];
      return short.length >= 5 && long.startsWith(short) && long.length - short.length <= 4;
    };
    if (n.includes(t)) sum += 6;
    else if (n.some(near)) sum += 4;
    else if (w.includes(t)) sum += 3;
    else if (w.some(near)) sum += 2;
  }
  return sum;
}
