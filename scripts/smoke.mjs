/**
 * DOM smoke tests against the running harness.
 *
 *   npm run dev   (another terminal)   ->   npm run smoke
 *
 * Asserts on rendered markup, not status codes: LiquidJS fails silently and
 * returns a 200 page with whole sections missing.
 */
import * as CAT from '../data/catalog.mjs';
import fs from 'node:fs';
const PHOTOS = JSON.parse(fs.readFileSync(new URL('../data/images.json', import.meta.url), 'utf8'));

const BASE = process.env.BASE || 'http://localhost:3820';
let pass = 0;
const fails = [];
const count = (html, re) => (html.match(re) || []).length;
const gte = (n) => (g) => g >= n;
function check(label, got, want) {
  const ok = typeof want === 'function' ? want(got) : got === want;
  if (ok) pass++; else fails.push(`${label}: got ${got}${typeof want === 'function' ? '' : `, want ${want}`}`);
}
async function get(p, status = 200) {
  const r = await fetch(BASE + p);
  check(`${p} HTTP`, r.status, status);
  return r.text();
}
function chrome(html, where, { catbar = 1 } = {}) {
  check(`${where} no render error`, count(html, /Render error/g), 0);
  /* theme.js sits in <head> and must not run before the body exists (live store bug, 26 Nov 2026) */
  check(`${where} theme.js deferred`, count(html, /<script src="[^"]*theme\.js[^"]*" defer><\/script>/g), 1);
  check(`${where} no blocking theme.js`, count(html, /<script src="[^"]*theme\.js[^"]*" type="text\/javascript">/g), 0);
  check(`${where} no raw liquid`, count(html, /\{%|\{\{ /g), 0);
  check(`${where} no missing section`, count(html, /section .+ missing/g), 0);
  check(`${where} no NaN/undefined`, count(html, />[^<]*(NaN|undefined|\[object Object\])[^<]*</g), 0);
  check(`${where} announcement`, count(html, /class="ann__msg/g), 3);
  check(`${where} combo link in header`, count(html, /class="nav__link nav__link--offer"/g), 1);
  check(`${where} header`, count(html, /class="hdr"/g), 1);
  check(`${where} mega columns`, count(html, /class="mega__col/g), 4);
  check(`${where} concern links`, count(html, /class="mega__concern"/g), 6);
  check(`${where} sticky category bar`, count(html, /data-catbar/g), catbar);
  check(`${where} sticky category items`, count(html, /class="catbar__i/g), catbar ? 13 : 0);
  check(`${where} footer`, count(html, /class="ftr"/g), 1);
  check(`${where} no old serif`, count(html, /Bodoni/g), 0);
  check(`${where} cart drawer`, count(html, /data-panel="cart"/g), 1);
  check(`${where} search overlay`, count(html, /data-panel="search"/g), 1);
  check(`${where} mobile nav`, count(html, /data-panel="nav"/g), 1);
  check(`${where} real phone`, count(html, /\+91 70185 32162/g), gte(1));
  check(`${where} mega feature`, count(html, /class="mega__feature"/g), 1);
  check(`${where} cart upsell items`, count(html, /data-ups-item=/g), gte(3));
  check(`${where} quick view modal`, count(html, /data-panel="quickview"/g), 1);
  check(`${where} images have alt`, count(html, /<img (?![^>]*alt=)/g), 0);
  check(`${where} no invented reviews`, count(html, /Emily Watson|Daniel Brooks|Sarah Bennett/g), 0);
}

/* Shopify rejects a whole section (and every page using it) when a url setting
   defaults to anything but /collections or /collections/all; the harness would not */
function lintSchemas() {
  const dir = new URL('../theme/sections/', import.meta.url);
  for (const f of fs.readdirSync(dir)) {
    const src = fs.readFileSync(new URL(f, dir), 'utf8');
    const m = src.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
    if (!m) continue;
    let schema;
    try { schema = JSON.parse(m[1]); } catch (e) { check(`${f} schema JSON`, e.message, 'valid'); continue; }
    const all = [...(schema.settings || []), ...(schema.blocks || []).flatMap((b) => b.settings || [])];
    for (const st of all) if (st.type === 'url' && st.default !== undefined) check(`${f} url default ${st.id}`, ['/collections', '/collections/all'].includes(st.default), true);
    check(`${f} schema parses`, true, true);
  }
}

const run = async () => {
  lintSchemas();
  const home = await get('/');
  chrome(home, 'home');
  check('home hero banners', count(home, /class="hero__slide"/g), 3);
  check('home hero in card mode (phone artwork only)', count(home, /class="hero hero--cards"/g), 1);
  check('home hero banner images', count(home, /src="\/media\/_banners\/femzou-banner-mobile-[123]\.jpg"/g), 3);
  check('home phone hero slots', count(home, /slot--hero slot--phone/g), 3);
  check('home dots', count(home, /class="hero__dot[ "]/g), 3);
  check('home circles', count(home, /class="circle"/g), 6);
  check('home tabs', count(home, /class="tab[ "]/g), 3);
  check('home concerns', count(home, /class="concern"/g), 6);
  check('home ingredients', count(home, /class="ing"/g), 4);
  check('home routine steps', count(home, /class="rstep"/g), 3);
  check('home routine add-all', count(home, /data-add-many="\d+,\d+,\d+,"/g), 1);
  check('home typed headline', count(home, /data-type>Beauty\. Science\. Confidence\.</g), 1);
  check('home statement rule', count(home, /class="statement__rule"/g), 1);
  check('home spotlights', count(home, /class="sec spot/g), 2);
  check('home spotlight photos', count(home, /data-spot-src="\/media\//g), gte(8));
  check('home splits (Professional + OceanDerMX)', count(home, /class="split__h"/g), 2);
  check('home combo strip', count(home, /class="combo-home__card"/g), 2);
  check('home combo strip links', count(home, /href="\/pages\/offers\?pick=[35]"/g), 2);
  check('home Professional circle has the salon icon', count(home, /class="circle"[^>]*>\s*<div class="slot slot--icon slot--circle"/g), 1);
  check('home spotlight is Glutathione', count(home, /class="spot__h">Glutathione Foaming Facewash</g), 1);
  check('home routine steps use photographed products', count(home, /class="rstep"[\s\S]{0,400}?<img /g), 3);
  check('home articles', count(home, /class="art"/g), 3);
  check('home trust', count(home, /class="trust__i"/g), 5);
  check('home cards', count(home, /class="pc[ "]/g), gte(24));
  check('home has no size-label placeholders', count(home, /class="ph__l"/g), 0);
  check('home empty promo banners hidden', count(home, /class="wrap duo"/g), 0);

  /* selling price = MRP - 30%, ending in 9 */
  for (const p of CAT.products) check(`${p.handle} price rule`, p.price === CAT.sellingPrice(p.mrp) && p.price % 10 === 9 && p.price < p.mrp, true);

  for (const p of CAT.products) {
    const html = await get(`/products/${p.handle}`);
    const w = p.handle;
    chrome(html, w);
    check(`${w} title`, count(html, /class="pdp__title"/g), 1);
    check(`${w} name`, html.includes(p.title.replace(/&/g, '&')) || html.includes(p.title.replace(/&/g, '&amp;')), true);
    const shots = PHOTOS[p.handle] ? PHOTOS[p.handle].length : 1;
    check(`${w} gallery slots`, count(html, /class="pdp__shot/g), shots);
    check(`${w} thumbs`, count(html, /class="thumb/g), shots);
    check(`${w} zoomable photos`, count(html, /data-full="\/media\//g), PHOTOS[p.handle] ? shots : 0);
    check(`${w} recently viewed`, count(html, /data-recent hidden/g), 1);
    const qv = await (await fetch(`${BASE}/products/${p.handle}?section_id=quick-view`)).text();
    check(`${w} quick view section`, count(qv, /data-qv/g) >= 1 && !qv.includes('<html'), true);
    const js = await (await fetch(`${BASE}/products/${p.handle}.js`)).json();
    check(`${w} product json`, js.handle === p.handle && js.price === p.price * 100, true);
    check(`${w} add form`, count(html, /class="buy"/g), 1);
    check(`${w} helps`, count(html, />Helps with</g), 1);
    check(`${w} ingredient chips`, count(html, /data-ing="/g), p.ingredients.length);
    check(`${w} routine steps`, count(html, /class="routine__step"/g), p.routine ? p.routine.length : 0);
    check(`${w} how-to steps`, count(html, /<ol class="steps">/g), 1);
    check(`${w} size pills`, count(html, /class="sizes__pill/g), 1 + (p.also ? p.also.length : 0));
    check(`${w} sticky bar`, count(html, /data-stickybuy/g), 1);
    check(`${w} related cards`, count(html, /class="rail__item"/g), gte(1));
    check(`${w} price`, html.includes(`₹${p.price.toLocaleString('en-IN')}`), true);
    check(`${w} combo strip`, count(html, /class="combo-strip"/g), p.combo ? 1 : 0);
  }

  const collections = ['all', 'face-care', 'hair-care', 'body-hygiene', 'professional', 'bestsellers', 'body-lotions', 'combo-offer', ...CAT.concerns.map((c) => c.handle)];
  for (const h of collections) {
    const html = await get(`/collections/${h}`);
    chrome(html, h);
    check(`${h} cards`, count(html, /class="pc[ "]/g), gte(2));
    check(`${h} sort`, count(html, /data-sort/g), 1);
    check(`${h} category tabs`, count(html, /class="coll__cat[ "]/g), 5);
  }
  const all = await get('/collections/all');
  check('all has every product', count(all, /class="pc[ "]/g), CAT.products.length);
  check('all hides the combo products', count(all, /href="\/products\/combo-any-/g), 0);
  check('all count excludes combos', all.includes(`data-filter-count>${CAT.products.length}<`), true);
  const pro = await get('/collections/professional');
  check('professional holds the salon packs and dandruff range', count(pro, /class="pc[ "]/g), CAT.products.filter((p) => p.pro).length);
  check('professional has 9 products', CAT.products.filter((p) => p.pro).length, 9);

  /* combo builder: /pages/offers and each combo's own page */
  const eligible = CAT.products.filter((p) => p.combo);
  for (const u of ['/pages/offers', '/products/combo-any-3', '/products/combo-any-5']) {
    const html = await get(u);
    chrome(html, u, { catbar: 0 });
    check(`${u} offer cards`, count(html, /class="ob-offer"/g), 2);
    check(`${u} pickable products`, count(html, /data-ob-item="/g), eligible.length);
    check(`${u} no salon packs`, ['de-tan-face-pack', 'hair-mask', 'conditioning-shampoo', 'sulphate-free-shampoo'].every((h) => !html.includes(`data-quickview="/products/${h}"`)), true);
    check(`${u} category tabs`, count(html, /data-ob-cat="/g), 4);
    check(`${u} tray`, count(html, /data-ob-tray/g), 1);
    const faq = html.slice(html.indexOf('class="ob__faq"'), html.indexOf('data-ob-tray'));
    check(`${u} questions`, count(faq, /<details/g), 5);
  }
  check('combo-any-5 page preselects its offer', (await get('/products/combo-any-5')).includes('data-ob-preselect="900101"'), true);
  /* tag combo-offer makes the eligible products findable by "combo"; the combo products themselves stay out */
  check('combo products are not in search', count(await get('/search?q=combo'), /href="\/products\/combo-any-/g), 0);

  for (const p of ['/pages/about', '/pages/contact', '/pages/faq', '/pages/shipping-policy', '/pages/refund-policy', '/blogs/skin-notes', `/blogs/skin-notes/${CAT.articles[0].handle}`, '/cart', '/search', '/search?q=keratin']) {
    chrome(await get(p), p);
  }
  chrome(await get('/nope', 404), '404');
  check('search finds OceanDerMX range', count(await get('/search?q=OceanDerMX'), /class="pc[ "]/g), gte(5));
  check('about columns', count(await get('/pages/about'), /class="trio__i"/g), 3);
  check('faq items', count(await get('/pages/faq'), /<details/g), gte(6));
  check('contact form', count(await get('/pages/contact'), /contact\[body\]/g), 1);

  /* cart API */
  await fetch(`${BASE}/cart/clear.js`, { method: 'POST' });
  const j = (u, b) => fetch(BASE + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json());
  const add = await j('/cart/add.js', { items: [{ id: 100001, quantity: 2 }] });
  check('cart add', add.items.length, 1);
  const c1 = await (await fetch(`${BASE}/cart.js`)).json();
  check('cart count', c1.item_count, 2);
  check('cart total', c1.total_price, CAT.products[0].price * 200);
  const c2 = await j('/cart/change.js', { line: 1, quantity: 0 });
  check('cart change', c2.item_count, 0);
  /* a combo goes in as one line; different picks make separate lines, as in Shopify */
  const pickA = { 'Pick 1': 'Rose Mist (100 ml)', 'Pick 2': 'Aloe Vera Gel (100 gm)', 'Pick 3': 'Cold Cream (50 gm)', _combo: 'Any 3' };
  const pickB = { ...pickA, 'Pick 3': 'Onion Hair Oil (100 ml)' };
  await j('/cart/add.js', { items: [{ id: 900001, quantity: 1, properties: pickA }] });
  await j('/cart/add.js', { items: [{ id: 900001, quantity: 1, properties: pickB }] });
  const c3 = await j('/cart/add.js', { items: [{ id: 900001, quantity: 1, properties: pickA }] }) && await (await fetch(`${BASE}/cart.js`)).json();
  check('combo lines split by picks', c3.items.length, 2);
  check('combo same picks stack', c3.items.find((i) => i.properties['Pick 3'] === 'Cold Cream (50 gm)').quantity, 2);
  check('combo price', c3.total_price, 3 * CAT.combos.find((c) => c.handle === 'combo-any-3').price * 100);
  await fetch(`${BASE}/cart/clear.js`, { method: 'POST' });
  const sug = await (await fetch(`${BASE}/search/suggest.json?q=vitamin`)).json();
  check('predictive products', sug.resources.results.products.length, gte(2));

  console.log(`\n  ${pass} passed, ${fails.length} failed`);
  if (fails.length) { console.log(fails.slice(0, 60).map((f) => `  x ${f}`).join('\n')); process.exit(1); }
};
run().catch((e) => { console.error(e); process.exit(1); });
