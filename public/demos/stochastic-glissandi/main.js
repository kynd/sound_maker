import { demo, INK, BLUE, FAINT, LINE, blue, clamp, mtof } from '../../lib/demo.js';

const N = 32; let from = [], to = [], tA = 0, tB = 1, vo = [], hist = []; const G = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.707; };
const SH = { fan: (i) => 24 + i / N * 72, cross: (i) => 96 - i / N * 72, point: (i) => 57 + i * 0.02, cluster: (i) => 60 + i * 0.5, low: (i) => 28 + i * 0.4, high: (i) => 88 + i * 0.35 };
demo({
  controls: { mode: { label: 'Movement', options: { planes: 'Ruled surfaces', cloud: 'Cloud of speeds' }, value: 'planes' }, dur: { label: 'Length of a slide', min: 0.5, max: 14, value: 5, log: true, unit: 's' }, temp: { label: 'Temperature', min: 0, max: 40, value: 12, unit: 'semitones/s' }, dens: { label: 'Players', min: 2, max: 32, value: 32, step: 1 }, trem: { label: 'Tremolo', min: 0, max: 1, value: 0.25 }, dark: { label: 'Brightness', min: 400, max: 9000, value: 3000, log: true, unit: 'Hz' } },
  start(a, p) {
    hist = []; const o = a.gain(1.1); this.f = a.filter('lowpass', p.dark, 0.5, o); this.f.connect(a.reverb(1.8, { wet: 0.3 })); vo = Array.from({ length: N }, (_, i) => { const g = a.gain(0.05, a.pan(i / N * 1.6 - 0.8, this.f)), tr = a.gain(1, g), z = a.osc('sawtooth', mtof(57), tr, a.now + Math.random() * 0.06); const l = a.osc('triangle', 9 + Math.random() * 5, a.gain(0, tr.gain)); return { g, z, tr, m: 57 + i * 0.02, vel: 0 }; }); this.lf = vo.map((q, i) => { const d = a.gain(0, q.tr.gain); a.osc('triangle', 8 + (i * 0.7) % 6, d); return d; });
    let cur = 'point', tn = 0; from = vo.map((_, i) => SH.point(i)); to = from; tA = a.now; tB = a.now;
    a.clock((t) => { if (p.mode === 'planes') { if (t >= tB) { from = vo.map((q) => q.m); const ks = Object.keys(SH).filter((k) => k !== cur); cur = ks[Math.floor(Math.random() * ks.length)]; const flip = Math.random() < 0.4; to = vo.map((_, i) => SH[cur](flip ? N - 1 - i : i)); tA = t; tB = t + p.dur * (0.7 + Math.random() * 0.6); } const u = clamp((t - tA) / (tB - tA)); vo.forEach((q, i) => { q.m = from[i] + (to[i] - from[i]) * u; }); }
      else vo.forEach((q) => { if (Math.random() < 0.05 / p.dur * 2.5) q.vel = G() * p.temp; q.m += q.vel * 0.05; if (q.m < 30 || q.m > 98) { q.vel *= -1; q.m = clamp(q.m, 30, 98); } });
      vo.forEach((q, i) => { q.z.frequency.setTargetAtTime(mtof(q.m), t, 0.02); q.g.gain.setTargetAtTime(i < p.dens ? 0.32 / Math.sqrt(p.dens) * (q.m > 80 ? 0.6 : 1) : 0, t, 0.1); }); hist.push({ t, m: vo.map((q) => q.m) }); if (hist.length > 260) hist.shift(); return 0.05; });
  },
  live(a, p) { a.set(this.f.frequency, p.dark); this.lf.forEach((g) => a.set(g.gain, p.trem * 0.9)); vo.forEach((q) => a.set(q.tr.gain, 1 - p.trem * 0.45)); },
  draw(v, p) {
    const L = 30, W = v.w - 60, y0 = 40, H = v.h - 56, T = 10, Y = (m) => y0 + H - (m - 22) / 78 * H; v.text('One line for each string player', L, 26, { color: INK }); v.rect(L, y0, W, H, null, LINE);
    if (!hist.length) { for (let i = 0; i < N; i++) { v.line([[L, Y(SH.cluster(i))], [L + W * 0.5, Y(SH.cross(i))]], { width: 0.8 }); v.line([[L + W * 0.5, Y(SH.cross(i))], [L + W, Y(57 + i * 0.1)]], { width: 0.8 }); } return; }
    const h = hist.filter((q) => v.t - q.t < T && q.t <= v.t); for (let i = 0; i < Math.round(p.dens); i++) { const pts = h.map((q) => [L + W - (v.t - q.t) / T * W, Y(q.m[i])]); if (pts.length > 1) { v.line(pts, { color: 'rgba(52,52,52,.7)', width: 0.9 }); v.dot(pts.at(-1)[0], pts.at(-1)[1], 2.2, BLUE); } }
  },
});
