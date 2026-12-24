import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU, fadeEdges } from '../../lib/demo.js';
import { master, echo } from '../../lib/toys.js';

let vs = [], ph = 0, box; const bell = (u, w) => Math.exp(-(((u - 0.5) / w) ** 2)), SPAN = 7;
demo({
  sample: 'drums',
  presets: {
    'Always accelerating': {}, 'Falling choir': { sample: 'voice', rise: -0.07, len: 1.4, width: 0.2, wash: 0.4 }, 'Siren without end': { sample: 'strings', rise: 0.16, len: 0.6, gap: '7', width: 0.24, wash: 0.5 }, 'Stairs down': { sample: 'piano', rise: -0.2, len: 1.1, stairs: 1, wash: 0.3, echo: 0.3 },
    'Boiling': { sample: 'drops', rise: 0.3, len: 0.35, gap: '7', width: 0.3, ring: 0.4, wash: 0.2 }, 'Standing still': { sample: 'gong', rise: 0, len: 2.5, width: 0.3, wash: 0.6, gap: '12' },
  },
  controls: {
    at: { label: 'Loop starts at', min: 0, max: 1, value: 0 }, len: { label: 'Length of the loop', min: 0.03, max: 4, value: 2, log: true, unit: 's', rnd: [0.2, 2.5] }, back: { label: 'Backwards', toggle: true, value: false },
    rise: { sec: 'Slide', label: 'Rise', min: -0.6, max: 0.6, value: 0.06, step: 0.005, unit: 'octaves/s', rnd: [-0.3, 0.3] }, stairs: { label: 'In steps', min: 0, max: 1, value: 0 }, gap: { label: 'Copies are apart by', options: { 12: 'An octave', 7: 'A fifth', 4: 'A third' }, value: '12' }, width: { label: 'Width of the window', min: 0.05, max: 0.45, value: 0.19 }, center: { label: 'Middle of the window', min: -2, max: 2, value: 0, unit: 'octaves', rnd: [-0.8, 1] },
    ring: { sec: 'Color', label: 'Ring modulation', min: 0, max: 1, value: 0 }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.1 }, wash: { label: 'Room', min: 0, max: 1, value: 0.15 },
  },
  restart: ['at', 'len', 'back', 'gap'],
  start(a, p) {
    const o = master(a, 0.9), bus = this.dry = a.gain(1, o), inp = a.gain(1, bus), rm = a.gain(0, this.wet = a.gain(0, o)); inp.connect(rm); this.mo = a.osc('sine', 90, rm.gain); this.e = echo(a, { t: 0.31, dest: o }); this.rv = a.reverb(2.5, { dest: o, wet: 0 }); inp.connect(this.e); inp.connect(this.rv);
    const src = a.sample, d = src.getChannelData(0), n = Math.min(d.length - 10, Math.floor(p.len * a.sr)), s = Math.floor(p.at * (d.length - n)), x = fadeEdges(d.slice(s, s + n), a.sr, 0.002, Math.min(0.02, p.len * 0.1)); if (p.back) x.reverse(); const b = a.buffer(x), N = Math.ceil(SPAN * 12 / +p.gap), sp = 1 / N;
    vs = Array.from({ length: N }, (_, i) => { const g = a.gain(0, inp), q = a.ctx.createBufferSource(); q.buffer = b; q.loop = true; q.connect(g); q.start(a.now + 0.02, 0); a.keep(q); return { g, q, u: null }; }); let lastR = 0, soft = 0; ph = 0;
    a.clock((t) => { ph = (ph + p.rise * 0.02 / SPAN + 10) % 1; const st = Math.round(ph * SPAN * 6) / (SPAN * 6), shift = p.stairs > 0.02 ? ph + (st - ph) * p.stairs : ph; vs.forEach((q, i) => { const u = (i * sp + shift) % 1, r = 2 ** ((u - 0.5) * SPAN + p.center), l = u < 0.02 || u > 0.98 ? 0 : bell(u, p.width); if (q.u != null && Math.abs(u - q.u) > 0.5) q.q.playbackRate.setValueAtTime(clamp(r, 0.02, 40), t); else q.q.playbackRate.setTargetAtTime(clamp(r, 0.02, 40), t, 0.012); q.u = u; q.lv = l; q.g.gain.setTargetAtTime(l * 0.62 * Math.sqrt(12 / N) * Math.sqrt(0.2 / p.width) / 1.1, t, 0.02); }); this.mo.frequency.setTargetAtTime(60 * 2 ** ((ph * SPAN) % 1), t, 0.02); return 0.02; });
  },
  live(a, p) { a.set(this.dry.gain, 1 - p.ring * 0.8); a.set(this.wet.gain, p.ring * 1.3); a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.6); a.set(this.rv.wet, p.wash); },
  pointer(t, x, y, a, v) { if (!box) return; const c = window.__demo; if (t === 'up') return; c.set('center', clamp(((x - box.x) / box.w - 0.5) * SPAN * 0.6, -2, 2)); c.set('width', clamp((box.b - y) / box.h * 0.4 + 0.05, 0.05, 0.45)); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, b = v.h - 34, H = b - 50; box = { x: L, w: W, b, h: H }; v.legend(L, 26, ['Copies of one loop,', BLUE], ['and the window they pass. The window can be dragged.', INK]); const off = p.center / SPAN / 1.0, X = (u) => L + u * W, E = [], N = Math.ceil(SPAN * 12 / +p.gap); for (let i = 0; i <= 160; i++) E.push([X(i / 160), b - bell(i / 160, p.width) * H]); v.line([[L, b], ...E, [L + W, b]], { fill: '#f6f6f6', color: INK, width: 1.5 });
    for (let i = 0; i < N; i++) { const u = v.playing ? vs[i]?.u ?? 0 : (i + 0.3) / N, l = bell(u, p.width), r = 2 ** ((u - 0.5) * SPAN + p.center), w = Math.max(3, Math.min(W * 0.2, 34 / r ** 0.6)), h = l * H * 0.86; v.g.globalAlpha = 0.15 + l * 0.85; v.g.save(); v.g.beginPath(); v.g.rect(X(u) - w / 2, b - h, w, h); v.g.clip(); const n = Math.min(40, Math.max(2, Math.round(3 * r + 2))); for (let j = 0; j < n; j++) v.rect(X(u) - w / 2, b - h + ((j / n + (v.playing ? (v.t * r / p.len) % 1 : 0) / n) % 1) * h, w, Math.max(1, h / n * 0.45), BLUE); v.g.restore(); v.rect(X(u) - w / 2, b - h, w, h, null, BLUE); v.g.globalAlpha = 1; if (l > 0.12) v.text(r.toFixed(r < 1 ? 2 : 1) + '×', X(u), b + 15, { size: 10, align: 'center', color: FAINT }); }
  },
});
