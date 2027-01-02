/** Every product in one sky. Fly through them, or line them up by price, size or kind. Plain canvas, real product photos. */
import type { Slim } from './types';
import { catalog, money, root } from './client';
import { calm } from './device';

const CW = 160, CH = 120, COLS = 18, NEAR = 0.42, FAR = 6.4;
type Mode = 'air' | 'price' | 'size' | 'kind';
interface It { p: Slim; w: number; h: number; i: number; x: number; y: number; z: number; sx: number; sy: number; sw: number; a: number; f: [number, number, number, number]; t0: number; wait: number; big?: HTMLImageElement }
interface Spot { x: number; y: number; w: number; a: number }
interface Tick { x: number; y: number; t: string }
const NAMES: Record<string, string> = { planes: 'Planes', helicopters: 'Helis', drones: 'Drones', cars: 'Cars', boats: 'Boats', engines: 'Engines', gear: 'Gear' };
const ease = (t: number) => 1 - Math.pow(1 - t, 4), clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export async function swarm(box: HTMLElement) {
  const cv = box.querySelector('canvas')!, g = cv.getContext('2d')!, tip = box.querySelector<HTMLAnchorElement>('[data-tip]')!, btns = [...box.querySelectorAll<HTMLButtonElement>('[data-m]')], still = calm();
  const sheet = new Image(); sheet.src = `${root}scene/all.webp?v=${box.dataset.swarm}`; const [list] = await Promise.all([catalog(), sheet.decode()]);
  let W = 0, H = 0, D = 1, mode: Mode = 'air', cx = 0, cy = 0, vx = 0, vy = 0, mx = 0, my = 0, px = -1, py = -1, rush = 0, on = false, last = 0, hot: It | null = null, pin = false, drag = false, moved = 0, spots: Spot[] = [], ticks: Tick[] = [], seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), put = (o: It, z: number) => { o.x = (rnd() - 0.5) * 8.8; o.y = (rnd() - 0.5) * 5.4; o.z = z; };
  const all = list.filter(p => p.c && p.d !== 'parts');
  const its: It[] = all.map((p, k) => { const o: It = { p, w: p.c![0], h: p.c![1], i: p.c![2], x: 0, y: 0, z: 0, sx: 0, sy: 0, sw: 0, a: 0, f: [0, 0, 0, 0], t0: -1e9, wait: 0 }; put(o, NEAR + ((k + rnd()) / all.length) * (FAR - NEAR)); return o; });
  /** The part of a sheet cell the photo really covers, 0 to 1. */
  const fill = (o: It) => Math.min(156, (116 * o.w) / o.h) / CW;

  const layout = () => {
    const small = W < 700, gut = small ? 14 : Math.max(24, W * 0.04), top = small ? 176 : 208, foot = small ? 34 : 64, AW = W - gut * 2, AH = H - top - foot; ticks = []; spots = its.map(() => ({ x: W / 2, y: H / 2, w: 20, a: 0 })); if (mode === 'air') return;
    const set = (o: It, x: number, y: number, w: number) => (spots[its.indexOf(o)] = { x, y, w, a: 1 });
    const tickAt = (x: number, t: string, y = H - foot + 26) => { if (!ticks.length || Math.abs(x - ticks[ticks.length - 1].x) > (small ? 46 : 62)) ticks.push({ x, y, t }); };
    if (mode === 'size') {
      const L = its.filter(o => o.p.m && o.p.d !== 'gear' && o.p.d !== 'parts').sort((a, b) => a.p.m! - b.p.m!), wid = (o: It, k: number) => k * Math.pow(o.p.m!, 0.62), cols = (k: number) => { const C: It[][] = [[]]; let y = 0; for (const o of L) { const h = (wid(o, k) * o.h) / o.w + 5; if (y + h > AH && y) { C.push([]); y = 0; } C[C.length - 1].push(o); y += h; } return C; }, span = (C: It[][], k: number) => C.reduce((s, c) => s + Math.max(...c.map(o => wid(o, k))) + 7, 0);
      let lo = 0.05, hi = 6; for (let n = 0; n < 22; n++) { const k = (lo + hi) / 2; if (span(cols(k), k) > AW) hi = k; else lo = k; } const C = cols(lo); let x = gut + (AW - span(C, lo)) / 2; const marks = [100, 305, 610, 914, 1219, 1524, 1829, 2438]; let m = 0;
      for (const c of C) { const w = Math.max(...c.map(o => wid(o, lo))), tall = c.reduce((s, o) => s + (wid(o, lo) * o.h) / o.w + 5, 0); let y = top + (AH - tall) / 2; for (const o of c) { const ow = wid(o, lo), oh = (ow * o.h) / o.w; set(o, x + w / 2, y + oh / 2, ow / fill(o)); y += oh + 5; } let hit = 0; while (m < marks.length && c[c.length - 1].p.m! >= marks[m]) hit = marks[m++]; if (hit) tickAt(x + w / 2 - 14, hit === 100 ? '4 in' : `${Math.round(hit / 304.8)} ft`); x += w + 7; } return;
    }
    const groups = mode === 'price' ? [its.filter(o => o.p.p != null).sort((a, b) => a.p.p! - b.p.p!)] : Object.keys(NAMES).map(d => its.filter(o => o.p.d === d).sort((a, b) => a.p.t.localeCompare(b.p.t) || (a.p.p ?? 0) - (b.p.p ?? 0))).filter(x => x.length);
    if (small && mode === 'kind') { let cw = 90; for (; cw > 14; cw--) { const c = Math.floor(AW / cw); if (groups.reduce((s, q) => s + Math.ceil(q.length / c) * cw * 0.75 + 30, 0) <= AH) break; } const c = Math.floor(AW / cw); let y = top; for (const q of groups) { ticks.push({ x: gut, y: y + 15, t: NAMES[q[0].p.d] }); y += 22; q.forEach((o, k) => set(o, gut + (k % c + 0.5) * cw, y + (Math.floor(k / c) + 0.5) * cw * 0.75, cw * 0.97)); y += Math.ceil(q.length / c) * cw * 0.75 + 8; } return; }
    const gap = groups.length > 1 ? W * 0.018 : 0; let ch = 130; for (; ch > 9; ch -= 0.5) { const r = Math.floor(AH / ch); if (r && groups.reduce((s, q) => s + Math.ceil(q.length / r), 0) * ch * 1.3 + gap * (groups.length - 1) <= AW) break; }
    const r = Math.floor(AH / ch), cw = ch * 1.3, used = groups.reduce((s, q) => s + Math.ceil(q.length / r), 0) * cw + gap * (groups.length - 1); let x = gut + (AW - used) / 2; const y0 = top + (AH - r * ch) / 2;
    for (const q of groups) { q.forEach((o, k) => set(o, x + (Math.floor(k / r) + 0.5) * cw, y0 + (r - 1 - (k % r) + 0.5) * ch, cw * 0.96)); if (mode === 'kind') ticks.push({ x: x + 4, y: H - foot + 26, t: W / groups.length < 150 && q.length < r * 2 ? NAMES[q[0].p.d] : NAMES[q[0].p.d] }); else { for (const T of [25, 50, 100, 200, 300, 500, 1000, 2000]) { const n = q.findIndex(o => o.p.p! >= T); if (n > 0) tickAt(x + Math.floor(n / r) * cw, `$${T.toLocaleString('en-US')}`); } } x += Math.ceil(q.length / r) * cw + gap; }
  };
  const size = () => { const b = box.getBoundingClientRect(); W = b.width; H = b.height; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; layout(); };
  const air = (o: It): Spot => { const s = (W < 700 ? W * 0.9 : W * 0.5) / o.z, far = clamp((FAR - o.z) / 1.1), near = clamp((o.z - NEAR) / 0.3), y = H / 2 + (o.y - cy) * s, head = clamp((y - (W < 700 ? 170 : 110)) / 90); return { x: W / 2 + (o.x - cx) * s, y, w: (W < 700 ? 150 : Math.max(200, W * 0.19)) / o.z, a: far * near * head }; };
  const go = (m: Mode) => { mode = m; pin = false; hot = null; tip.hidden = true; btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m))); layout(); const now = performance.now(); its.forEach((o, k) => { o.f = [o.sx, o.sy, o.sw, o.a]; o.t0 = now; o.wait = still ? 0 : ((k * 97) % its.length) / its.length * 420; }); if (!on) draw(now); };
  const sharp = (o: It, w: number) => { if (w * D < 260 || (o.big && !o.big.complete)) return o.big?.complete && o.big.naturalWidth && w * D > 200 ? o.big : null; if (!o.big) { o.big = new Image(); o.big.src = `${root}cut/${o.p.s}-s.webp`; } return o.big.complete && o.big.naturalWidth ? o.big : null; };
  const paint = (o: It, grow = 1) => { const w = o.sw * grow, h = (w * CH) / CW; if (o.a < 0.02 || o.sx + w < 0 || o.sx - w > W || o.sy + h < 0 || o.sy - h > H) return; g.globalAlpha = o.a; const b = sharp(o, w); if (b) { const bw = w * fill(o), bh = (bw * o.h) / o.w; g.drawImage(b, o.sx - bw / 2, o.sy - bh / 2, bw, bh); } else g.drawImage(sheet, (o.i % COLS) * CW, Math.floor(o.i / COLS) * CH, CW, CH, o.sx - w / 2, o.sy - h / 2, w, h); };
  const over = (x: number, y: number) => { let best: It | null = null; for (const o of its) { if (o.a < 0.4) continue; const w = o.sw * fill(o) * 0.5, h = (w * o.h) / o.w, k = mode === 'air' ? 0.86 : 1.1; if (Math.abs(x - o.sx) < w * k && Math.abs(y - o.sy) < h * k && (!best || o.sw > best.sw)) best = o; } return best; };
  const label = () => {
    tip.style.pointerEvents = pin ? 'auto' : '';
    if (!hot) { tip.hidden = true; return; } if (tip.dataset.s !== hot.p.s) { tip.dataset.s = hot.p.s; tip.href = `${root}p/${hot.p.s}/`; tip.querySelector('b')!.textContent = `${hot.p.b} ${hot.p.n}`; tip.querySelector('span')!.textContent = hot.p.p == null ? 'Price at store' : (hot.p.f ? 'From ' : '') + money(hot.p.p); } tip.hidden = false;
    const h = (hot.sw * fill(hot) * hot.h) / hot.w, k = mode === 'air' ? 1 : Math.max(1, Math.min(4, 170 / hot.sw)), tw = tip.offsetWidth, th = tip.offsetHeight, below = hot.sy + (h * k) / 2 + 12; tip.style.transform = `translate(${clamp(hot.sx - tw / 2, 12, W - tw - 12).toFixed(1)}px, ${clamp(below + th > H - 10 ? hot.sy - (h * k) / 2 - th - 12 : below, 10, H - th - 10).toFixed(1)}px)`;
  };
  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; rush *= Math.pow(0.05, dt); if (!drag) { cx += vx * dt; cy += vy * dt; vx *= Math.pow(0.12, dt); vy *= Math.pow(0.12, dt); } cx = clamp(cx, -2.2, 2.2); cy = clamp(cy, -1.3, 1.3); const look = hot && !drag ? 0.12 : 1;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    for (let k = 0; k < its.length; k++) { const o = its[k]; if (!still) { o.z -= (0.16 * look + rush) * dt; if (o.z < NEAR) put(o, o.z + FAR - NEAR); if (o.z > FAR) put(o, o.z - FAR + NEAR); } const t = mode === 'air' ? air(o) : spots[k], e = still ? 1 : ease(clamp((now - o.t0 - o.wait) / 1100)); o.sx = o.f[0] + (t.x - o.f[0]) * e; o.sy = o.f[1] + (t.y - o.f[1]) * e; o.sw = o.f[2] + (t.w - o.f[2]) * e; o.a = o.f[3] + (t.a - o.f[3]) * e; }
    if (!pin) hot = px < 0 || drag ? null : over(px, py); else if (hot && hot.a < 0.3) { hot = null; pin = false; }
    const order = mode === 'air' ? [...its].sort((a, b) => a.sw - b.sw) : its; for (const o of order) if (o !== hot) paint(o); g.globalAlpha = 1;
    if (ticks.length) { const e = clamp((now - its[0].t0 - 500) / 500); g.globalAlpha = still ? 1 : e; g.fillStyle = '#071b36'; g.font = `800 ${W < 700 ? 13 : 17}px "Archivo Variable", sans-serif`; let end = -99, row = NaN; for (const t of ticks) { const w = g.measureText(t.t).width, x = Math.max(10, Math.min(W - w - 10, t.x)); if (t.y === row && x < end + 8) continue; g.fillText(t.t, x, t.y); end = x + w; row = t.y; } g.globalAlpha = 1; }
    if (hot) paint(hot, mode === 'air' ? 1.06 : Math.max(1, Math.min(4, 170 / hot.sw))); g.globalAlpha = 1; label(); cv.style.cursor = drag ? 'grabbing' : hot ? 'pointer' : mode === 'air' ? 'grab' : 'default'; if (on) requestAnimationFrame(draw);
  };
  const at = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { [mx, my] = at(e); drag = mode === 'air'; moved = 0; if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const [x, y] = at(e); if (e.pointerType === 'mouse' || drag) { px = e.pointerType === 'mouse' ? x : -1; py = y; } if (drag && e.buttons) { const dx = x - mx, dy = y - my, s = W * 0.28; moved += Math.abs(dx) + Math.abs(dy); cx -= dx / s; if (e.pointerType === 'mouse') cy -= dy / s; vx = (-dx / s) * 30; vy = e.pointerType === 'mouse' ? (-dy / s) * 30 : 0; if (moved > 6) { pin = false; } } else if (!e.buttons) drag = false; else moved += Math.abs(x - mx) + Math.abs(y - my); mx = x; my = y; if (!on) draw(performance.now()); });
  cv.addEventListener('pointerup', e => { drag = false; if (e.button > 0) return; const [x, y] = at(e); if (moved > 8) return; const o = over(x, y); if (e.pointerType === 'mouse') { if (o && (e.ctrlKey || e.metaKey || e.shiftKey)) open(`${root}p/${o.p.s}/`, '_blank', 'noopener'); else if (o) location.href = `${root}p/${o.p.s}/`; } else { hot = o; pin = !!o; if (!on) draw(performance.now()); } });
  cv.addEventListener('pointercancel', () => (drag = false)); cv.addEventListener('pointerleave', () => { px = -1; if (!on) draw(performance.now()); });
  btns.forEach(b => b.addEventListener('click', () => go(b.dataset.m as Mode)));
  let sy = scrollY; addEventListener('scroll', () => { if (on && mode === 'air') rush = clamp(rush + (scrollY - sy) * 0.004, -2.4, 2.4); sy = scrollY; }, { passive: true });
  new ResizeObserver(() => { size(); if (!on) draw(performance.now()); }).observe(box); size(); await document.fonts?.ready; its.forEach(o => { o.f = [W / 2, H / 2, 4, 0]; o.t0 = performance.now(); o.wait = rnd() * 500; }); box.classList.add('live');
  if (still) draw(performance.now()); else new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(draw); } }).observe(box);
}
