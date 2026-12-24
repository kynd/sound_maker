import { demo, INK, BLUE, RED, FAINT, LINE, blue, TAU, clamp } from '../../lib/demo.js';

const N = 11, LO = 20; let vs = [], ph = 0; const W8 = (u, w) => Math.exp(-(((u - 0.46) / w) ** 2));
demo({
  controls: { rate: { label: 'Rise', min: -0.5, max: 0.5, value: 0.08, unit: 'oct/s', step: 0.005 }, step: { label: 'Distance between tones', options: { 12: 'Octave', 8: 'Minor sixth', 7: 'Fifth', 4: 'Major third' }, value: '12' }, width: { label: 'Width of the window', min: 0.08, max: 0.45, value: 0.22 }, shape: { label: 'Tones', options: ['sine', 'triangle', 'sawtooth'], value: 'sine' }, beat: { label: 'Pulse that also speeds up', toggle: true, value: false } },
  restart: ['step'],
  start(a, p) {
    const o = a.gain(0.32), n = Math.ceil(10 * 12 / +p.step), sp = +p.step / 12 / 10; vs = Array.from({ length: n }, () => { const g = a.gain(0, o); return { g, z: a.osc(p.shape, 100, g) }; }); this.n = n; this.sp = sp; ph = 0; a.clock((t) => { ph = (ph + p.rate * 0.02 / 10 / sp + 1) % 1; vs.forEach((q, i) => { const u = (i + ph) * sp, f = LO * 2 ** (u * 10), jump = q.u != null && Math.abs(u - q.u) > sp * 0.5; q.u = u; if (jump) { q.g.gain.setTargetAtTime(0, t, 0.001); q.z.frequency.setValueAtTime(Math.min(f, 19000), t + 0.01); } else q.z.frequency.setTargetAtTime(Math.min(f, 19000), t, 0.02); q.lv = u < 0.01 || u > 0.97 ? 0 : W8(u, p.width) * (p.shape === 'sawtooth' ? 0.35 : 1); q.g.gain.setTargetAtTime(q.lv * 0.55 * Math.sqrt(sp * 10) / Math.sqrt(p.width / 0.22), t, 0.02); }); return 0.02; });
    const bp = [0, 1, 2, 3, 4]; bp.forEach((k) => { a.clock((t) => { const u = ((k + (t - a.t0) * 0.09 * Math.sign(p.rate || 1)) % 5 + 5) % 5, r = 0.7 * 2 ** u; if (p.beat) a.play(a.tone('struck', 'bar', 900, { decay: 0.02, hard: 0.3 }), { t, gain: 0.6 * Math.sin(Math.PI * u / 5) ** 2 + 0.001, rate: 0.8 + u * 0.1 }); return 1 / r; }); });
  },
  live(a, p) { vs.forEach((q) => { q.z.type = p.shape; }); },
  draw(v, p) {
    const cx = v.w * 0.24, cy = v.h * 0.54, R = v.h * 0.4, sp = +p.step / 120, n = Math.ceil(1 / sp), h = v.playing ? ph : 0.3; v.text('One turn is an octave', 24, 26, { color: INK }); const pts = []; for (let i = 0; i <= 600; i++) { const u = i / 600, an = u * 10 * TAU - TAU / 4, r = R * (0.1 + 0.9 * u); pts.push([cx + Math.cos(an) * r, cy + Math.sin(an) * r]); } v.line(pts, { color: '#ddd', width: 1 });
    const x = v.w * 0.5, W = v.w - x - 40, y0 = v.h - 40, H = v.h - 96; v.legend(x, 26, ['Tones move,', BLUE], ['the window stays', INK]); const e = []; for (let i = 0; i <= 200; i++) e.push([x + i / 200 * W, y0 - W8(i / 200, p.width) * H]); v.line([[x, y0], ...e, [x + W, y0]], { fill: '#f5f5f5', color: INK, width: 1.5 });
    for (let i = 0; i < n; i++) { const u = (i + h) * sp; if (u > 1) continue; const l = W8(u, p.width), an = u * 10 * TAU - TAU / 4, r = R * (0.1 + 0.9 * u); v.dot(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 2 + l * 8, blue(0.15 + l * 0.85)); v.line([[x + u * W, y0], [x + u * W, y0 - l * H]], { color: blue(0.2 + l * 0.8), width: 3 }); } v.text('20 Hz', x, y0 + 16, { size: 10, color: FAINT }); v.text('20 kHz', x + W, y0 + 16, { size: 10, color: FAINT, align: 'right' }); if (p.rate) { const s = Math.sign(p.rate); v.line([[x + W / 2 - 20 * s, y0 + 14], [x + W / 2 + 20 * s, y0 + 14], [x + W / 2 + 13 * s, y0 + 9]], { color: BLUE }); }
  },
});
