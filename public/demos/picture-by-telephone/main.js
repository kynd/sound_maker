import { demo, rig, deg, AMT, AIR, SCALES, SCALE, ROOT, INK, RED, FAINT, clamp, cut } from '../../lib/rig.js';
import { Lamps, LAMP as C } from '../../lib/lamps.js';

const W = 20, H = 14, A = new Lamps(W, H), B = new Lamps(W, H), R = rig({ pic: ['Picture', '', 0.75], hum: ['Bad line', '', 0.35], voice: ['Somebody else', '', 0] }, [], { time: () => 0.23 });
const PICS = {
  creature: ['...#......#...', '....#....#....', '...########...', '..##.####.##..', '.############.', '.#.########.#.', '.#.#......#.#.', '....##..##....'], heart: ['..###...###..', '.#####.#####.', '#############', '#############', '.###########.', '..#########..', '...#######...', '....#####....', '.....###.....', '......#......'], house: ['......#......', '....##.##....', '..##.....##..', '#############', '.#.........#.', '.#.##..###.#.', '.#.##..#.#.#.', '.#.....#.#.#.', '.#######.###.'], hello: ['#.#.###.#...#...###', '#.#.#...#...#...#.#', '###.##..#...#...#.#', '#.#.#...#...#...#.#', '#.#.###.###.###.###'], wave: Array.from({ length: 14 }, (_, j) => Array.from({ length: 20 }, (_, i) => Math.abs(6.5 + 5.5 * Math.sin(i / 20 * Math.PI * 4) - j) < 1 ? '#' : '.').join('')), stairs: Array.from({ length: 14 }, (_, j) => Array.from({ length: 20 }, (_, i) => Math.floor(i / 2) + j === 12 || Math.floor(i / 2) === j ? '#' : '.').join('')),
};
let pic = [], sent = [], got = new Float32Array(W * H), cur = null, col = -1, brush = 1, an = null, fd = null, pk = 0.01, gen = 0;
const load = (k) => { const q = PICS[k], w = Math.max(...q.map((r) => r.length)), x0 = Math.floor((W - w) / 2), y0 = Math.floor((H - q.length) / 2); pic = new Array(W * H).fill(0); q.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') pic[(j + y0) * W + i + x0] = 1; })); sent = [...pic]; cur = k; gen = 0; };
load('creature');
demo({
  samples: ['voice'],
  presets: {
    'It arrives': {}, 'Tenth copy of a copy': { again: true, l_hum: 1.1, speed: 9, pic: 'house' }, 'Harp of lamps': { tune: true, scale: 'penta', root: 45, speed: 5, pic: 'wave', echo: 0.4, wash: 0.4, l_hum: 0.05 }, 'Someone picked up': { l_voice: 1, pic: 'hello', speed: 4, l_hum: 0.5 }, 'In a tunnel': { echo: 0.85, wash: 0.8, pic: 'heart', speed: 6 }, 'Hurry': { speed: 16, pic: 'stairs', high: 5200, l_hum: 0.6, again: true },
  },
  controls: {
    pic: { sec: 'Picture', label: 'Picture', options: { creature: 'Creature', heart: 'Heart', house: 'House', hello: 'Hello', wave: 'Wave', stairs: 'Two stairs' }, value: 'creature' }, speed: { label: 'Speed', min: 2, max: 20, value: 7, log: true, unit: 'columns/s' }, again: { label: 'Sends on what arrived', toggle: true, value: false }, clear: { label: 'Empty picture', button: true },
    low: { sec: 'Tones', label: 'Lowest', min: 200, max: 1500, value: 500, log: true, unit: 'Hz' }, high: { label: 'Highest', min: 1700, max: 8000, value: 3400, log: true, unit: 'Hz' }, tune: { label: 'In a scale', toggle: true, value: false }, scale: SCALE('minor'), root: ROOT(45), ...AIR(0, 0.05), ...R.levels,
  },
  f(p, j) { const k = H - 1 - j; return p.tune ? deg(p.scale, k, p.root + 12) : p.low + (p.high - p.low) * k / (H - 1); },
  press() { pic.fill(0); sent = [...pic]; gen = 0; },
  start(a, p) {
    const L = R.start(a, p); got.fill(0); col = -1; pk = 0.01; sent = [...pic]; gen = 0; an = a.ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0; fd = new Float32Array(1024); R.out.connect(an); const V = this.V = Array.from({ length: H }, (_, j) => { const g = a.gain(0, L.pic); return { g, o: a.osc('sine', this.f(p, j), g) }; }); a.noise('pink', a.gain(0.5, L.hum)); a.osc('sawtooth', 50, a.gain(0.05, L.hum)); a.play(cut(a, a.samples.voice, 0, 6, { ring: true }), { loop: true, gain: 0.8, dest: L.voice });
    a.clock((t, i) => { const c = i % (W + 1); if (c === 0 && i) { gen = p.again ? gen + 1 : 0; sent = p.again ? Array.from(got, (x) => x > 0.45 ? 1 : 0) : [...pic]; if (!sent.some(Boolean)) { sent = [...pic]; gen = 0; } } if (c === W) { V.forEach((q) => q.g.gain.setTargetAtTime(0, t, 0.004)); a.mark(t, { col: -1 }); return 0.7; } const on = V.filter((_, j) => sent[j * W + c]).length; V.forEach((q, j) => q.g.gain.setTargetAtTime(sent[j * W + c] ? 0.62 / Math.sqrt(on) : 0, t, 0.004)); a.mark(t, { col: c }); return 1 / p.speed; });
  },
  live(a, p) { this.V.forEach((q, j) => a.set(q.o.frequency, this.f(p, j))); R.live(a, p); },
  pointer(t, x, y) { if (t === 'up') return; const q = A.at(x, y); if (!q) return; const k = q[1] * W + q[0]; if (t === 'down') brush = pic[k] ? 0 : 1; pic[k] = sent[k] = brush; },
  draw(v, p, a) {
    if (p.pic !== cur) load(p.pic); const M = v.playing ? last(v) : null, w = (v.w - 100) / 2, h = v.h - 78, dt = 1 / p.speed; if (M && M.col >= 0 && M.age > Math.min(dt * 0.5, 0.045)) { col = M.col; an.getFloatFrequencyData(fd); const e = Array.from({ length: H }, (_, j) => { const k = this.f(p, j) / a.sr * 2048; let m = -120; for (let q = Math.floor(k); q <= Math.ceil(k); q++) m = Math.max(m, fd[q]); return 10 ** (m / 20); }); pk = Math.max(pk * 0.995, ...e); e.forEach((x, j) => { got[j * W + col] = clamp((x / Math.max(...e, pk * 0.35)) ** 0.8 * 1.15 - 0.12); }); }
    A.b.fill(0); B.b.fill(0); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, now = M && M.col === i; if (sent[k]) A.set(i, j, now ? C.white : C.amber, now ? 1 : 0.65); else if (now) A.set(i, j, C.white, 0.14); const g = v.playing ? got[k] : pic[k] * (i < 12 ? 0.8 : 0); if (g > 0.04) B.set(i, j, now ? C.white : C.green, now ? g : g * 0.8); }
    v.text('Sent. Lamps can be drawn here.', 30, 26, { color: INK }); v.text(gen ? `Arrived, copy ${gen + 1}` : 'Arrived, read from the sound', v.w / 2 + 20, 26, { color: INK }); A.draw(v, { x: 30, y: 44, w, h }); B.draw(v, { x: v.w / 2 + 20, y: 44, w, h }, { levels: 6 }); const y = 44 + h / 2; v.line([[v.w / 2 - 14, y], [v.w / 2 + 6, y]], { color: RED, width: 2 }); v.line([[v.w / 2 + 1, y - 5], [v.w / 2 + 7, y], [v.w / 2 + 1, y + 5]], { color: RED, width: 2 });
    v.text(`Each row is one tone, from ${Math.round(this.f(p, H - 1))} Hz at the bottom to ${Math.round(this.f(p, 0))} Hz at the top`, 30, v.h - 8, { size: 11 });
  },
});
function last(v) { return v.recent(2).findLast((m) => m.col != null); }
