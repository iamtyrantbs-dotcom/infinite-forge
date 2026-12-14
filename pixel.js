// 인피니트 포지 도트 장면: 불길이 일렁이는 대장간, 망치질하는 대장장이, 완성 연출, 전투 화면.
// 그림만 담당한다. 게임(game.js)이 window.ForgeScene의 함수를 불러 준다.
(() => {
'use strict';
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SOOT = hx('#1d0f1c'), CREAM = hx('#fff4e2');
const HEAT = ['#2a0f16', '#57161c', '#8e2420', '#c93a1f', '#ef6424', '#ff9536', '#ffc55c', '#ffe9a6', '#fff8e0'];
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
const img = n => { const i = new Image(); i.src = `pixel/${n}.png`; return i; }, ok = i => i.complete && i.naturalWidth;
const A = Object.fromEntries(['smith', 'walker', 'anvil', 'furnace', 'barrel', 'rack', 'trough', 'lantern', 'weapons', 'icons', 'boss', 'minion'].map(n => [n, img(n)]));
const ramps = {};
function tone(color) { if (ramps[color]) return ramps[color]; const b = hx(color); return ramps[color] = [mix(SOOT, b, .15), mix(SOOT, b, .42), mix(SOOT, b, .72), b, mix(b, CREAM, .34), mix(b, CREAM, .66), CREAM].map(css); }

const cv = document.createElement('canvas'); cv.id = 'px-scene'; document.body.prepend(cv);
let g = cv.getContext('2d'), W, H, S, CX = 0, FY = 0, T = 0, last = performance.now(), acc = 0, dim, lit, phone = false;
const spot = document.getElementById('anvil-btn');

// ---- 벽과 바닥: 어두운 판과 불빛을 받은 판을 한 번씩만 굽고, 불길에 맞춰 겹친다
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const WALL = ['#150b18', '#22121f', '#341a28', '#4b2730', '#68383a', '#8d5145', '#b87652', '#e2a66c'].map(hx);
function bake(glow) {
  const c = mk(W, H), q = c.getContext('2d'), im = q.createImageData(W, H), d = im.data, fx = CX - 118, fy = FY - 40, wall = FY - 14;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v;
    if (y < wall) {
      const row = Math.floor((wall - y) / 14), ry = (wall - y) % 14, off = (row & 1) * 15 + hash(row, 3) * 9, bx = Math.floor((x + off) / 30), rx = (x + off) % 30;
      v = 1.55 + hash(bx, row) * .95 + (ry > 11 ? .55 : 0) - (rx > 28 || ry < 1 ? 1.5 : 0) + (hash(x >> 1, y >> 1) > .93 ? -.5 : 0) - Math.max(0, (60 - y) / 60) * 1.1;
    } else {
      const t = (y - wall) / Math.max(1, H - wall), depth = 1 / (t * .92 + .08), row = Math.floor(Math.log(1 + t * 22) * 3.1), px = (x - CX) * depth * .055 + (row & 1) * .5;
      const ry = (Math.log(1 + t * 22) * 3.1) % 1, rx = ((px % 1) + 1) % 1;
      v = 2.1 + hash(Math.floor(px), row + 40) * .8 - (rx < .04 || ry < .1 ? 1.2 : 0) + (ry > .86 ? .4 : 0) - t * .8; if (y === wall) v = 4;
    }
    if (glow) { const dx = (x - fx) / 1.5, dy = (y - fy) * (y > wall ? 1.5 : 1); v += 4.6 * Math.exp(-Math.hypot(dx, dy) / 78) + .25; }
    const i = clamp(Math.floor(v + BAY[(y & 3) * 4 + (x & 3)] * .9 + .5), 0, 7), p = WALL[i], o = (y * W + x) * 4;
    d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
  }
  q.putImageData(im, 0, 0); windowArt(q, CX + 138, wall - 128, glow); return c;
}
// 아치 창 너머로 보이는 밤의 화산
function windowArt(q, x, y, glow) {
  if (y < 4 && phone) return; const w = 58, h = 78, sky = ['#1a1238', '#2e1a52', '#5a2a66', '#963e62', '#d9624e', '#ffa05a'].map(hx);
  const inside = (i, j, m) => j > w / 2 ? i > m && i < w - m && j < h - m : Math.hypot(i - w / 2, j - w / 2) < w / 2 - m;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!inside(i, j, 0)) continue; let c;
    if (!inside(i, j, 5)) c = WALL[clamp((glow ? 5 : 4) + (i + j < 40 ? 1 : 0) - (Math.floor((j > w / 2 ? j : Math.atan2(j - w / 2, i - w / 2) * 22) / 9) & 1), 0, 7)];
    else {
      const k = clamp(Math.floor(j / h * 6.4 + BAY[(j & 3) * 4 + (i & 3)] + .2), 0, 5), m = Math.abs(i - 34), peak = 34 + m * 1.15 - (m < 5 ? 0 : 1); c = sky[k];
      if (j > peak) c = m < 4 - (j - 34) * .1 || (m < 2 && j < 62) ? hx('#ffb050') : hx(i < 34 ? '#2a1634' : '#1c0f26'); else if (hash(i, j + 9) > .985 && j < 34) c = CREAM;
    }
    if (inside(i, j, 5) && (Math.abs(i - w / 2) < 1 || j === 42)) c = WALL[2];
    q.fillStyle = css(c); q.fillRect(x + i, y + j, 1, 1);
  }
}

