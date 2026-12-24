import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';
import { master, pick, S, wander } from '../../lib/toys.js';

const R = [[1, 2], [1, 1], [9, 8], [7, 6], [5, 4], [4, 3], [3, 2], [7, 4], [2, 1], [5, 2], [3, 1], [4, 1]], on = new Set([1, 4, 6]); let geo = null, hand = false;
demo({
  sample: 'voice', restartOnSample: false,
  presets: {
    'Choir of one': {}, 'Pebble organ': { sample: 'drops', size: 0.03, dens: 90, chord: [1, 3, 6, 8], pos: 0.4, scat: 0.8, smear: 0.4, wash: 0.5 }, 'Glass cathedral': { sample: 'glass', size: 0.35, dens: 40, chord: [0, 1, 6, 9, 11], move: 0.05, smear: 0.93, wash: 0.8 },
    'Septimal cloud': { sample: 'guitar', size: 0.16, dens: 60, chord: [1, 3, 6, 7, 10], rev: 0.5, move: -0.1, smear: 0.6 }, 'Locusts': { sample: 'gravel', size: 0.012, dens: 230, chord: [1, 2, 3, 4, 5], sync: 0.9, scat: 0.1, smear: 0, wash: 0.1 }, 'Slow curtain': { sample: 'strings', size: 0.6, dens: 22, pitch: -12, chord: [1, 6, 8, 9], move: 0.02, breath: 0.9, smear: 0.8, wash: 0.6 },
  },
  controls: {
    pitch: { label: 'All voices', min: -24, max: 24, value: 0, step: 1, unit: 'semitones', rnd: [-12, 7] }, piano: { label: 'Towards piano tuning', min: 0, max: 1, value: 0 },
    pos: { sec: 'Grains', label: 'Position', min: 0, max: 1, value: 0.3 }, move: { label: 'Travel speed', min: -0.5, max: 0.5, value: 0.07, unit: '×' }, size: { label: 'Grain length', min: 0.004, max: 0.8, value: 0.12, log: true, unit: 's', rnd: [0.015, 0.5] }, dens: { label: 'Grains', min: 3, max: 260, value: 70, log: true, unit: 'per second', rnd: [15, 200] }, scat: { label: 'Position scatter', min: 0, max: 1, value: 0.15 }, detune: { label: 'Pitch scatter', min: 0, max: 100, value: 9, unit: 'cents', rnd: [0, 40] }, sync: { label: 'Regular spacing', min: 0, max: 1, value: 0 }, rev: { label: 'Backwards', min: 0, max: 1, value: 0.2 },
    breath: { sec: 'Air', label: 'Voices come and go', min: 0, max: 1, value: 0.35 }, smear: { label: 'Smear', min: 0, max: 0.98, value: 0.3 }, wash: { label: 'Room', min: 0, max: 1, value: 0.35 },
  },
  onPreset(x) { on.clear(); (x.chord ?? [1, 4, 6]).forEach((k) => on.add(k)); }, onShuffle() { on.clear(); on.add(1); for (let i = 0; i < 3; i++) on.add(Math.floor(Math.random() * R.length)); },
  start(a, p) {
    const o = master(a, 1), bus = a.gain(1, null); this.dry = a.gain(1, o); bus.connect(this.dry); this.sm = a.node('freeze', { hold: p.smear, keep: 1, freeze: 0 }, this.wet = a.gain(0, o)); bus.connect(this.sm); this.rv = a.reverb(3.2, { dest: o, wet: 0, bright: 0.45 }); this.dry.connect(this.rv); this.wet.connect(this.rv); const lv = R.map(() => 1), w = R.map(() => wander()); let last = a.now, n = 0; this.lv = lv;
    a.clock(() => { w.forEach((f, i) => { lv[i] = 1 - p.breath + p.breath * f(0.06) ** 2 * 2.2; }); return 0.1; });
    a.clock((t) => { const b = a.sample, D = b.duration; if (!hand) p.pos = (((p.pos + (t - last) * p.move / D) % 1) + 1) % 1; last = t; const ks = [...on]; if (!ks.length) return 0.05; const k = ks[n++ % ks.length], [x, y] = R[k], c = 12 * Math.log2(x / y), st = c + (Math.round(c) - c) * p.piano, r = 2 ** ((p.pitch + st + S(p.detune) / 100) / 12), d = p.size * (0.8 + Math.random() * 0.4), off = clamp((p.pos + S(p.scat) * 0.4) * D, 0, Math.max(0, D - d * r - 0.01)), g = 0.85 * lv[k] / Math.sqrt(Math.max(1, p.dens * p.size * 0.7)); a.play(b, { t, offset: off, dur: d, rate: r, reverse: Math.random() < p.rev, attack: d * 0.48, release: d * 0.48, gain: g * 1.2, pan: S(0.85), dest: bus }); a.mark(t, { k, at: off / D, d, g: lv[k] }); return (p.sync * 1 + (1 - p.sync) * -Math.log(1 - Math.random() * 0.98)) / p.dens; });
  },
  live(a, p) { this.sm.p({ hold: p.smear }); const u = Math.min(1, p.smear * 1.6); a.set(this.dry.gain, 1 - u * 0.75); a.set(this.wet.gain, u * 1.3); a.set(this.rv.wet, p.wash * 0.9); },
  pointer(t, x, y, a, v) { if (!geo) return; if (t === 'down' && y < geo.y) { const k = Math.floor((x - geo.x) / geo.w * R.length); if (k >= 0 && k < R.length) on.has(k) ? on.delete(k) : on.add(k); return; } if (t === 'up') { hand = false; return; } if (t === 'down') hand = true; if (hand) { v.p.pos = clamp((x - geo.x) / geo.w); window.__demo.ctl.pos.set(v.p.pos); } },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, w = W / R.length, yk = 38, hk = 34, h = v.h * 0.28, y = v.h - h - 12; geo = { x: L, w: W, y: yk + hk + 6 }; v.text('Voices, as ratios to the original pitch. Below, where the grains come from.', L, 26, { color: INK }); const ev = v.recent(0.9);
    R.forEach(([m, n], k) => { const o = on.has(k), lit = o && v.playing ? clamp(this.lv?.[k] ?? 1) : 1; v.rect(L + k * w + 2, yk, w - 4, hk, o ? blue(0.35 + 0.65 * lit) : '#f3f3f3'); v.text(n === 1 ? m : `${m}:${n}`, L + (k + 0.5) * w, yk + 22, { align: 'center', color: o ? '#fff' : '#777', weight: 600 }); });
    v.wave(a?.sample, L, y, W, h, 'rgba(52,52,52,.4)'); const D = a?.sample?.duration ?? 4; for (const m of ev) { const u = m.age / m.d; if (u > 1.6) continue; const al = Math.max(0, Math.sin(Math.min(1, u) * Math.PI)) * Math.min(1, 0.3 + m.g * 0.5) + 0.04, x = L + (m.k + 0.5) * w, X = L + (m.at + m.d / D / 2) * W; v.g.beginPath(); v.g.moveTo(x, yk + hk); v.g.bezierCurveTo(x, y - 40, X, yk + hk + 40, X, y + h * 0.3); v.g.strokeStyle = blue(al * 0.7); v.g.lineWidth = 1.3; v.g.stroke(); v.dot(X, y + h * 0.3, 3 * al + 1, blue(al)); }
    v.line([[L + p.pos * W, y], [L + p.pos * W, y + h]], { color: RED, width: 2 }); if (v.playing) window.__demo.ctl.pos.set(p.pos);
  },
});
