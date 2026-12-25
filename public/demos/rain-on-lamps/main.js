import { demo, rig, matter, deg, SCALES, AMT, AIR, SCALE, ROOT, INK, clamp, S } from '../../lib/rig.js';
import { Lamps, LAMP as C } from '../../lib/lamps.js';

const W = 44, H = 18, P = new Lamps(W, H), R = rig({ drops: ['Drops', '', 0.8], posts: ['Lanterns', '', 0.8] }, [], { time: () => 0.42 });
let U = new Float32Array(W * H), Z = new Float32Array(W * H), snaps = [], posts = [], last = 0;
const place = (n) => { posts = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return { x: 2 + Math.floor(u * (W - 4)), y: 2 + Math.floor(((i * 0.618 + 0.2) % 1) * (H - 4)), i, wait: 0 }; }); };
place(9);
demo({
  presets: {
    'First drops': {}, 'Glass pond': { x: 0.95, y: 0.95, ring: 1.6, speed: 11, damp: 0.25, posts: 14, often: 0.35, wash: 0.6, scale: 'penta' }, 'Downpour': { often: 9, damp: 0.9, speed: 30, posts: 16, sens: 0.35, ring: 0.2, x: 0.2, y: 0.6 }, 'Slow ripples': { speed: 5, damp: 0.12, often: 0.25, posts: 12, root: 36, ring: 2.4, wash: 0.5, scale: 'hira' }, 'Room without exits': { damp: 0.02, speed: 24, often: 0.2, posts: 7, sens: 0.6, scale: 'pure', x: 0.8 }, 'Tin roof': { x: 0.9, y: 0.2, ring: 0.25, often: 5, posts: 5, damp: 0.7, root: 55, scale: 'whole' },
  },
  controls: {
    often: { sec: 'Rain', label: 'Drops', min: 0, max: 12, value: 0.9, unit: 'per second', step: 0.05, rnd: [0.2, 4] }, size: AMT('Size', 0.6), speed: { sec: 'Water', label: 'Speed of waves', min: 3, max: 34, value: 16, log: true, unit: 'lamps/s' }, damp: AMT('Calms down', 0.35), open: { label: 'Waves leave the panel', toggle: true, value: false }, posts: { sec: 'Lanterns', label: 'Lanterns', min: 1, max: 24, value: 9, step: 1, rnd: [5, 16] }, sens: AMT('Sensitive', 0.7, [0.4, 1]), x: { ...AMT('String to metal', 0.85) }, y: AMT('Bar to bell', 0.55), ring: { label: 'Ringing', min: 0.1, max: 3, value: 0.9, log: true, unit: '×' }, scale: SCALE('minor'), root: ROOT(45), ...AIR(0.1, 0.3), ...R.levels,
  },
  start(a, p) {
    const L = R.start(a, p); U.fill(0); Z.fill(0); snaps = []; place(p.posts); const D = this; const n = () => SCALES[p.scale][1].length * 2.4;
    this.drop = (t, x, y, k = 1) => { const s = p.size * 2 + 0.6; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = x + i, w = y + j; if (q >= 0 && w >= 0 && q < W && w < H) U[w * W + q] += k * s * Math.exp(-(i * i + j * j) / 1.6); } a.play(matter(a, deg(p.scale, Math.round(x / W * n()), p.root - 12), p.x, p.y, p.ring * 0.6, 0.7), { t, gain: 0.8 * k, pan: (x / W - 0.5) * 1.4, dest: L.drops }); a.mark(t, { drop: 1, x, y }); };
    a.clock((t) => { if (posts.length !== p.posts) place(p.posts); const c = (p.speed / 60) ** 2, d = Math.exp(-(0.15 + p.damp * 4) / 60), O = new Float32Array(U); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, g = (xx, yy) => xx < 0 || yy < 0 || xx >= W || yy >= H ? (p.open ? 0 : O[i]) : O[yy * W + xx]; Z[i] = (Z[i] + c * (g(x - 1, y) + g(x + 1, y) + g(x, y - 1) + g(x, y + 1) - 4 * O[i])) * d; }
      for (let i = 0; i < U.length; i++) U[i] = clamp((O[i] + Z[i]) * 0.9985, -2, 2); const th = 0.34 - 0.3 * p.sens; for (const q of posts) { const h = U[q.y * W + q.x]; q.wait -= 1 / 60; if (h > th && q.wait <= 0 && q.low) { q.wait = 0.16; q.low = false; const g = clamp(Math.sqrt(Math.max(0, h)) * 1.5, 0.3, 1); a.play(matter(a, deg(p.scale, Math.round(q.x / W * n()), p.root + 12), p.x, p.y, p.ring), { t, gain: 0.85 * g, pan: (q.x / W - 0.5) * 1.4, dest: L.posts }); a.mark(t, { post: q.i, g }); } if (h < th * 0.4) q.low = true; }
      snaps.push({ t, u: new Float32Array(U) }); if (snaps.length > 24) snaps.shift(); return 1 / 60; });
    a.clock((t, i) => { if (p.often <= 0) return 0.1; D.drop(t, Math.floor(Math.random() * W), Math.floor(Math.random() * H), 0.5 + Math.random() * 0.5); return 0.02 - Math.log(1 - Math.random() * 0.95) / p.often; });
  },
  live: R.live,
  pointer(t, x, y, a) { const q = P.at(x, y); if (!q || t === 'up') return; if (t === 'down' || a.now - last > 0.14) { last = a.now; this.drop(a.now + 0.005, q[0], q[1]); } },
  draw(v, p) {
    if (!v.playing && posts.length !== p.posts) place(p.posts); const s = v.playing ? snaps.findLast((q) => q.t <= v.t)?.u ?? U : Float32Array.from({ length: W * H }, (_, i) => { const r = Math.hypot(i % W - 15, Math.floor(i / W) - 8); return Math.cos(r * 1.1) * Math.exp(-r / 9) * (r < 13 ? 0.9 : 0); }); P.b.fill(0); for (let i = 0; i < s.length; i++) { const h = s[i], b = 1.5 * Math.sqrt(Math.abs(h)) - 0.12; if (b > 0.08) P.set(i % W, Math.floor(i / W), h > 0 ? C.blue : C.purple, clamp(b, 0, 0.85)); }
    const M = v.recent(1.2); for (const q of posts) { const m = M.findLast((z) => z.post === q.i), b = m ? m.g ** 0.5 * Math.exp(-m.age / 0.3) : 0; P.set(q.x, q.y, C.yellow, 0.35 + b); if (b > 0.15) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.set(q.x + i, q.y + j, C.amber, b * 0.9); } for (const m of M) if (m.drop && m.age < 0.15) P.set(m.x, m.y, C.white, 1);
    v.text('A click is a drop. The yellow lamps ring when a wave lifts them.', 30, 24, { color: INK }); P.draw(v, { x: 30, y: 42, w: v.w - 60, h: v.h - 58 }, { levels: 8 });
  },
});
