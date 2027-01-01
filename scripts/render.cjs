/**
 * Renders every catalog product from its 3D model: a still, a hover strip and (planes) a to-scale top view.
 *   node scripts/render.cjs            all products
 *   node scripts/render.cjs slug,slug  just these
 * Needs Playwright with Chromium. Output lands in public/renders and is committed.
 */
const { chromium } = require('playwright'); const sharp = require('sharp'); const fs = require('fs'); const path = require('path'); const { spawn } = require('child_process');
const root = path.join(__dirname, '..'), out = path.join(root, 'public/renders'), only = process.argv[2]?.split(',');
const all = JSON.parse(fs.readFileSync(path.join(root, 'src/data/products.json'))), list = all.filter(p => !only || only.includes(p.slug)); fs.mkdirSync(out, { recursive: true });
const buf = u => Buffer.from(u.split(',')[1], 'base64'), FRAMES = 9, FW = 480, FH = 360;
(async () => {
  let server; const up = () => fetch('http://localhost:5199/').then(r => r.ok, () => false);
  if (!(await up())) { server = spawn('npx', ['vite', '--config', 'studio/vite.config.ts'], { cwd: root, stdio: 'ignore', detached: true }); for (let i = 0; i < 40 && !(await up()); i++) await new Promise(r => setTimeout(r, 250)); }
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), queue = [...list]; let done = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    const page = await browser.newPage(); page.on('pageerror', e => console.error(e.message)); await page.goto('http://localhost:5199/'); await page.evaluate(() => window.ready);
    const shot = o => page.evaluate(q => window.shot(q), o).then(buf);
    for (let p; (p = queue.shift()); ) {
      const plane = p.kind === 'plane', gear = p.kind === 'gear', spec = gear ? { gear: p.model } : plane ? { plane: { ...p.model, spanMm: p.specs.wingspanMm, lengthMm: p.specs.lengthMm } } : { car: p.model }, base = gear ? (/battery|charger|receiver|checker/.test(p.model.shape) ? { yaw: 2.72, pitch: 0.72 } : { yaw: 2.78, pitch: 0.34 }) : plane ? { yaw: 2.5, pitch: 0.42 } : { yaw: 2.45, pitch: 0.3 };
      await sharp(await shot({ ...spec, ...base, w: 1200, h: 900, fill: 0.96 })).webp({ quality: 84, alphaQuality: 90 }).toFile(`${out}/${p.slug}.webp`); for (const w of [320, 640]) await sharp(`${out}/${p.slug}.webp`).resize({ width: w }).webp({ quality: 80, alphaQuality: 85 }).toFile(`${out}/${p.slug}-${w}.webp`);
      if (!gear) { const strip = []; for (let i = 0; i < FRAMES; i++) { const t = i / (FRAMES - 1) * 2 - 1; strip.push({ input: await shot({ ...spec, yaw: base.yaw + t * (plane ? 0.16 : 0.62), pitch: base.pitch, roll: plane ? t * 0.62 : 0, w: FW, h: FH, fill: plane ? 0.9 : 0.94 }), left: i * FW, top: 0 }); }
      await sharp({ create: { width: FW * FRAMES, height: FH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(strip).webp({ quality: 74, alphaQuality: 80 }).toFile(`${out}/${p.slug}-strip.webp`); }
      if (plane) await sharp(await shot({ ...spec, yaw: 0, pitch: Math.PI / 2, ortho: true, w: 1000, h: 1000, fill: 0.98 })).trim().resize({ width: Math.round(160 + p.specs.wingspanMm * 0.2) }).webp({ quality: 82 }).toFile(`${out}/${p.slug}-top.webp`);
      if (p.kind === 'car' && p.specs.lengthMm) await sharp(await shot({ ...spec, yaw: Math.PI / 2, pitch: 0, ortho: true, w: 1200, h: 800, fill: 0.98 })).trim().resize({ width: Math.round(160 + p.specs.lengthMm * 0.7) }).webp({ quality: 82 }).toFile(`${out}/${p.slug}-side.webp`);
      if (++done % 10 === 0 || done === list.length) console.log(`${done}/${list.length}`);
    }
  }));
  await browser.close(); if (server) process.kill(-server.pid);
})();