// ---- 아궁이 불길 (아래에서 위로 번지는 세포 자동자)
const FW = 60, FH = 62, heat = new Uint8Array(FW * FH), fireCv = mk(FW, FH), fireQ = fireCv.getContext('2d'), fireIm = fireQ.createImageData(FW, FH), HR = HEAT.map(hx);
let blaze = 0;
function burn() {
  for (let x = 0; x < FW; x++) heat[(FH - 1) * FW + x] = 34 + Math.random() * 10 + blaze * 14;
  for (let y = 0; y < FH - 1; y++) for (let x = 0; x < FW; x++) { const r = Math.random() * 3 | 0, s = heat[(y + 1) * FW + clamp(x + r - 1, 0, FW - 1)]; heat[y * FW + x] = Math.max(0, s - (Math.random() < .62 ? 1 : 0)); }
  const d = fireIm.data;
  for (let i = 0; i < heat.length; i++) { const c = HR[clamp(heat[i] / 5.2 | 0, 0, 8)]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
  fireQ.putImageData(fireIm, 0, 0);
}

function layout() {
  const dpr = devicePixelRatio || 1; phone = innerWidth <= 820 || innerHeight < 480; const want = phone ? 1.34 : innerWidth > 2200 ? 3 : 2, s = Math.max(1, Math.round(want * dpr)) / dpr;
  const w = Math.ceil(innerWidth / s), h = Math.ceil(innerHeight / s), r = spot.getBoundingClientRect();
  const cx = Math.round((r.left + r.width / 2) / s) + (phone ? 4 : 10), fy = Math.round(r.bottom / s) - 12;
  if (w !== W || h !== H || s !== S || cx !== CX || fy !== FY) { W = cv.width = w; H = cv.height = h; S = s; CX = cx; FY = fy; cv.style.width = w * s + 'px'; cv.style.height = h * s + 'px'; dim = bake(false); lit = bake(true); }
}

// ---- 입자와 파동
let parts = [], waves = [], live = [], flash = 0, shake = 0, hit = 9, sinceHit = 9, crit = false, reveal = null, equipped = -1, hot = 0;
function sparks(x, y, n, cols, sp = 150, up = 60) { for (let i = 0; i < n && parts.length < 420; i++) { const a = rnd(0, 6.283), v = rnd(.15, 1) * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - up * Math.random(), t: 0, l: rnd(.35, .95), c: cols, g: 260 }); } }
function ember() { parts.push({ x: CX - 118 + rnd(-22, 22), y: FY - 26, vx: rnd(-6, 12), vy: rnd(-34, -14), t: 0, l: rnd(1.6, 4), c: HEAT.slice(3, 8), g: -5, s: rnd(0, 6) }); }
function circle(x, y, r, c) { g.fillStyle = c; let a = Math.round(r), b = 0, e = 1 - a; x |= 0; y |= 0; while (a >= b) { for (const [p, q] of [[a, b], [b, a]]) { g.fillRect(x + p, y + q, 1, 1); g.fillRect(x - p, y + q, 1, 1); g.fillRect(x + p, y - q, 1, 1); g.fillRect(x - p, y - q, 1, 1); } b++; if (e < 0) e += 2 * b + 1; else { a--; e += 2 * (b - a) + 1; } } }
function cross(x, y, n, c) { x |= 0; y |= 0; g.fillStyle = c; g.fillRect(x - n, y, n * 2 + 1, 1); g.fillRect(x, y - n, 1, n * 2 + 1); g.fillStyle = '#fffaf0'; g.fillRect(x, y, 1, 1); }
function drawParts(dt) {
  parts = parts.filter(p => {
    p.t += dt; if (p.t > p.l) return false; p.x += (p.vx + (p.s !== undefined ? Math.sin(p.t * 3 + p.s) * 9 : 0)) * dt; p.y += p.vy * dt; p.vy += p.g * dt; const f = 1 - p.t / p.l, c = p.c[Math.min(p.c.length - 1, f * p.c.length | 0)];
    if (p.g > 0 && p.y > FY + 18 && p.vy > 0 && !p.free) { p.vy *= -.4; p.vx *= .6; } g.fillStyle = c; const v = Math.abs(p.vx) + Math.abs(p.vy);
    if (v > 110) { g.fillRect(p.x | 0, p.y | 0, 1, 1); g.fillRect(p.x - p.vx * .012 | 0, p.y - p.vy * .012 | 0, 1, 1); } else g.fillRect(p.x | 0, p.y | 0, f > .6 && p.g > 0 ? 2 : 1, 1); return true;
  });
  waves = waves.filter(w => { w.t += dt; if (w.t < 0) return true; const r = w.t * (w.big ? 190 : 120); if (w.t > .42) return false; circle(w.x, w.y, r, w.c); if (w.big) circle(w.x, w.y, r * .8, w.c); return true; });
}
let fxlib = null; const fxmod = {};
import('./pixelfx/core/index.js').then(async m => { for (const [k, p] of [['nova', 'explosions/firework-burst'], ['mana', 'arcane/mana-burst'], ['crit', 'impacts/crit-hit']]) fxmod[k] = await import(`./pixelfx/fx/${p}.js`); fxlib = m; }).catch(() => {});
function play(name, x, y, w, h, oy, color) {
  if (!fxlib || live.length > 3) return; const b = hx(color), pal = [.15, .42, .75].map(t => mix(SOOT, b, t)).concat([b, mix(b, CREAM, .35), mix(b, CREAM, .7), CREAM]);
  const frame = fxlib.createFrame(w, h, -w / 2, oy), c = mk(w, h), q = c.getContext('2d');
  live.push({ fx: fxlib.createFx(fxmod[name], { x: 0, y: 0, seed: Math.random() * 1e6 | 0, palette: pal.map(v => '#' + v.map(k => k.toString(16).padStart(2, '0')).join('')) }), frame, c, q, im: q.createImageData(w, h), x: x - w / 2, y: y + oy });
}
const drawFx = dt => { live = live.filter(f => { f.fx.update(dt); fxlib.clearFrame(f.frame); f.fx.draw(f.frame); fxlib.composite(f.frame, f.im.data, null); f.q.putImageData(f.im, 0, 0); g.drawImage(f.c, Math.round(f.x), Math.round(f.y)); return !f.fx.done(); }); };

