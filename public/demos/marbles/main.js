import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';
import { master, echo, deg, SCALE, ROOT, S } from '../../lib/toys.js';

let bars = [], balls = [], snaps = [], grab = null, box; const layout = () => { bars = [[0.3, 0.42, 0.16, 0.32], [0.82, 0.36, 0.13, -0.3], [1.36, 0.42, 0.17, 0.25], [1.74, 0.6, 0.12, -0.42], [0.62, 0.66, 0.2, 0.12], [1.18, 0.72, 0.15, -0.2], [0.24, 0.84, 0.13, 0.35], [1.6, 0.88, 0.16, -0.1]].map(([x, y, l, an]) => ({ x, y, l, an, hit: -9 })); }; layout();
const MAT = { bar: 'Metal bars', marimba: 'Marimba', glass: 'Glass', membrane: 'Drum skins', vibraphone: 'Vibraphone', pluck: 'Strings' };
demo({
  presets: {
    'Marble run': {}, 'On the moon': { grav: 0.16, bounce: 0.96, rain: 0.35, mat: 'vibraphone', wash: 0.6, root: 48, scale: 'pure' }, 'Hail': { rain: 11, grav: 2.2, bounce: 0.5, mat: 'glass', root: 60, scale: 'whole', wash: 0.15, life: 4 }, 'Ping-pong table': { rain: 0.5, bounce: 1.0, grav: 1.1, mat: 'marimba', wind: 0.35, scale: 'penta', echo: 0.35, life: 25 },
    'Drum cellar': { mat: 'membrane', root: 33, rain: 2, bounce: 0.75, grav: 1.4, scale: 'minor', echo: 0.5, wash: 0.2 }, 'Strings in the storm': { mat: 'pluck', rain: 4, wind: 1.2, bounce: 0.8, turn: 0.5, scale: 'hira', wash: 0.45, root: 43 },
  },
  controls: {
    rain: { sec: 'World', label: 'New marbles', min: 0, max: 15, value: 1.4, step: 0.1, unit: 'per second', rnd: [0.4, 6] }, grav: { label: 'Gravity', min: 0.05, max: 3, value: 0.8, log: true, unit: '×' }, bounce: { label: 'Bounce', min: 0.1, max: 1.03, value: 0.82, rnd: [0.6, 0.98] }, wind: { label: 'Wind', min: 0, max: 1.5, value: 0.1 }, turn: { label: 'Bars turn', min: 0, max: 1, value: 0.06 }, life: { label: 'Marbles last', min: 1, max: 40, value: 12, log: true, unit: 's' }, neu: { label: 'New arrangement', button: true }, burst: { label: 'A handful', button: true },
    mat: { sec: 'Sound', label: 'Bars are', options: MAT, value: 'bar' }, ring: { label: 'Ringing', min: 0.1, max: 2.5, value: 0.7, log: true, unit: '×' }, hard: { label: 'Hardness', min: 0.05, max: 1, value: 0.4 }, scale: SCALE('penta'), root: ROOT(52), echo: { label: 'Echo', min: 0, max: 0.9, value: 0.12 }, wash: { label: 'Room', min: 0, max: 1, value: 0.3 },
  },
  onPreset() { layout(); balls = []; }, onShuffle() { this.press('neu'); },
  start(a, p) {
    snaps = []; const o = master(a, 0.8), bus = a.gain(1, o); this.e = echo(a, { t: 0.33, dest: o }); this.rv = a.reverb(2.6, { dest: o, wet: 0 }); bus.connect(this.e); bus.connect(this.rv); let due = 0; const H = 1 / 240; bars.forEach((b) => { b.hit = -9; }); if (balls.length < 3) bars.slice(0, 4).forEach((b, i) => balls.push({ x: b.x, y: b.y - 0.07 - i * 0.05, vx: 0, vy: 0.12, age: 0, r: 0.016 }));
    const order = () => bars.map((b, i) => [b.l, i]).sort((m, n) => n[0] - m[0]).map((q) => q[1]);
    a.clock((t) => {
      due -= H * 2; if (due <= 0) { due = p.rain > 0.05 ? -Math.log(1 - Math.random() * 0.98) / p.rain : 0.2; if (p.rain > 0.05 && balls.length < 60) balls.push({ x: 0.15 + Math.random() * 1.7, y: -0.03, vx: S(0.15), vy: 0, age: 0, r: 0.012 + Math.random() * 0.01 }); }
      const w = p.wind * (Math.sin(t * 0.7) + Math.sin(t * 1.9) * 0.6) * 0.9; bars.forEach((b, i) => { b.an += p.turn * H * 2 * (i % 2 ? 1 : -1) * 0.9; });
      for (let s = 0; s < 2; s++) for (const q of balls) { q.age += H; q.vy += p.grav * 1.9 * H; q.vx += w * H; q.x += q.vx * H; q.y += q.vy * H; if (q.x < q.r || q.x > 2 - q.r) { q.vx = -q.vx * 0.9; q.x = clamp(q.x, q.r, 2 - q.r); }
        for (let k = 0; k < bars.length; k++) { const b = bars[k], cx = Math.cos(b.an), sy = Math.sin(b.an), dx = q.x - b.x, dy = q.y - b.y, u = clamp(dx * cx + dy * sy, -b.l, b.l), px = dx - u * cx, py = dy - u * sy, d = Math.hypot(px, py) || 1e-6, R = q.r + 0.009; if (d < R) { const nx = px / d, ny = py / d, vn = q.vx * nx + q.vy * ny; q.x += nx * (R - d); q.y += ny * (R - d); if (vn < 0) { q.vx -= (1 + p.bounce) * vn * nx; q.vy -= (1 + p.bounce) * vn * ny; const f = clamp(-vn / 1.3); if (f > 0.07 && t - (q.last ?? -1) > 0.02) { q.last = t; const i = order().indexOf(k), fr = deg(p.scale, i * 2, p.root), h = Math.round(clamp(p.hard * (0.4 + f * 0.8)) * 8) / 8, z = Math.round(p.ring * 10) / 10, bf = p.mat === 'pluck' ? a.tone('pluck', fr, { damp: clamp(0.55 - z * 0.18, 0.05, 0.9), bright: h, dur: 2.5 }) : a.tone('struck', p.mat, fr, { hard: h, decay: z * (p.mat === 'membrane' || p.mat === 'marimba' ? 1.2 : 0.45) }); a.play(bf, { t, attack: 0, gain: 0.6 * f ** 0.8, pan: b.x - 1, dest: bus, rate: 1 + S(0.002) }); b.hit = t; a.mark(t, { x: q.x, y: q.y, f, k }); } } } } }
      balls = balls.filter((q) => q.y < 1.1 && q.age < p.life); snaps.push({ t, b: balls.map((q) => [q.x, q.y, q.r, Math.min(1, (p.life - q.age) * 2)]), an: bars.map((b) => b.an) }); if (snaps.length > 60) snaps.shift(); return H * 2;
    });
  },
  live(a, p) { a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.62); a.set(this.rv.wet, p.wash); },
  press(k) { if (k === 'neu') bars.forEach((b, i) => { b.x = 0.2 + ((i % 4) + Math.random() * 0.7) * 0.42; b.y = 0.36 + Math.floor(i / 4) * 0.3 + Math.random() * 0.2; b.l = 0.09 + Math.random() * 0.13; b.an = S(0.5); }); else for (let i = 0; i < 14; i++) balls.push({ x: 0.6 + Math.random() * 0.8, y: -Math.random() * 0.12, vx: S(0.3), vy: 0, age: 0, r: 0.012 + Math.random() * 0.01 }); },
  pointer(t, x, y) { if (!box) return; const X = (x - box.x) / box.s, Y = (y - box.y) / box.sy; if (t === 'down') { grab = bars.find((b) => Math.hypot(b.x - X, b.y - Y) < Math.max(0.05, b.l * 0.75)) ?? null; if (!grab) balls.push({ x: clamp(X, 0.02, 1.98), y: Y, vx: 0, vy: 0, age: 0, r: 0.02 }); } else if (t === 'drag' && grab) { grab.x = clamp(X, 0.05, 1.95); grab.y = clamp(Y, 0.1, 0.97); } else if (t === 'up') grab = null; },
  draw(v, p) {
    const x0 = 30, y0 = 36, s = (v.w - 60) / 2, sy = v.h - 48; box = { x: x0, y: y0, s, sy }; const P = (x, y) => [x0 + x * s, y0 + y * sy], q = v.playing ? snaps.filter((z) => z.t <= v.t).at(-1) : null; v.text('Bars can be dragged. A click elsewhere drops a marble.', 30, 26, { color: INK });
    bars.forEach((b, i) => { const an = q?.an[i] ?? b.an, h = v.playing ? Math.max(0, 1 - (v.t - b.hit) * 4) * (v.t >= b.hit ? 1 : 0) : 0, d = Math.sin(v.t * 90) * h * 2, A = P(b.x - Math.cos(an) * b.l, b.y - Math.sin(an) * b.l), B = P(b.x + Math.cos(an) * b.l, b.y + Math.sin(an) * b.l); v.line([[A[0], A[1] + d], [B[0], B[1] + d]], { color: h > 0.05 ? BLUE : INK, width: 7 }); }); for (const m of v.recent(0.5)) { const [x, y] = P(m.x, m.y); v.ring(x, y, 6 + m.age * 60 * (0.4 + m.f), blue(0.5 - m.age), 1.5); }
    const B = q?.b ?? [[0.42, 0.12, 0.02, 1], [1.3, 0.2, 0.018, 1], [0.95, 0.05, 0.02, 1]]; for (const [x, y, r, al] of B) { const [X, Y] = P(x, y); v.dot(X, Y, r * s * 0.75, `rgba(217,88,59,${al})`); }
  },
});
