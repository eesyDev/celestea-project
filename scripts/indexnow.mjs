// Сообщает Яндексу и Bing о страницах сайта (IndexNow). Запускать после выкладки.
// node scripts/indexnow.mjs            все адреса из карты сайта
// node scripts/indexnow.mjs /mars/ …   только указанные
// --dry                                показать, ничего не отправляя
const SITE = 'https://celestea.xyz';
const KEY = '327c34c616094a50acea9006eec31a76'; // открытый ключ, лежит в public/
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const paths = args.filter((a) => !a.startsWith('--'));

const text = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.text();
};
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

if ((await text(`${SITE}/${KEY}.txt`)).trim() !== KEY) throw new Error('Файл с ключом на сайте не совпадает');

const urlList = paths.length
  ? paths.map((p) => new URL(p, SITE).href)
  : [...new Set((await Promise.all(locs(await text(`${SITE}/sitemap-index.xml`)).map(text))).flatMap(locs))];
if (!urlList.length || urlList.some((u) => !u.startsWith(SITE + '/'))) throw new Error('Проверьте список адресов');
console.log(`Адресов: ${urlList.length}`);

if (!dry) {
  const body = JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList });
  await Promise.all(['https://yandex.com/indexnow', 'https://www.bing.com/indexnow'].map(async (to) => {
    const r = await fetch(to, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body });
    console.log(to, r.status, (await r.text()).slice(0, 200));
    if (!r.ok) process.exitCode = 1;
  }));
}
