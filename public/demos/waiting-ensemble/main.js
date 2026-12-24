import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

const P = ['Breath', 'Bowed metal', 'Low string', 'Clicks', 'High tone'].map((name) => ({ name, until: 0, want: Math.random() * 0.5, heard: 0 })); const log = []; let act = 0;
const PLAY = [
  (a, t, d, g, o) => a.play(a.samples.breath, { t, offset: Math.random() * 0.8, dur: d, rate: 0.6 + Math.random() * 0.6, gain: 1 * g, attack: d * 0.35, release: d * 0.5, dest: o, pan: -0.7 }),
  (a, t, d, g, o) => a.play(a.samples.bowed, { t, offset: 1 + Math.random() * 3, dur: d, rate: 0.5 + Math.random() * 0.9, gain: 0.45 * g, attack: d * 0.5, release: d * 0.4, dest: o, pan: 0.6 }),
  (a, t, d, g, o) => a.play(a.tone('piano', [41.2, 55, 73.4, 61.7][Math.floor(Math.random() * 4)], { dur: 6, vel: 0.3 }), { t, dur: d + 2, gain: 0.42 * g, release: 1.5, dest: o, pan: 0.2 }),
  (a, t, d, g, o) => { let q = t; while (q < t + d) { a.play(a.tone('noiseHit', { f: 2600, q: 4, decay: 0.006, mode: 'band' }), { t: q, gain: 0.7 * g * Math.random(), dest: o, pan: -0.3, rate: 0.7 + Math.random() * 0.6 }); q += 0.03 + Math.random() ** 3 * 0.7; } },
  (a, t, d, g, o) => a.blip([2093, 2349, 3136, 1760][Math.floor(Math.random() * 4)], { t, dur: d, gain: 0.1 * g, attack: d * 0.4, dest: o, pan: 0.9 }),
];
demo({
  samples: ['breath', 'bowed'],
  controls: { tol: { label: 'Tolerance', min: 0, max: 4, value: 1, step: 1, fmt: (x) => Math.round(x) === 0 ? 'only alone' : `with ${Math.round(x)} other${x >= 1.5 ? 's' : ''}` }, pat: { label: 'Patience', min: 0.5, max: 30, value: 7, log: true, unit: 's' }, len: { label: 'Length of a sound', min: 0.3, max: 12, value: 3.5, log: true, unit: 's' }, lv: { label: 'Loudness', min: 0.1, max: 1, value: 0.55 } },
  start(a, p) {
    const o = a.gain(1.9); o.connect(a.reverb(2.4, { wet: 0.35, bright: 0.3 })); log.length = 0; P.forEach((q) => { q.until = 0; q.want = Math.random() * 0.7; }); P[Math.floor(Math.random() * 5)].want = 0.97;
    a.clock((t) => { const now = P.filter((q) => q.until > t).length; act = now; for (const [i, q] of P.entries()) { if (q.until > t) continue; if (now > p.tol) { q.want = Math.max(0, q.want - 0.02); q.block = true; continue; } q.block = false; q.want += 0.05 / p.pat * (0.4 + Math.random() * 1.6) * 0.8; if (q.want >= 1 && P.filter((z) => z.until > t).length <= p.tol) { const d = p.len * (0.4 + Math.random() * 1.3); PLAY[i](a, t, d, p.lv, o); q.until = t + d; q.want = Math.random() * 0.3; log.push({ i, t, d }); if (log.length > 200) log.shift(); } } return 0.05; });
  },
  draw(v, p) {
    const L = 130, W = v.w - L - 70, T = 40, rh = (v.h - 60) / 5; v.text('Forty seconds of play', L, 26, { color: INK }); v.text('Wish to play', v.w - 24, 26, { align: 'right', size: 11 });
    P.forEach((q, i) => { const y = 38 + rh * i; v.text(q.name, L - 14, y + rh / 2 + 4, { align: 'right', color: INK }); v.rect(L, y + 4, W, rh - 8, '#f7f7f7'); const w = v.playing ? q.want : 0.3 + i * 0.1; v.rect(v.w - 54, y + 4, 30, rh - 8, null, LINE); v.rect(v.w - 54, y + 4 + (rh - 8) * (1 - clamp(w)), 30, (rh - 8) * clamp(w), q.block && v.playing ? '#ccc' : blue(0.7)); });
    for (const e of log) { const x1 = L + W - (v.t - e.t) / T * W, x2 = Math.min(L + W, x1 + e.d / T * W), y = 38 + rh * e.i; if (x2 < L || x1 > L + W) continue; v.rect(Math.max(L, x1), y + 4, x2 - Math.max(L, x1), rh - 8, e.t + e.d > v.t ? BLUE : 'rgba(52,52,52,.6)'); }
  },
});