// 한 가지 색으로 칠한 무기 실루엣 (달궈진 쇠)
const silo = {};
function silhouette(i, color) { const k = i + color; if (silo[k]) return silo[k]; if (!ok(A.weapons)) return null; const c = mk(64, 64), q = c.getContext('2d'); q.drawImage(A.weapons, -(i % 8) * 64, -(i >> 3) * 64); const im = q.getImageData(0, 0, 64, 64), d = im.data, b = hx(color); for (let o = 0; o < d.length; o += 4) { const on = d[o + 3] > 200; d[o] = b[0]; d[o + 1] = b[1]; d[o + 2] = b[2]; d[o + 3] = on ? 255 : 0; } q.putImageData(im, 0, 0); return silo[k] = c; }
const weapon = (i, x, y, k = 1) => { if (ok(A.weapons)) g.drawImage(A.weapons, (i % 8) * 64, (i >> 3) * 64, 64, 64, Math.round(x), Math.round(y), 64 * k, 64 * k); };
function rays(x, y, r, n, cols, spin) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + spin; for (let d = 18; d < r; d++) { const f = 1 - d / r, w = Math.max(1, d * .13), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; for (let k = -w; k <= w; k++) { const qx = px - Math.sin(a) * k | 0, qy = py + Math.cos(a) * k | 0; if (BAY[(qy & 3) * 4 + (qx & 3)] < f * .9 - .5) { g.fillStyle = cols[f > .6 ? 1 : 0]; g.fillRect(qx, qy, 1, 1); } } } } }

