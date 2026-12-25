import { demo, rig, cut, chord, deg, steps, AMT, REL, CUT, AIR, SCALE, ROOT, INK, BLUE, RED, LINE, blue, clamp, S, pick } from '../../lib/rig.js';

const R = rig({ harp: ['Harp', INK, 0.9], cloud: ['Cloud', BLUE, 0.9, { f: (p) => p.cut }], hum: ['Hum', '#8a63b8', 0.7] }, [['harp', 'cloud', 'duck', (p) => p.shy, { rel: (p) => p.back, sens: 5 }], ['harp', 'hum', 'duck', (p) => p.shy2, { rel: (p) => p.back * 1.8, sens: 5 }], ['harp', 'cloud', 'mod', () => 1, { id: 'far', verb: 'thinned by', rel: (p) => p.back }]], { time: () => 0.47, gain: 0.95 });
let N = 14, vib = Array(20).fill(-9), last0 = 0; const INS = { pluck: 'Plucked strings', piano: 'Piano', glass: 'Glass', prep: 'Muted piano' };
demo({
  sample: 'breath', restartOnSample: false,
  presets: {
    'After the note': {}, 'Shy choir': { sample: 'voice', rest: 5, back: 2.5, ins: 'piano', scale: 'pure', wash: 0.6, cut: 3000 }, 'Impatient crowd': { sample: 'gravel', rest: 1.2, back: 0.25, grains: 45, size: 0.05, ins: 'prep', notes: 3 }, 'Long corridor': { rest: 9, back: 6, notes: 2, ins: 'piano', sample: 'strings', wash: 0.85, root: 33, shy2: 1, echo: 0.4 },
    'No room for silence': { rest: 0.4, notes: 9, back: 3, sample: 'drops', scale: 'penta', ins: 'pluck', l_harp: 0.75 }, 'Glass and wind': { ins: 'glass', sample: 'bowed', rest: 3.5, back: 1.2, root: 57, scale: 'hira', cut: 6000, wash: 0.5 },
  },
  controls: {
    grains: { label: 'Grains', min: 2, max: 60, value: 22, log: true, unit: 'per second' }, size: { label: 'Grain size', min: 0.03, max: 0.8, value: 0.24, log: true, unit: 's' }, cut: CUT(4200),
    shy: { sec: 'Between', ...AMT('Cloud is shy', 1, [0.6, 1]) }, shy2: AMT('Hum is shy', 0.9), back: { label: 'Dares to come back in', min: 0.1, max: 10, value: 2, log: true, unit: 's', rnd: [0.4, 5] },
    ins: { sec: 'Harp', label: 'Played on', options: INS, value: 'pluck' }, notes: { label: 'Notes in a phrase', min: 1, max: 12, value: 4, step: 1 }, rest: { label: 'Silence after it', min: 0.2, max: 15, value: 3.5, log: true, unit: 's', rnd: [1, 6] }, pace: { label: 'Between notes', min: 0.05, max: 1, value: 0.24, log: true, unit: 's' }, auto: { label: 'Plays by itself', toggle: true, value: true, rnd: false }, scale: SCALE('hira'), root: ROOT(45), ...AIR(0.2, 0.4), ...R.levels,
  },
  hit(a, p, t, i, g = 1) { const f = deg(p.scale, i, p.root), b = p.ins === 'pluck' ? a.tone('pluck', f, { damp: 0.4, dur: 3 }) : p.ins === 'glass' ? a.tone('struck', 'glass', f, { hard: 0.4 }) : a.tone('piano', f, { dur: 4, vel: 0.55, muted: p.ins === 'prep' ? 0.85 : 0 }); a.play(b, { t, attack: 0, gain: 0.55 * g, pan: i / N - 0.5, dest: R.L.harp }); vib[i] = t; },
  start(a, p) {
    const L = R.start(a, p), hum = chord(a, L.hum, 3, 'triangle', 0.24); vib.fill(-9); let left = 0, i = 5, thin = a.gain(1, L.cloud);
    a.clock((t) => { if (!p.auto) return 0.1; if (!left) { left = Math.max(1, Math.round(p.notes * (0.6 + Math.random() * 0.8))); i = 2 + Math.random() * 9 | 0; } i = clamp(i + pick([-2, -1, -1, 1, 1, 2, 3]), 0, N - 1); this.hit(a, p, t, i, 0.6 + Math.random() * 0.4); left--; return left ? p.pace * pick([1, 1, 1, 2]) : p.rest * (0.6 + Math.random() * 0.8); }, 0.3);
    a.clock((t) => { hum.set([deg(p.scale, 0, p.root - 12), deg(p.scale, 2, p.root - 12), deg(p.scale, 3, p.root)], t, 1.5); return 1; });
    a.clock((t) => { const e = R.env(2), b = a.sample, d = p.size * (0.5 + Math.random()), D = Math.max(0.01, b.duration - d * 1.6), den = p.grains * (0.12 + 0.88 * (1 - e)); a.play(b, { t, offset: Math.random() * D, dur: d, rate: pick([0.5, 1, 1, 1.5]) * (1 + S(0.01)), attack: d * 0.45, release: d * 0.5, gain: 1.15 / Math.sqrt(1 + p.grains * p.size), pan: S(0.95), dest: thin }); return 1 / den; });
  },
  live: R.live,
  pointer(t, x, y, a, v) { if (t === 'down' && R.tap(x, y)) return; if (t === 'up') { last0 = -1; return; } const b = R.area(v), k = Math.floor((x - b.x) / b.w * N); if (k >= 0 && k < N && (t === 'down' || k !== last0)) { this.hit(a, v.p, a.now, k); last0 = k; } },
  draw(v, p) { const b = R.area(v), e = v.playing ? R.env(0) : 0.35, q = (1 - e * p.shy); v.text('The strings can be strummed. The cloud waits until they are quiet.', 30, 26, { color: INK }); v.rect(b.x, b.y, b.w, b.h, null, LINE); v.g.save(); v.g.beginPath(); v.g.rect(b.x, b.y, b.w, b.h); v.g.clip(); for (let i = 0; i < 70; i++) { const u = (i * 0.618) % 1, w = (i * 0.377) % 1, side = i % 2 ? 1 : -1, d = (0.5 - w * 0.5 * (0.15 + q * 0.95)) * b.w * side; v.dot(b.x + b.w / 2 + side * b.w * 0.52 - d * 0 - side * w * b.w * 0.5 * (0.08 + q), b.y + u * b.h + Math.sin(v.t * 0.6 + i) * 8, 2 + (i % 5) * (0.5 + q), blue(0.08 + q * 0.32)); } v.g.restore(); for (let i = 0; i < N; i++) { const x = b.x + (i + 0.5) / N * b.w, y1 = b.y + 14 + i * b.h * 0.022, y2 = b.y + b.h - 14, g = v.playing ? Math.max(0, 1 - (v.t - vib[i]) / 1.4) * (v.t >= vib[i] ? 1 : 0) : 0, am = Math.sin(v.t * 80) * g * 5; v.line(Array.from({ length: 16 }, (_, k) => [x + Math.sin(k / 15 * Math.PI) * am, y1 + k / 15 * (y2 - y1)]), { color: g > 0.02 ? RED : INK, width: 1.5 }); } R.draw(v, p); },
});
