import { demo, INK, BLUE, LINE, blue, clamp } from '../../lib/demo.js';

let hand = null; const S = (x) => (Math.random() * 2 - 1) * x;
demo({
  sample: 'voice', restartOnSample: false,
  controls: {
    pos: { label: 'Position', min: 0, max: 1, value: 0.3 }, move: { label: 'Travel speed', min: -1, max: 1, value: 0.12, unit: '×' }, size: { label: 'Grain length', min: 0.004, max: 0.6, value: 0.09, log: true, unit: 's' }, dens: { label: 'Grains', min: 2, max: 220, value: 45, log: true, unit: '/s' },
    jit: { label: 'Position scatter', min: 0, max: 1, value: 0.12 }, pitch: { label: 'Pitch', min: -24, max: 24, value: 0, step: 1, unit: 'semitones' }, spread: { label: 'Pitch scatter', min: 0, max: 1, value: 0.04 }, rev: { label: 'Reversed grains', min: 0, max: 1, value: 0.2 },
  },
  start(a, p) {
    const rv = a.reverb(1.8, { wet: 0.25 }), g = a.gain(1); g.connect(rv); let last = a.now;
    a.clock((t) => {
      const b = a.sample, D = b.duration; if (!hand) { p.pos = (((p.pos + (t - last) * p.move / D) % 1) + 1) % 1; } last = t;
      const at = clamp(p.pos + S(p.jit) * 0.3), chord = p.spread > 0.5 ? [0, 7, 12, -12][Math.floor(Math.random() * 4)] * 100 * (p.spread - 0.5) * 2 : 0, rate = 2 ** ((p.pitch * 100 + S(p.spread) * 200 + chord) / 1200), d = p.size * (0.7 + Math.random() * 0.6), off = clamp(at * D, 0, Math.max(0, D - d * rate - 0.01)), rev = Math.random() < p.rev;
      a.play(b, { t, offset: off, dur: d, rate, reverse: rev, attack: d * 0.45, release: d * 0.45, gain: 0.85 / Math.sqrt(Math.max(1, p.dens * p.size * 0.8)), pan: S(0.8), dest: g }); a.mark(t, { at: off / D, d, rate, rev });
      return -Math.log(1 - Math.random() * 0.98) / p.dens;
    });
  },
  pointer(t, x, y, a, v) { hand = t !== 'up'; v.p.pos = clamp((x - 30) / (v.w - 60)); if (hand) window.__demo.ctl.pos.set(v.p.pos); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, h = v.h * 0.42, y = v.h - h - 14; v.text('Grains, higher when they play faster. The waveform can be dragged.', L, 26, { color: INK }); v.wave(a?.sample, L, y, W, h, 'rgba(52,52,52,.4)');
    const D = a?.sample?.duration ?? 5; for (const m of v.playing ? v.recent(0.8) : []) { const u = m.age / m.d; if (u > 1.3) continue; const x = L + m.at * W, w = Math.max(4, m.d * m.rate / D * W), q = y - 16 - clamp((Math.log2(m.rate) + 2.2) / 4.4) * (y - 62), al = Math.max(0, Math.sin(Math.min(1, u) * Math.PI)); const pts = []; for (let i = 0; i <= 12; i++) pts.push([x + i / 12 * w, q - Math.sin(i / 12 * Math.PI) * 26 * al]); v.line(pts, { color: m.rev ? `rgba(217,88,59,${al})` : blue(al), width: 1.6 }); v.rect(x, y, w, h, blue(0.05 * al)); }
    const x = L + p.pos * W; v.line([[x, y], [x, y + h]], { color: BLUE, width: 2 }); if (v.playing) window.__demo.ctl.pos.set(p.pos);
  },
});