const AX = () => CX + 34, AY = () => FY - 50;     // 망치가 닿는 곳
function draw(dt) {
  T += dt; blaze = Math.max(0, blaze - dt * 1.6); hit += dt; sinceHit += dt; hot = Math.max(0, hot - dt * .12); flash = Math.max(0, flash - dt * 3); shake = Math.max(0, shake - dt * 3.4);
  const sh = calm ? 0 : shake; g.setTransform(1, 0, 0, 1, Math.round(rnd(-3, 3) * sh), Math.round(rnd(-2, 2) * sh));
  g.drawImage(dim, 0, 0); g.globalAlpha = clamp(.72 + Math.sin(T * 7) * .05 + Math.sin(T * 17.3) * .05 + blaze * .3, 0, 1); g.drawImage(lit, 0, 0); g.globalAlpha = 1;
  // 벽에 걸린 것들
  if (ok(A.rack) && FY > 190) g.drawImage(A.rack, CX + 14, FY - 168);
  if (equipped >= 0) { const x = CX - 22, y = FY - 168; if (FY > 190 && !phone) { plaque(x - 44, y - 4); weapon(equipped, x - 40, y); } }
  for (const [x, y] of [[CX + 122, FY - 180], [CX - 232, FY - 150]]) if (ok(A.lantern) && x > 4) { g.globalAlpha = .3 + Math.sin(T * 5 + x) * .06; glowDisc(x + 12, y + 22, 26, '#ffb45a'); g.globalAlpha = 1; g.drawImage(A.lantern, x, y); }
  // 화덕
  const fx = CX - 198, fy = FY - 142; burn(); g.drawImage(fireCv, fx + 50, fy + 82);
  if (ok(A.furnace)) g.drawImage(A.furnace, fx, fy);
  if (Math.random() < dt * (7 + blaze * 60)) ember();
  if (ok(A.barrel)) g.drawImage(A.barrel, CX + 112, FY - 52); if (ok(A.trough)) g.drawImage(A.trough, CX + 168, FY - 30);
  // 그림자, 대장장이, 모루
  g.fillStyle = 'rgba(16,6,14,.45)'; for (const [x, w] of [[CX - 34, 34], [CX + 42, 48]]) for (let j = -3; j <= 3; j++) g.fillRect(x - w * Math.sqrt(1 - j * j / 12) | 0, FY + 5 + j, w * 2 * Math.sqrt(1 - j * j / 12) | 0, 1);
  const busy = sinceHit < 1.3, pose = reveal && reveal.t < 1 && reveal.p > 2 ? 5 : hit < .13 ? 4 : hit < .2 ? 3 : busy ? 2 : (T * 1.5 | 0) % 2;
  if (ok(A.anvil)) g.drawImage(A.anvil, CX - 2, FY - 58 + (hit < .06 ? 1 : 0));
  ingot();
  if (ok(A.smith)) g.drawImage(A.smith, pose * 128, 0, 128, 128, CX - 98, FY - 116, 128, 128);
  if (hit < .1) { g.globalAlpha = crit ? .9 : .6; glowDisc(AX(), AY(), crit ? 30 : 18, '#fff0b0'); g.globalAlpha = 1; }
  drawReveal(dt); drawParts(dt); drawFx(dt); g.setTransform(1, 0, 0, 1, 0, 0);
  if (flash > 0 && !calm) { g.globalAlpha = flash * .5; g.fillStyle = '#fff2d0'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}
function plaque(x, y) { g.fillStyle = '#2a1620'; g.fillRect(x, y, 72, 72); g.fillStyle = '#8d5145'; g.fillRect(x + 2, y + 2, 68, 68); g.fillStyle = '#4b2730'; g.fillRect(x + 4, y + 4, 64, 64); g.fillStyle = '#e2a66c'; g.fillRect(x + 2, y + 2, 68, 1); for (const [i, j] of [[3, 3], [67, 3], [3, 67], [67, 67]]) g.fillRect(x + i, y + j, 2, 2); }
function glowDisc(x, y, r, c) { g.fillStyle = c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r; if (d < 1 && BAY[((y + j) & 3) * 4 + ((x + i) & 3)] < (1 - d) * 1.1 - .5) g.fillRect(x + i | 0, y + j | 0, 1, 1); } }
// 모루 위의 쇳덩이: 진행도에 따라 길어지고, 때릴수록 하얗게 달아오른다
let progress = 0;
function ingot() { if (reveal && reveal.t < .5) return; const w = 14 + progress * 26, x = AX() - w / 2 | 0, y = AY() + 4, c = clamp(3 + hot * 4, 3, 7) | 0; g.globalAlpha = .4; glowDisc(AX() | 0, y, 16 + hot * 8 | 0, HEAT[4]); g.globalAlpha = 1; g.fillStyle = HEAT[1]; g.fillRect(x - 1, y - 1, w + 2 | 0, 7); g.fillStyle = HEAT[c]; g.fillRect(x, y, w | 0, 5); g.fillStyle = HEAT[c + 1]; g.fillRect(x, y, w | 0, 2); g.fillStyle = HEAT[8]; g.fillRect(x + 2, y, w * .4 | 0, 1); }
function drawReveal(dt) {
  if (!reveal) return; const r = reveal; r.t += dt; if (r.t > r.l) { reveal = null; return; }
  const up = 1 - Math.pow(1 - Math.min(1, r.t / .3), 3), x = AX(), y = AY() - 42 * up - 6 + Math.sin(T * 3) * 1.5 | 0, C = tone(r.color), out = clamp((r.l - r.t) / .25, 0, 1);
  g.globalAlpha = out; if (r.p > 1) rays(x, y, 34 + r.p * 11, 6 + r.p, [C[2], C[4]], T * .5); g.globalAlpha = out * .6; glowDisc(x, y, 34, C[3]); g.globalAlpha = out;
  const white = r.t < .12 ? HEAT[8] : r.t < .22 ? HEAT[6] : r.t < .3 ? HEAT[4] : null, s = white && silhouette(r.i, white); if (s) g.drawImage(s, x - 32, y - 32); else weapon(r.i, x - 32, y - 32);
  if (r.p > 2 && Math.random() < dt * 14) { const a = rnd(0, 6.28), d = rnd(24, 44); parts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: 0, vy: -14, t: 0, l: .7, c: [C[3], C[5], C[6]], g: 0 }); } g.globalAlpha = 1;
}

