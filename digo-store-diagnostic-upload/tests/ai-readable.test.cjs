const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('the home page fallback links to every scene, so readers without scripts can reach them', () => {
  const html = read('public/scene-experience/index.html');
  const fallback = html.match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
  const slugs = [...read('lib/looks.ts').matchAll(/\{ slug: "([a-z0-9-]+)", title:/g)].map((match) => match[1]);
  assert.ok(slugs.length > 0);
  for (const slug of slugs) assert.ok(fallback.includes(`href="/looks/${slug}"`), `missing scene link: ${slug}`);
  assert.ok(fallback.includes('href="/shop"'));
});

test('private pages are kept out of crawler rules and the sitemap', () => {
  const site = read('lib/site.ts');
  for (const blocked of ['/admin', '/api/', '/checkout', '/saved']) assert.ok(site.includes(`"${blocked}"`));
  const sitemap = read('app/sitemap.ts');
  for (const blocked of ['/admin', '/checkout', '/saved']) assert.ok(!sitemap.includes(`"${blocked}"`));
});

test('product data for machines never carries the internal sourcing cost', () => {
  assert.ok(!read('lib/product-facts.ts').includes('supplier_price'));
  assert.ok(!read('app/llms.txt/route.ts').includes('supplier_price'));
});
