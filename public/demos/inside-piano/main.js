import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, mtof } from '../../lib/demo.js';

const N = 34, F = (i) => mtof(26 + i * 1.5), amp = new Float32Array(N); let lastX = null, lastT = 0, bow = [], tool = 'pluck'; const G = { pluck: 'Plectrum', rub: 'Rub across', scrape: 'Scrape along', ebow: 'E-bow', knock: 'Knock the frame' };
const act = (a, p, kind, i, t, y = 0.5, sp = 1) => {
  const f = F(i), o = this_.o; amp[i] = 1;
  if (kind === 'pluck') a.play(a.tone('piano', +f.toFixed(1), { dur: 4, vel: 0.9, muted: p.mute }), { t, gain: 0.35, dest: o, pan: i / N * 1.4 - 0.7 });
  else if (kind === 'rub') a.play(a.tone('pluck', +f.toFixed(1), { damp: 0.15 + p.mute * 0.7, bright: 0.07, pos: 0.4, dur: 5 }), { t, gain: 0.22, attack: 0.03, dest: o, pan: i / N * 1.4 - 0.7 });
  else if (kind === 'scrape') { // fingernail along a wound string: one tick per winding
    const n = 26, up = Math.random() < 0.5; let q = t; for (let k = 0; k < n; k++) { const u = up ? k / n : 1 - k / n; a.play(a.tone('struck', 'bar', +(900 + u * 2600).toFixed(0), { decay: 0.03, hard: 0.7 }), { t: q, gain: 0.1 + Math.random() * 0.07, dest: o, pan: i / N * 1.4 - 0.7 }); q += (0.007 + 0.016 * Math.random() * 0.4 + 0.012 * (1 - u)) / sp; } a.play(a.tone('piano', +f.toFixed(1), { dur: 4, vel: 0.5, muted: p.mute }), { t, gain: 0.14, attack: 0.1, dest: o }); }
  else if (kind === 'ebow') { const g = a.gain(0, o), d = 4 + Math.random() * 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + d * 0.45); g.gain.linearRampToValueAtTime(0, t + d); for (const [h, w] of [[1, 1], [2, 0.22], [3, 0.1]]) { const s = a.osc('sine', f * 2 * h * (1 + Math.random() * 0.0015), a.gain(w, g), t); s.stop(t + d + 0.1); } a.mark(t, { i, kind, d }); return; }
  else { a.play(a.tone('struck', 'membrane', 62, { decay: 0.8, hard: 0.2 }), { t, gain: 0.5, dest: o }); for (let k = 0; k < 12; k++) a.play(a.tone('pluck', +F(k * 2).toFixed(1), { damp: 0.2, bright: 0.1, dur: 5 }), { t: t + 0.01, gain: 0.05, dest: o }); }
  a.mark(t, { i, kind, d: 1.2 });
}; const this_ = {};
demo({
  controls: { tool: { label: 'Tool', options: G, value: 'scrape' }, mute: { label: 'Hand on the strings', min: 0, max: 1, value: 0.15 }, reso: { label: 'Soundboard', min: 0, max: 1, value: 0.5 }, dens: { label: 'Activity', min: 0.1, max: 4, value: 0.8, log: true, unit: '/s' }, auto: { label: 'Play by itself', toggle: true, value: true } },
  start(a, p) { this_.o = a.gain(1); const rv = a.reverb(3.2, { bright: 0.25, wet: 0 }); this_.o.connect(rv); this_.wet = rv.wet; const K = ['pluck', 'rub', 'scrape', 'scrape', 'ebow', 'ebow', 'knock'];
    a.clock((t) => { if (p.auto) { const k = K[Math.floor(Math.random() * K.length)], i = Math.floor(Math.random() * N); if (k === 'rub') { const d = Math.random() < 0.5 ? 1 : -1; for (let j = 0; j < 9; j++) act(a, p, 'rub', clamp(i + j * d, 0, N - 1), t + j * 0.045); } else act(a, p, k, i, t); } return Math.max(0.08, -Math.log(1 - Math.random()) / p.dens); }); },
  live(a, p) { a.set(this_.wet, p.reso * 0.5); },
  pointer(t, x, y, a, v) { const i = clamp(Math.floor((x - 40) / (v.w - 80) * N), 0, N - 1); if (t === 'down' || (t === 'drag' && i !== lastX && ['rub', 'pluck'].includes(v.p.tool))) act(a, v.p, v.p.tool, i, a.now); lastX = i; },
  draw(v, p) {
    const L = 40, W = v.w - 80, y0 = 44, y1 = v.h - 20; v.text('Strings under the lid. Each can be touched.', L, 26, { color: INK }); v.rect(L - 14, y0 - 6, W + 28, 6, '#ddd'); v.line([[L - 14, y1], [L + W * 0.45, y1 - 12], [L + W + 14, y1 - (v.h - 70) * 0.34]], { color: '#ccc', width: 6 }); const ev = v.recent(8);
    for (let i = 0; i < N; i++) { const x = L + (i + 0.5) / N * W, end = y1 - 6 - Math.max(0, i / N - 0.42) * (v.h - 70) * 0.55, m = ev.filter((q) => q.i === i && q.age < q.d).at(-1), s = m ? (m.kind === 'ebow' ? Math.sin(m.age / m.d * Math.PI) : Math.exp(-m.age * 2.4)) : 0, pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push([x + Math.sin(u * Math.PI * (m?.kind === 'scrape' ? 9 : 2)) * Math.sin(v.t * 45) * 7 * s, y0 + (end - y0) * u]); } v.line(pts, { width: 2.8 - i / N * 2, color: s > 0.03 ? (m.kind === 'ebow' ? RED : BLUE) : INK });
      if (m?.kind === 'scrape' && m.age < 0.5) v.dot(x, y0 + (end - y0) * (0.2 + m.age), 6, BLUE); }
  },
});