// ---- 전설 등급 이상의 완성 연출
const cut = { on: false, t: 0, i: 0, c: null, hits: 0, shown: false, parts: [] }, cutCv = document.createElement('canvas'); cutCv.id = 'px-cut'; document.getElementById('cs-bg-layer').append(cutCv);
const cutG = cutCv.getContext('2d');
function cutDraw(dt) {
  if (cutCv.width !== W || cutCv.height !== H) { cutCv.width = W; cutCv.height = H; cutCv.style.width = W * S + 'px'; cutCv.style.height = H * S + 'px'; }
  const keep = g; g = cutG; cut.t += dt; T += dt; const C = tone(cut.color), x = W / 2 | 0, y = H * .42 | 0, k = H > 330 && W > 260 ? 3 : 2; flash = Math.max(0, flash - dt * 2.6); shake = Math.max(0, shake - dt * 3);
  const sh = calm ? 0 : shake; g.setTransform(1, 0, 0, 1, Math.round(rnd(-4, 4) * sh), Math.round(rnd(-3, 3) * sh)); g.fillStyle = '#12080f'; g.fillRect(-8, -8, W + 16, H + 16);
  // 아래에서 올라오는 열기
  for (let j = H * .55 | 0; j < H; j += 1) { const v = (j / H - .55) / .45; for (let i = j & 1; i < W; i += 2) { const n = v * 1.15 + Math.sin(i * .05 + T) * .09 + Math.sin(i * .021 - T * 1.4 + j * .03) * .1, b = BAY[(j & 3) * 4 + (i & 3)] * .5; if (n + b > .42) { g.fillStyle = n + b > .95 ? HEAT[3] : n + b > .68 ? HEAT[2] : HEAT[1]; g.fillRect(i, j, 2, 1); } } }
  const beats = [.5, 1, 1.6]; while (cut.hits < 3 && cut.t >= beats[cut.hits]) { cut.hits++; flash = cut.hits === 3 ? 1.2 : .45; shake = cut.hits === 3 ? 1.2 : .6; for (let i = 0; i < 40 + cut.hits * 30; i++) { const a = rnd(0, 6.28), v = rnd(40, 260); cut.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, l: rnd(.5, 1.4) }); } if (cut.onHit) cut.onHit(cut.hits); }
  cut.shown = cut.hits === 3;
  if (cut.shown) { rays(x, y, Math.max(W, H) * .5, 12, [C[1], C[2]], T * .16); rays(x, y, Math.min(W, H) * .4, 8, [C[2], C[4]], -T * .22); const r = (T * 60) % 90; circle(x, y, 50 + r, C[3]); circle(x, y, 49 + r, C[2]); }
  glowDisc(x, y, 34 * k / 2 + cut.hits * 8 | 0, cut.shown ? C[3] : HEAT[3 + cut.hits]);
  const s = !cut.shown ? silhouette(cut.i, HEAT[3 + cut.hits * 2]) : null, yy = y + Math.sin(T * 2) * 3 - 32 * k | 0, xx = x - 32 * k; g.imageSmoothingEnabled = false; if (s) g.drawImage(s, xx, yy, 64 * k, 64 * k); else weapon(cut.i, xx, yy, k);
  if (Math.random() < dt * 30) cut.parts.push({ x: rnd(0, W), y: H, vx: rnd(-10, 10), vy: rnd(-70, -30), t: 0, l: rnd(1.5, 3.5), e: 1 });
  cut.parts = cut.parts.filter(p => { p.t += dt; if (p.t > p.l) return false; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.e) p.vy += 180 * dt; const f = 1 - p.t / p.l; g.fillStyle = cut.shown && !p.e ? C[3 + f * 3.9 | 0] : HEAT[3 + f * 5 | 0]; g.fillRect(p.x | 0, p.y | 0, f > .5 ? 2 : 1, f > .5 ? 2 : 1); return true; });
  if (cut.shown) for (let i = 0; i < 7; i++) { const a = i * .9 + T * .3, tw = Math.sin(T * 4 + i * 2); if (tw > .2) cross(x + Math.cos(a) * 40 * k / 2 * 1.6, y + Math.sin(a) * 36 * k / 2 * 1.4, tw > .7 ? 4 : 2, C[5]); }
  g.setTransform(1, 0, 0, 1, 0, 0); if (flash > 0) { g.globalAlpha = Math.min(1, flash) * (calm ? .25 : .95); g.fillStyle = '#fff6dc'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } g = keep;
}

