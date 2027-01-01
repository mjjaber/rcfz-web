/** Link preview pictures (public/og/*.jpg, public/og.png) and the front page stand-ins. Run with the site up: npm run dev, then npm run og [slugs]. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), sharp = require('sharp');
const root = path.join(__dirname, '..'), out = path.join(root, 'public/og'), base = process.env.SITE || 'http://localhost:4321', only = process.argv[2]?.split(',');
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), light = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 105; };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const list = JSON.parse(fs.readFileSync(path.join(root, 'src/data/products.json'), 'utf8')).filter(p => !only || only.includes(p.slug)); let i = 0;
  if (!only) for (const [file, url, sel, prep] of [['hero', '/', '.hero', null], ['jump', '/', '.jump', 'mid']]) {
    const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.25 }); await p.goto(base + url); await p.addStyleTag({ content: 'header,.hero .copy,.hero .tx,.hero .say,.hero [data-tx],.jump .hud,astro-dev-toolbar{display:none!important}' }); await p.waitForTimeout(3500);
    if (prep) { await p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * .5, behavior: 'instant' }); }, sel); await p.waitForTimeout(4000); }
    await p.evaluate(s => { const c = document.querySelector(s + ' canvas'); document.body.append(c); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;opacity:1'; }, sel); await p.waitForTimeout(prep ? 60 : 400); const png = await p.screenshot(); await sharp(png).webp({ quality: 80 }).toFile(path.join(root, `public/${file}.webp`)); if (file === 'hero') await sharp(png).resize(1200, 630, { fit: 'cover' }).png({ palette: true, quality: 90 }).toFile(path.join(root, 'public/og.png')); await p.close();
  }
  await Promise.all(Array.from({ length: 4 }, async () => {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(base + '/404/');
    while (i < list.length) {
      const q = list[i++], tile = await p.evaluate(async s => { const d = new DOMParser().parseFromString(await (await fetch(`/p/${s}/`)).text(), 'text/html'); return d.querySelector('.viewer')?.getAttribute('style')?.match(/#[0-9a-f]{6}/i)?.[0]; }, q.slug) || '#ffc21a';
      await p.evaluate(h => { document.body.innerHTML = h; }, `<div style="position:fixed;inset:0;background:${tile};color:${light(tile) ? '#0c1a36' : '#fff'};overflow:hidden"><img src="/renders/${q.slug}.webp" style="position:absolute;right:-26px;top:38px;width:740px;height:auto"><div style="position:absolute;left:52px;bottom:48px;width:520px"><div style="font:900 ${Math.max(...q.name.split(' ').map(w => w.length)) > 9 || q.name.length > 24 ? 50 : 62}px/.96 var(--display);font-stretch:108%">${esc(q.name)}</div><div style="font:650 30px/1.2 var(--body);margin-top:18px">${esc(q.brand)} at RC Fly Design</div></div></div>`);
      await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(m => m.decode())])); fs.writeFileSync(path.join(out, `${q.slug}.jpg`), await p.screenshot({ type: 'jpeg', quality: 80 }));
    }
  })); await b.close(); console.log(`${list.length} link pictures`);
})();
