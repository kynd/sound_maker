import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, fadeEdges } from '../../lib/demo.js';
import { master, S } from '../../lib/toys.js';

let buf = null, gens = [], gen = 0, renew = true, holes = []; const pk = (x) => { const o = new Float32Array(220), st = Math.floor(x.length / 220); for (let i = 0; i < 220; i++) for (let j = 0; j < st; j += 5) o[i] = Math.max(o[i], Math.abs(x[i * st + j])); return o; };
demo({
  sample: 'strings', restartOnSample: false,
  presets: {
    'Falling off the tape': {}, 'Rusting drums': { sample: 'drums', len: 2, wear: 0.35, holes: 0.7, sat: 0.6, smear: 0.05, drift: 0, fresh: 0 }, 'Fog rolls in': { sample: 'piano', len: 3.2, wear: 0.2, holes: 0, smear: 0.85, sat: 0.1, drift: 0.1, wash: 0.5 }, 'Sinking': { sample: 'voice', len: 2.4, drift: -0.7, smear: 0.4, wear: 0.15, holes: 0.1, wash: 0.4 },
    'Layer upon layer': { sample: 'guitar', len: 1.7, fresh: 0.75, every: 2, wear: 0.25, smear: 0.25, holes: 0.1, drift: 0 }, 'Only the hum stays': { sample: 'epiano', len: 1.2, thin: 0.7, wear: 0.7, smear: 0.3, sat: 0.9, holes: 0.2, speed: 0.5 },
  },
  controls: {
    at: { label: 'Loop starts at', min: 0, max: 1, value: 0.1 }, len: { label: 'Length of the loop', min: 0.15, max: 4, value: 2.6, log: true, unit: 's', rnd: [0.5, 3.5] }, renew: { label: 'Fresh tape', button: true },
    wear: { sec: 'Decay', label: 'Highs wear off', min: 0, max: 1, value: 0.3 }, thin: { label: 'Lows wear off', min: 0, max: 1, value: 0.08 }, holes: { label: 'Flakes fall off', min: 0, max: 1, value: 0.4 }, smear: { label: 'Smear', min: 0, max: 1, value: 0.2 }, sat: { label: 'Saturation', min: 0, max: 1, value: 0.25 }, drift: { label: 'Pitch sinks or climbs', min: -1, max: 1, value: -0.04, unit: 'semitones per turn', rnd: [-0.3, 0.3] }, hiss: { label: 'Hiss collects', min: 0, max: 1, value: 0.1 },
    fresh: { sec: 'Machine', label: 'New sound on top', min: 0, max: 1, value: 0, rnd: [0, 0.5] }, every: { label: 'Every', min: 1, max: 8, value: 3, step: 1, unit: 'turns' }, speed: { label: 'Tape speed', min: 0.25, max: 2, value: 1, log: true, unit: '×', rnd: [0.6, 1.4] }, double: { label: 'Second head', min: 0, max: 1, value: 0.2 }, wash: { label: 'Room', min: 0, max: 1, value: 0.25 },
  },
  restart: ['at', 'len'],
  onPreset() { renew = true; }, onShuffle() { renew = true; },
  cut(a, p, at) { const d = a.sample.getChannelData(0), n = Math.floor(Math.min(p.len, a.sample.duration * 0.98) * a.sr), s = Math.floor(at * (d.length - n)), x = d.slice(s, s + n); let e = 0; for (const q of x) e += q * q; const g = Math.min(4, 0.16 / (Math.sqrt(e / n) + 1e-5)); for (let i = 0; i < n; i++) x[i] = clamp(x[i] * g, -1, 1); return x; },
  wearOut(a, p, x) { // one more pass over the tape
    const n = x.length, y = new Float32Array(n), r = 2 ** (p.drift / 12), cf = 1 - Math.exp(-6.2832 * 16000 * (1 - p.wear) ** 1.7 / a.sr - 0.02), ch = 1 - Math.exp(-6.2832 * (8 + p.thin ** 2 * 260) / a.sr); let lp = 0, hp = 0, e0 = 0, e1 = 0; const D = [0.0113, 0.0297, 0.0531].map((s) => Math.floor(s * a.sr * (0.7 + Math.random() * 0.6))), sm = p.smear * 0.55, k = 1 + p.sat * 2.5, ang = Math.random() * 6.28, wob = p.wear * 0.0006 * a.sr;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const pos = (i * r + Math.sin(i / n * 6.2832 * 3 + ang) * wob + n * 2) % n, j = Math.floor(pos), u = pos - j; let s = x[j] * (1 - u) + x[(j + 1) % n] * u; if (sm > 0.01) s = s * (1 - sm * 0.6) + sm * 0.62 * (x[(j - D[0] + n) % n] + x[(j - D[1] + n) % n] - x[(j - D[2] + n) % n]); lp += (s - lp) * cf; hp += (lp - hp) * ch; if (pass) { s = lp - hp; s = Math.tanh(s * k) / Math.tanh(k) * (0.75 + 0.25 / k); y[i] = s + (Math.random() - 0.5) * p.hiss * 0.006; e1 += s * s; e0 += x[i] * x[i]; } }
    const g = clamp(Math.sqrt(e0 / (e1 + 1e-9)), 0.5, 2.2) * 0.997; for (let i = 0; i < n; i++) y[i] *= g;
    const m = p.holes * 5; for (let h = 0; h < m; h++) if (Math.random() < 0.6) { const c = Math.floor(Math.random() * n), w = Math.floor((0.004 + Math.random() ** 2 * 0.09) * a.sr), dp = 0.35 + Math.random() * 0.6; for (let i = -w; i < w; i++) y[(c + i + n) % n] *= 1 - dp * (0.5 + 0.5 * Math.cos(Math.PI * i / w)); holes.push([c / n, w / n, gen]); } if (holes.length > 160) holes.splice(0, 40); return y;
  },
  start(a, p) {
    const o = master(a, 0.95); this.rv = a.reverb(2.8, { dest: o, wet: 0 }); const bus = a.gain(1, o); bus.connect(this.rv); this.h2 = a.gain(0, a.pan(0.7, bus)); let x = this.cut(a, p, p.at), at = p.at; gens = [pk(x)]; holes = []; gen = 0; renew = false;
    a.clock((t, i) => { if (renew) { x = this.cut(a, p, p.at); gens = [pk(x)]; holes = []; gen = 0; renew = false; } else if (i) { x = this.wearOut(a, p, x); gen++; if (p.fresh > 0.02 && gen % Math.round(p.every) === 0) { at = Math.random(); const z = fadeEdges(this.cut(a, p, at), a.sr, 0.05, 0.1); for (let j = 0; j < x.length; j++) x[j] = Math.tanh(x[j] * (1 - p.fresh * 0.35) + (z[j] ?? 0) * p.fresh); } gens.push(pk(x)); if (gens.length > 40) gens.shift(); }
      const f = Math.floor(0.012 * a.sr), n = x.length, y = new Float32Array(n + f); y.set(x); for (let j = 0; j < f; j++) { const u = j / f; y[j] = x[j] * u; y[n + j] = x[j] * (1 - u); } buf = a.buffer(y); const L = n / a.sr / p.speed; a.play(buf, { t, rate: p.speed, attack: 0, release: 0, gain: 0.95, dest: bus }); a.play(buf, { t: t + L * 0.375, rate: p.speed * 0.5, attack: 0.05, release: 0.2, dur: L * 1.6, gain: 0.8, dest: this.h2 }); a.mark(t, { L, gen }); return L; });
  },
  live(a, p, k) { a.set(this.rv.wet, p.wash); a.set(this.h2.gain, p.double); if (k === 'sample') renew = true; }, press() { renew = true; },
  draw(v, p) {
    const L = 30, W = v.w - 60, y0 = 44, H = v.h - 58, R = 15, h = H / (R + 3), m = v.recent(12).at(-1), G = m?.gen ?? 0; v.text(v.playing ? `Turn ${G + 1}. Every line is one pass of the same tape.` : 'Every line is one pass of the same tape', L, 26, { color: INK }); const lag = Math.max(0, gen - G), show = gens.slice(0, gens.length - lag).slice(-R);
    (show.length ? show : Array.from({ length: 6 }, (_, k) => Float32Array.from({ length: 220 }, (_, i) => Math.max(0.03, Math.abs(Math.sin(i * 0.21)) * Math.exp(-((i % 55) / 30)) * (0.8 - k * 0.1))))).forEach((g, k, all) => { const last = k === all.length - 1, y = y0 + (last ? k * h : k * h) + (last ? h * 2 : h * 0.5), hh = last ? h * 3.4 : h * 0.85, al = last ? 0.95 : 0.2 + 0.4 * k / all.length; v.g.fillStyle = last ? BLUE : `rgba(52,52,52,${al})`; for (let i = 0; i < 220; i++) { const q = Math.min(1, g[i] * 1.3) * hh / 2; v.g.fillRect(L + i / 220 * W, y - q, Math.max(1, W / 220 - 0.8), q * 2 + 0.6); } if (last && m && v.playing) { const X = L + Math.min(1, m.age / m.L) * W; v.line([[X, y - hh / 2 - 4], [X, y + hh / 2 + 4]], { color: RED, width: 2 }); } });
  },
});
