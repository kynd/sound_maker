import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

let cuts = [], of = null, key = '', order = [];
function analyse(b, p) { // equal slices, or slices at sudden rises of energy
  const k = p.n + p.cut; if (of === b && key === k) return; of = b; key = k; const n = Math.round(p.n), D = b.duration;
  if (p.cut === 'even') cuts = Array.from({ length: n }, (_, i) => i / n * D);
  else { const d = b.getChannelData(0), H = 512, e = []; for (let i = 0; i + H < d.length; i += H) { let s = 0; for (let j = 0; j < H; j++) s += d[i + j] ** 2; e.push(Math.log(s + 1e-4)); }
    const r = e.map((x, i) => [i, i > 1 ? x - (e[i - 1] + e[i - 2]) / 2 : 9]).sort((x, y) => y[1] - x[1]), pick = []; for (const [i] of r) { if (pick.length >= n) break; if (pick.every((q) => Math.abs(q - i) > 7)) pick.push(i); } cuts = pick.sort((x, y) => x - y).map((i) => Math.max(0, i * H / b.sampleRate - 0.006)); }
  order = cuts.map((_, i) => i);
}
const seg = (b, i) => [cuts[i], (cuts[i + 1] ?? b.duration) - cuts[i]];
const fire = (a, p, i, t, dur) => { const [at, L] = seg(a.sample, i), back = Math.random() < p.rev, r = Math.random() < p.oct ? [0.5, 2, 1.5][Math.floor(Math.random() * 3)] : 1, d = Math.min(L / r, dur * p.gate); a.play(a.sample, { t, offset: at, dur: d, rate: r, reverse: back, gain: 0.75, attack: 0.002, release: 0.008 }); a.mark(t, { i, back, d, r }); };
demo({
  sample: 'drums', restartOnSample: false,
  controls: {
    cut: { label: 'Cut at', options: { even: 'Equal steps', onset: 'Attacks' }, value: 'even' }, n: { label: 'Slices', min: 2, max: 64, value: 16, step: 1, log: true }, step: { label: 'Step', min: 0.04, max: 0.8, value: 0.15, log: true, unit: 's' },
    shuffle: { label: 'Out of order', min: 0, max: 1, value: 0.35 }, stut: { label: 'Repeat a slice', min: 0, max: 1, value: 0.25 }, rev: { label: 'Reversed', min: 0, max: 1, value: 0.15 }, oct: { label: 'Changed speed', min: 0, max: 1, value: 0.08 }, gate: { label: 'Slice gate', min: 0.05, max: 1, value: 0.95 },
  },
  start(a, p) {
    let k = 0, rep = 0, cur = 0;
    a.clock((t) => { analyse(a.sample, p); const n = cuts.length; if (rep > 0) rep--; else { cur = Math.random() < p.shuffle ? Math.floor(Math.random() * n) : k % n; if (Math.random() < p.stut * 0.5) rep = 1 + Math.floor(Math.random() * 6); } k++; const div = rep > 0 && Math.random() < 0.4 ? 2 : 1; fire(a, p, Math.min(cur, n - 1), t, p.step / div); if (div === 2) fire(a, p, Math.min(cur, n - 1), t + p.step / 2, p.step / 2); return p.step; });
  },
  pointer(t, x, y, a, v) { if (t !== 'down') return; analyse(a.sample, v.p); const at = (x - 30) / (v.w - 60) * a.sample.duration; let i = 0; cuts.forEach((c, k) => { if (c <= at) i = k; }); fire(a, v.p, i, a.now, 1); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, S = a?.sample; if (S) analyse(S, p); const D = S?.duration ?? 1, h = v.h * 0.5;
    v.text('Slices of the recording. Each one can be clicked.', L, 26, { color: INK }); v.wave(S, L, 40, W, h);
    (S ? cuts : Array.from({ length: p.n }, (_, i) => i / p.n)).forEach((c) => { const x = L + c / D * W; v.line([[x, 40], [x, 40 + h]], { color: FAINT, width: 1 }); });
    const y = 56 + h, H = v.h - y - 10, T = 5; v.score(T, L, y, W, H, (m, x, Y, k) => { if (x > L + W) return; const q = Y((m.i + 0.5) / Math.max(1, cuts.length)), c = m.back ? RED : m.r !== 1 ? BLUE : INK; v.rect(x, q - 2, Math.max(2, Math.min(m.d, m.age) * k), 4, c); });
    if (v.playing) for (const m of v.recent(1)) if (m.age < m.d) { const [at, l] = seg(S, m.i); v.rect(L + at / D * W, 40, l / D * W, h, m.back ? 'rgba(217,88,59,.18)' : blue(0.16)); }
    v.legend(L + 6, y + 14, ['Order of play:', '#777'], ['forwards', INK], ['reversed', RED], ['changed speed', BLUE]);
  },
});
