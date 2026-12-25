import { demo, rig, cut, SAMPLES, AMT, REL, SPEED, AIR, INK, BLUE, RED, LINE, blue, clamp, inside, pick } from '../../lib/rig.js';

const R = rig({ a: ['One', BLUE, 0.9], b: ['The other', INK, 0.9], lost: ['What the loser said', '#8a63b8', 0.8, { type: 'bandpass', f: (p) => p.tone, q: () => 0.7 }] }, [['a', 'b', 'duck', (p) => p.push, { sens: (p) => p.temper * 2.4 * (1 - p.bias * 0.8), post: true }], ['b', 'a', 'duck', (p) => p.push, { sens: (p) => p.temper * 2.4 * (1 + p.bias * 0.8), post: true }], ['a', 'lost', 'mod', () => 1, { id: 'b', verb: 'fed by', post: true }], ['b', 'lost', 'mod', () => 1, { id: 'a', verb: 'fed by', post: true }]], { time: (p) => p.time, gain: 0.9 });
const OT = ['strings', 'voice', 'guitar', 'drums', 'gravel', 'epiano']; let tilt = 0, tv = 0;
demo({
  sample: 'voice', samples: OT, restartOnSample: false,
  presets: {
    'Voice against orchestra': {}, 'Two drummers, one stool': { sample: 'drums', other: 'drums', lenA: 0.6, lenB: 0.85, sb: 0.7, rel: 0.12, push: 1, temper: 2.2, keep: 0.4 }, 'Polite conversation': { sample: 'guitar', other: 'epiano', push: 0.6, rel: 1.2, temper: 0.8, lenA: 3, lenB: 4, wash: 0.5 }, 'Stones have opinions': { sample: 'voice', sa: 0.6, other: 'gravel', temper: 2, bias: 0.3, lenA: 1.4, keep: 0.85, tone: 700 },
    'Same words, half speed': { sample: 'voice', other: 'voice', sb: 0.5, lenA: 2.2, lenB: 2.2, rel: 0.35, push: 1, keep: 0.6 }, 'Echo gets the last word': { sample: 'epiano', other: 'strings', keep: 0.95, time: 0.52, l_lost: 1.4, l_a: 0.6, l_b: 0.5, temper: 1.8, tone: 2200, wash: 0.4 },
  },
  controls: {
    at: AMT('Part of it', 0.05), lenA: { label: 'Length', min: 0.2, max: 5, value: 2.7, log: true, unit: 's' }, sa: SPEED(1), other: { sec: 'Other', label: 'Other sound', options: Object.fromEntries(OT.map((k) => [k, SAMPLES[k]])), value: 'strings' }, atB: AMT('Part of it', 0.2), lenB: { label: 'Length', min: 0.2, max: 5, value: 1.9, log: true, unit: 's' }, sb: SPEED(1),
    push: { sec: 'Between', ...AMT('Pushes the other down', 0.95, [0.5, 1]) }, temper: { label: 'Temper', min: 0.2, max: 4, value: 1.4, log: true, unit: '×' }, bias: { label: 'Who is stronger', min: -1, max: 1, value: 0, rnd: [-0.5, 0.5] }, rel: REL(0.25),
    keep: { sec: 'Loser', ...AMT('Keeps muttering', 0.65, [0.2, 0.9]) }, time: { label: 'Again after', min: 0.04, max: 1.2, value: 0.31, log: true, unit: 's' }, tone: CUT0(1300), ...AIR(0.1, 0.25), ...R.levels,
  },
  start(a, p) {
    const L = R.start(a, p), send = a.gain(1, null), d = this.d = a.delay(p.time, null, 2), fb = this.fb = a.gain(0, null), sh = a.shaper((x) => Math.tanh(x * 1.3), L.lost); send.connect(d).connect(sh); sh.connect(fb).connect(d);
    for (const k of ['a', 'b']) { const g = a.gain(0, send); L[k].connect(g); R.mod[k].connect(g.gain); }
    const run = (k, at, len, sp, buf) => a.clock((t) => { const n = p[len], r = p[sp]; a.play(cut(a, buf(), (p[at] + (Math.random() < 0.25 ? Math.random() * 0.3 : 0)) % 1, n * r), { t, rate: r, dur: n + 0.015, attack: 0.015, release: 0.015, pan: k === 'a' ? -0.35 : 0.35, dest: L[k] }); return n; }); run('a', 'at', 'lenA', 'sa', () => a.sample); run('b', 'atB', 'lenB', 'sb', () => a.samples[p.other]);
  },
  live(a, p) { a.set(this.fb.gain, p.keep * 0.92); a.set(this.d.delayTime, p.time, 0.1); R.live(a, p); },
  pointer(t, x, y, a, v) { if (t === 'down' && R.tap(x, y)) return; const b = R.area(v); if (t !== 'up' && inside(b, x, y)) window.__demo.set('bias', clamp((x - b.x) / b.w * 2 - 1, -1, 1)); },
  draw(v, p) { const b = R.area(v), cx = b.x + b.w / 2, cy = b.y + b.h * 0.6, ea = v.playing ? R.env(0) : 0.55, eb = v.playing ? R.env(1) : 0.3; tv = tv * 0.82 + ((ea - eb) * -0.42 - tilt) * 0.08; tilt = v.playing ? tilt + tv : -0.14; const l = b.w * 0.38, s = Math.sin(tilt), c = Math.cos(tilt), A = [cx - l * c, cy - 50 - l * s], B = [cx + l * c, cy - 50 + l * s]; v.text('Whoever is louder holds the other down. Dragging sideways takes sides.', 30, 26, { color: INK }); v.line([[cx, cy - 50], [cx - 26, cy + 40], [cx + 26, cy + 40]], { close: true, fill: '#f0f0f0', color: '#ccc' }); v.line([[b.x, cy + 40], [b.x + b.w, cy + 40]], { color: LINE }); v.line([A, B], { width: 5 }); const wa = 14 + ea * 34, wb = 14 + eb * 34; v.dot(A[0], A[1] - wa, wa, BLUE); v.dot(B[0], B[1] - wb, wb, INK); const x = cx + p.bias * l; v.dot(x, cy + 40, 6, RED); v.text(p.bias < -0.05 ? 'the first is favored' : p.bias > 0.05 ? 'the second is favored' : 'nobody is favored', cx, cy + 66, { align: 'center', size: 11 }); R.draw(v, p); },
});
function CUT0(value) { return { label: 'Tone of the muttering', min: 200, max: 6000, value, log: true, unit: 'Hz' }; }
