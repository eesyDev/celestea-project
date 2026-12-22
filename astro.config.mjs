// @ts-check
import { defineConfig } from 'astro/config';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

import tailwindcss from '@tailwindcss/vite';

import sitemap from '@astrojs/sitemap';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Build URL → lastmod map from blog post frontmatter
const blogDir = join(__dirname, 'src/content/blog');
const urlLastmod = {};
// Страницы, которых не должно быть в sitemap: noindex и редиректы
const sitemapExclude = new Set([
  'https://celestea.xyz/privacy/',
  'https://celestea.xyz/disclaimer/',
]);
const compatibility = JSON.parse(
  readFileSync(join(__dirname, 'src/data/compatibility.json'), 'utf-8')
);
for (const { sign1, sign2 } of compatibility) {
  if (sign1 !== sign2) {
    sitemapExclude.add(`https://celestea.xyz/compatibility/${sign2}-${sign1}/`);
  }
}
for (const file of readdirSync(blogDir).filter(f => f.endsWith('.md'))) {
  const content = readFileSync(join(blogDir, file), 'utf-8');
  const fm = content.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) continue;
  const slugMatch = fm[1].match(/^slug:\s*["']?([^"'\n]+)["']?$/m);
  const dateMatch = fm[1].match(/^updatedDate:\s*(\d{4}-\d{2}-\d{2})/m) ?? fm[1].match(/^pubDate:\s*(\d{4}-\d{2}-\d{2})/m);
  if (slugMatch && dateMatch) {
    const url = `https://celestea.xyz/blog/${slugMatch[1].trim()}/`;
    urlLastmod[url] = new Date(dateMatch[1]).toISOString();
    if (/^noindex:\s*true\s*$/m.test(fm[1])) sitemapExclude.add(url);
  }
}

// https://astro.build/config
export default defineConfig({
  site: 'https://celestea.xyz',
  trailingSlash: 'always',

  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [
    sitemap({
      filter: (page) => !sitemapExclude.has(page),
      serialize(item) {
        // Дату ставим только там, где она известна
        if (urlLastmod[item.url]) item.lastmod = urlLastmod[item.url];
        return item;
      }
    })
  ]
});