// ---- 전투 화면. 논리 좌표 600x340을 450x255 도트로 그린다
const K = .75, BW = 450, BH = 255, arena = document.getElementById('adventure-canvas'); arena.width = BW; arena.height = BH; const aG = arena.getContext('2d');
let floorCv = null, floorFor = 0, bt = { parts: [], rings: [], shake: 0 }, tint = null;
const themeOf = n => ['#4a7a4a', '#5a86b0', '#8a7a70', '#9a6a3a', '#7a5ab0', '#c04a2a', '#5a5a9a', '#3a8a6a', '#5ab0d0', '#d0602a', '#7a3ab0', '#5a3a8a', '#3a6ab0', '#a03a4a', '#d0a040', '#30a0c0', '#c0a050', '#4a4a90', '#4a70c0', '#b04a90', '#b04a6a', '#8a2a2a', '#c0a060', '#6a4ac0', '#d07030', '#8a90a8', '#b07a30', '#4a44b0', '#9a2a3a', '#c02050'][(n - 1) % 30];
function bakeFloor(n) {
  floorFor = n; floorCv = mk(BW, BH); const q = floorCv.getContext('2d'), im = q.createImageData(BW, BH), d = im.data, b = hx(themeOf(n)), P = [0, .16, .26, .37, .5, .66, .85].map(t => mix(hx('#140a14'), b, t));
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const ty = y / 20 | 0, tx = (x + (ty & 1) * 14) / 28 | 0, rx = (x + (ty & 1) * 14) % 28, ry = y % 20, e = Math.min(x, BW - x, y * 1.4, (BH - y) * 1.4);
    let v = 2.4 + hash(tx + n * 7, ty) * .9 + (ry < 1 || rx < 1 ? .5 : 0) - (ry > 18 || rx > 26 ? 1.1 : 0) - Math.max(0, 40 - e) / 18 + 1.1 * Math.exp(-Math.hypot((x - BW / 2) / 1.6, y - BH / 2) / 60); if (hash(x >> 1, (y >> 1) + n) > .985) v -= 1;
    const p = P[clamp(Math.floor(v + BAY[(y & 3) * 4 + (x & 3)] * .9 + .5), 0, 6)], o = (y * BW + x) * 4; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
  }
  q.putImageData(im, 0, 0); const C = P.map(css);     // 가장자리 바위
  for (let i = 0; i < 46; i++) { const side = i % 4, r = 5 + hash(i, n) * 8, x = side < 2 ? hash(i, 5) * BW : side === 2 ? hash(i, 6) * 12 : BW - hash(i, 6) * 12, y = side === 0 ? hash(i, 7) * 8 : side === 1 ? BH - hash(i, 7) * 6 : hash(i, 8) * BH; for (let j = -r; j < r * .7; j++) for (let k = -r; k < r; k++) if (Math.hypot(k, j) < r) { q.fillStyle = C[clamp(3 - (k + j * 1.3) / r * 1.8 + BAY[(j & 3) * 4 + (k & 3)], 0, 6) | 0]; q.fillRect(x + k | 0, y + j | 0, 1, 1); } }
}
const tintCv = mk(96, 96), tintG = tintCv.getContext('2d');
function whiteout(im, sx, sy, n) { tintG.globalCompositeOperation = 'source-over'; tintG.clearRect(0, 0, 96, 96); tintG.drawImage(im, sx, sy, n, n, 0, 0, n, n); tintG.globalCompositeOperation = 'source-in'; tintG.fillStyle = '#fff6e0'; tintG.fillRect(0, 0, n, n); return tintCv; }
function actor(im, sx, sy, n, x, y, k, flip, white) { if (!ok(im)) return; const q = aG; q.save(); q.translate(Math.round(x), Math.round(y)); if (flip) q.scale(-1, 1); white ? q.drawImage(whiteout(im, sx, sy, n), 0, 0, n, n, -n * k / 2, -n * k, n * k, n * k) : q.drawImage(im, sx, sy, n, n, -n * k / 2, -n * k, n * k, n * k); q.restore(); }
function shadow(x, y, w) { aG.fillStyle = 'rgba(8,3,10,.5)'; for (let j = -2; j <= 2; j++) { const q = w * Math.sqrt(1 - j * j / 7); aG.fillRect(x - q | 0, y + j | 0, q * 2 | 0, 1); } }
function pop(x, y, n, cols, v = 90) { for (let i = 0; i < n && bt.parts.length < 260; i++) { const a = rnd(0, 6.28), s = rnd(.2, 1) * v; bt.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .8 - 20, t: 0, l: rnd(.25, .7), c: cols }); } }
function battle(b, dt) {
  const q = aG, n = b.stageDef.stage, art = (n - 1) % 30, p = b.player, C = tone(b.boss.color), t = b.t = (b.t || 0) + dt; q.imageSmoothingEnabled = false; if (floorFor !== n) { bakeFloor(n); bt = { parts: [], rings: [], shake: 0 }; }
  bt.shake = Math.max(0, bt.shake - dt * 4); const sh = calm ? 0 : bt.shake; q.setTransform(1, 0, 0, 1, Math.round(rnd(-3, 3) * sh), Math.round(rnd(-3, 3) * sh)); q.drawImage(floorCv, 0, 0);
  for (const z of b.telegraphs) { const x = z.x * K | 0, y = z.y * K | 0, r = z.radius * K, f = clamp(1 - z.delay / 1.2, 0, 1); q.fillStyle = z.exploded ? '#ffd65a' : '#ff5a3a'; for (let j = -r | 0; j <= r; j++) for (let i = -r | 0; i <= r; i++) { const d = Math.hypot(i, j) / r; if (d < 1 && (d > .95 || BAY[((y + j) & 3) * 4 + ((x + i) & 3)] < (d < f ? .12 : -.25))) q.fillRect(x + i, y + j, 1, 1); } if (z.exploded && !z.boom) { z.boom = 1; pop(x, y, 60, HEAT.slice(3), 170); bt.shake = 1; } }
  // 누가 맞았는지는 체력 변화로 안다
  const list = [...b.minions, b.boss]; for (const e of list) { if (e.seen !== undefined && e.hp < e.seen) { e.hurt = .12; pop(e.x * K, e.y * K - 10, e === b.boss ? 10 : 6, [C[2], C[4], C[6]]); if (e === b.boss) bt.shake = Math.max(bt.shake, .35); } e.seen = e.hp; e.hurt = Math.max(0, (e.hurt || 0) - dt); }
  if (b.crowd) for (const m of b.crowd) if (!b.minions.includes(m)) pop(m.x * K, m.y * K - 8, 16, [C[1], C[3], C[5]], 120); b.crowd = b.minions.slice();
  if (p.seen !== undefined && p.hp < p.seen) { p.hurt = .16; bt.shake = Math.max(bt.shake, .6); } p.seen = p.hp; p.hurt = Math.max(0, (p.hurt || 0) - dt);
  const step = (t * 4 | 0) % 2, order = [...list.map(e => ({ y: e.y, e })), { y: p.y, p }].sort((a, c) => a.y - c.y);
  for (const o of order) {
    if (o.p) {
      const x = p.x * K, y = p.y * K + 12, left = p.face < 0, f = p.swingTimer > 0 ? 5 : p.moving ? 1 + (t * 9 | 0) % 4 : 0, u = p.swingTimer > 0 ? 1 - p.swingTimer / p.swingDuration : 0; shadow(x, y, 11);
      if (p.isInvincible) { for (let i = 1; i < 4; i++) { q.globalAlpha = .3 - i * .07; actor(A.walker, f * 48, 0, 48, x - p.dashX * i * 9, y + 4 - p.dashY * i * 9, 1, left, true); } q.globalAlpha = 1; }
      const hold = () => { q.save(); q.translate(Math.round(x + (left ? -1 : 1) * (u ? 12 : 5)), Math.round(y - (u ? 20 : 14))); if (left) q.scale(-1, 1); q.rotate(u ? -1.2 + u * 2.6 : -.3); if (ok(A.weapons)) q.drawImage(A.weapons, (p.art % 8) * 64, (p.art >> 3) * 64, 64, 64, -3, -29, 32, 32); q.restore(); };
      hold(); actor(A.walker, f * 48, 0, 48, x, y + 4, 1, left, p.hurt > .08);
      if (u) { const R = 70 * K, dir = left ? Math.PI : 0, W2 = tone(p.color); for (let i = 0; i < 46; i++) { const a = dir + (left ? -1 : 1) * (-1.5 + i / 45 * 3 * Math.min(1, u * 1.6)), th = i / 45 * 9 * (1 - u * .6); for (let k = 0; k < th; k++) { q.fillStyle = W2[k < 2 ? 6 : k < 5 ? 4 : 3]; q.fillRect(x + Math.cos(a) * (R - k) | 0, y - 12 + Math.sin(a) * (R - k) * .8 | 0, 2, 2); } } }
    } else {
      const e = o.e, boss = e === b.boss, x = e.x * K, y = e.y * K + (boss ? 26 : 12), k = boss ? (n % 5 ? 1 : 1.25) : 1; shadow(x, y - 1, boss ? 20 * k : 9); const bob = boss ? 0 : Math.round(Math.abs(Math.sin(t * 5 + e.x)) * 2);
      boss ? actor(A.boss, art * 64, step * 64, 64, x, y, k, p.x > e.x, e.hurt > .05) : actor(A.minion, art * 32, step * 32, 32, x, y - bob, 1, p.x > e.x, e.hurt > .05);
      if (!boss && e.hp < e.maxHp) { q.fillStyle = '#140a14'; q.fillRect(x - 11 | 0, y - 34 | 0, 22, 4); q.fillStyle = '#ff6a4a'; q.fillRect(x - 10 | 0, y - 33 | 0, 20 * Math.max(0, e.hp / e.maxHp) | 0, 2); }
    }
  }
  for (const j of b.projectiles) { const W2 = tone(p.color), a = Math.atan2(j.vy, j.vx), x = j.x * K, y = j.y * K - 6; for (let i = -14; i <= 14; i++) { const c = a + i * .09, r = 18; for (let k = 0; k < 6 - Math.abs(i) * .35; k++) { q.fillStyle = W2[k < 2 ? 6 : 4]; q.fillRect(x + Math.cos(c) * (r - k) - Math.cos(a) * 8 | 0, y + Math.sin(c) * (r - k) - Math.sin(a) * 8 | 0, 2, 2); } } if (Math.random() < .7) pop(x, y, 1, [W2[3], W2[5]], 30); }
  bt.parts = bt.parts.filter(s => { s.t += dt; if (s.t > s.l) return false; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .94; s.vy = s.vy * .94 + 60 * dt; const f = 1 - s.t / s.l; q.fillStyle = s.c[f * s.c.length | 0] || s.c[0]; q.fillRect(s.x | 0, s.y | 0, f > .5 ? 2 : 1, f > .5 ? 2 : 1); return true; });
  q.font = '700 12px Galmuri'; q.textAlign = 'center'; q.textBaseline = 'middle'; for (const f of b.floatingTexts) { const x = Math.round(f.x * K), y = Math.round(f.y * K - 8); q.fillStyle = '#140a14'; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) q.fillText(f.text, x + i, y + j); q.fillStyle = f.color; q.fillText(f.text, x, y); }
  q.setTransform(1, 0, 0, 1, 0, 0); if (p.hurt > 0) { q.fillStyle = `rgba(220,40,30,${p.hurt * 1.6})`; q.fillRect(0, 0, BW, 4); q.fillRect(0, BH - 4, BW, 4); q.fillRect(0, 0, 4, BH); q.fillRect(BW - 4, 0, 4, BH); }
}

