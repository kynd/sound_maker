import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';
import { master, echo } from '../../lib/toys.js';

const C = [INK, BLUE, RED], g = [0, 1, 2].map(() => ({ t: 0, L: 1, u: 0 })), at = [0.08, 0.3, 0.55]; let hand = -1, box;
demo({
  sample: 'piano', restartOnSample: false,
  presets: {
    'Slow drift': { sample: 'piano', len: 1.6, b: 1.01, c: 0.985, soft: 0.5 }, 'Three against four': { sample: 'guitar', len: 0.9, b: 0.75, c: 1.5, soft: 0.05, pb: 12, pc: -12, at: [0.02, 0.21, 0.44] }, 'Crowd of one': { sample: 'voice', len: 0.42, b: 1.037, c: 0.957, soft: 0.25, pb: 0.3, pc: -0.3, wash: 0.35 },
    'Buzzing wheel': { sample: 'gong', len: 0.055, b: 1.25, c: 1.5, soft: 0.15, pb: 0, pc: 0, crawl: 0.25 }, 'Glacier': { sample: 'strings', len: 2.4, b: 1.31, c: 0.77, soft: 0.95, pb: -12, pc: 7, wash: 0.6, tone: 2500 }, 'Turned around': { sample: 'epiano', len: 0.62, b: 1.5, c: 2.02, soft: 0.1, pc: -5, rb: true, rc: true, wash: 0.25 },
  },
  controls: {
    len: { label: 'First loop', min: 0.03, max: 3, value: 1.1, log: true, unit: 's', rnd: [0.2, 2] }, soft: { label: 'Soft seams', min: 0, max: 1, value: 0.3 }, crawl: { label: 'Loops crawl forward', min: 0, max: 1, value: 0.06 }, wash: { label: 'Room', min: 0, max: 1, value: 0.2 }, tone: { label: 'Tone', min: 300, max: 14000, value: 12000, log: true, unit: 'Hz', rnd: [1500, 14000] },
    b: { sec: 'Second', label: 'Length', min: 0.25, max: 4, value: 1.02, log: true, unit: '× the first', rnd: [0.6, 1.8] }, pb: { label: 'Pitch', min: -24, max: 24, value: 0, step: 0.1, unit: 'semitones', rnd: [-12, 12] }, vb: { label: 'Level', min: 0, max: 1, value: 0.8, rnd: [0.5, 1] }, rb: { label: 'Backwards', toggle: true, value: false },
    c: { sec: 'Third', label: 'Length', min: 0.25, max: 4, value: 0.98, log: true, unit: '× the first', rnd: [0.6, 1.8] }, pc: { label: 'Pitch', min: -24, max: 24, value: -12, step: 0.1, unit: 'semitones', rnd: [-12, 12] }, vc: { label: 'Level', min: 0, max: 1, value: 0.7, rnd: [0.4, 1] }, rc: { label: 'Backwards', toggle: true, value: false },
  },
  onPreset(x) { [0.08, 0.3, 0.55].forEach((d, k) => { at[k] = x.at?.[k] ?? d; }); }, onShuffle() { at.forEach((_, k) => { at[k] = Math.random() * 0.8; }); },
  start(a, p) {
    const o = master(a, 0.85); this.lp = a.filter('lowpass', p.tone, 0.5, o); this.rv = a.reverb(2.4, { dest: o, wet: p.wash }); this.lp.connect(this.rv);
    g.forEach((q, k) => a.clock((t) => { const L = p.len * [1, p.b, p.c][k], r = 2 ** ([0, p.pb, p.pc][k] / 12), D = a.sample.duration, x = p.soft * 0.5, d = L * (1 + x); if (hand !== k) at[k] = (at[k] + p.crawl * L * 0.12 / D) % 1; const off = at[k] * Math.max(0, D - d * r - 0.02); a.play(a.sample, { t, offset: off, dur: d, rate: r, reverse: [false, p.rb, p.rc][k], attack: Math.max(0.002, L * x), release: Math.max(0.003, L * x), gain: 0.62 * [1, p.vb, p.vc][k], pan: [0, -0.75, 0.75][k], dest: this.lp }); a.mark(t, { k }); q.t = t; q.L = L; q.w = d * r / D; return L; }, 0.05));
  },
  live(a, p) { a.set(this.lp.frequency, p.tone); a.set(this.rv.wet, p.wash * 1.2); },
  pointer(t, x, y, a, v) { if (t === 'up') { hand = -1; return; } const u = clamp((x - box.x) / box.w); if (t === 'down') { hand = at.map((q, k) => [Math.abs(q - u), k]).sort((m, n) => m[0] - n[0])[0][1]; } if (hand >= 0) at[hand] = u; },
  draw(v, p, a) {
    const cx = v.w * 0.24, cy = v.h * 0.54, R = Math.min(v.h * 0.4, v.w * 0.2), x = v.w * 0.5, W = v.w - x - 30, b = a?.sample; box = { x, w: W }; v.text('Three grooves, and where they were cut. Each cut can be dragged.', 30, 26, { color: INK });
    g.forEach((q, k) => { const L = p.len * [1, p.b, p.c][k], u = v.playing ? ((v.t - q.t) / q.L % 1 + 1) % 1 : 0, r = R * (1 - k * 0.28), d = b?.getChannelData(0), pts = []; for (let i = 0; i <= 200; i++) { const f = i / 200, w = q.w ?? 0.15, s = d ? d[Math.floor((at[k] * (1 - w) + f * w) * d.length)] ?? 0 : Math.sin(i * (0.6 + k * 0.3)) * Math.exp(-f * 3) * 0.6, an = f * TAU - TAU / 4, rr = r + clamp(s, -1, 1) * R * 0.1; pts.push([cx + Math.cos(an) * rr, cy + Math.sin(an) * rr]); } v.line(pts, { color: C[k], width: 1.1 }); const an = u * TAU - TAU / 4; v.dot(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 6, C[k]);
      const y = 44 + (v.h - 60) * (0.44 + k * 0.19), h = (v.h - 60) * 0.15; v.line([[x, y + h], [x + W, y + h]], { color: LINE }); for (const m of v.recent(6)) if (m.k === k) v.rect(x + W - m.age / 6 * W, y, 2, h, C[k]); v.text(L < 0.1 ? `${(L * 1000).toFixed(0)} ms` : `${L.toFixed(2)} s`, x + 2, y + 11, { size: 10, color: C[k] }); });
    const h = (v.h - 60) * 0.36; v.wave(b, x, 44, W, h, 'rgba(52,52,52,.45)'); at.forEach((q, k) => { v.line([[x + q * W, 42], [x + q * W, 46 + h]], { color: C[k], width: 2.5 }); v.dot(x + q * W, 42, 5, C[k]); });
  },
});