const POWER = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4, Mythic: 5, Godly: 6, Transcendent: 7 };
window.ForgeScene = {
  strike(isCrit, isDouble) { hit = 0; sinceHit = 0; crit = isCrit; hot = Math.min(1, hot + .12); blaze = Math.min(1, blaze + (isCrit ? .5 : .12)); const cols = isDouble ? ['#1c6a9a', '#40b8e8', '#a8f0ff', '#ffffff'] : HEAT.slice(3); sparks(AX(), AY() + 3, isCrit ? 46 : 18, cols, isCrit ? 260 : 170); if (isCrit) { waves.push({ x: AX(), y: AY(), t: 0, c: HEAT[7], big: 1 }); shake = Math.max(shake, .5); } else shake = Math.max(shake, .12); },
  forged(i, w) { const p = POWER[w.tier] || 0; if (reveal && reveal.p > p && reveal.t < 1.2) return; reveal = { i, color: w.color, p, t: 0, l: 1.1 + p * .25 }; blaze = 1; const C = tone(w.color); sparks(AX(), AY() - 20, 16 + p * 12, [C[2], C[4], C[6]], 120 + p * 20); waves.push({ x: AX(), y: AY() - 30, t: 0, c: C[4], big: p > 2 }); if (p > 2) { flash = .6; shake = .6; play('mana', AX(), AY() - 40, 208, 208, -104, w.color); } if (p > 3) play('nova', AX(), AY() + 40, 280, 300, -240, w.color); },
  celebrate(color = '#ffb84a') { flash = .8; blaze = 1; shake = .8; const C = tone(color); sparks(AX(), AY(), 90, [C[2], C[4], C[6]], 280); play('nova', AX(), AY() + 40, 280, 300, -240, color); },
  burst(x, y, n, color) { const C = tone(/^#[0-9a-f]{6}$/i.test(color) ? color : '#ff9a40'); sparks(x / S, y / S, Math.min(40, n), [C[2], C[4], C[6]]); },
  setProgress(v) { progress = v; }, setEquipped(i) { equipped = i; }, battle,
  cutStart(i, color, onHit) { Object.assign(cut, { on: true, t: 0, i, color, hits: 0, shown: false, parts: [], onHit }); flash = 0; }, cutSkip() { cut.t = Math.max(cut.t, 1.6); }, cutEnd() { cut.on = false; }, anvilAt: () => ({ x: AX() * S, y: AY() * S }), relayout: layout,
};
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return; acc += dt; if (acc < 1 / 31) return; const d = Math.min(.1, acc); acc = 0; if (cut.on) cutDraw(d); else if (!document.body.classList.contains('in-battle')) draw(d); }
addEventListener('resize', layout); layout(); document.fonts.ready.then(layout); requestAnimationFrame(loop);
})();
