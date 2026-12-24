import { demo, INK, BLUE, RED, FAINT, LINE, blue, mtof, TAU } from '../../lib/demo.js';

const CELL = [57, 64, 69, 71, 64, 57, 72, 71, 64, 69, 62, 71]; let ph = [], hold = 0;
demo({
  sample: 'voice',
  controls: { mat: { label: 'Material', options: { piano: 'Two pianos', tape: 'Two tape loops' }, value: 'piano' }, drift: { label: 'Second is faster by', min: 0, max: 5, value: 0.9, unit: '%' }, lock: { label: 'Rest at each step', toggle: true, value: true }, tempo: { label: 'Speed', min: 0.4, max: 2, value: 1, log: true, unit: '×' }, loop: { label: 'Tape loop length', min: 0.2, max: 2.5, value: 0.95, unit: 's' }, sync: { label: 'Back to unison', button: true } },
  restart: ['mat', 'loop'],
  start(a, p) {
    ph = [0, 0]; const o = a.gain(0.95); let off = 0; hold = 0; const L = p.mat === 'piano' ? 12 : 1;
    if (p.mat === 'piano') { const nxt = [0, 0], c = [0, 0]; a.clock((t) => { const dt = 0.01, sp = 1 / 0.115 * p.tempo; let d = p.drift / 100 * sp * dt; if (p.lock) { if (hold > 0) { hold -= dt; d = 0; } else if (Math.floor(off + d * 3) > Math.floor(off)) { off = Math.floor(off + d * 3); hold = 5; d = 0; } else d *= 3; } off += d; ph[0] += sp * dt; ph[1] = ph[0] + off; [0, 1].forEach((k) => { const i = Math.floor(ph[k]); if (i >= c[k]) { c[k] = i + 1; const frac = (ph[k] - i) / sp; a.play(a.tone('piano', +mtof(CELL[i % 12]).toFixed(1), { dur: 2, vel: 0.55 }), { t: t - Math.min(frac, dt) + dt, dur: 0.5, release: 0.2, gain: 0.34, dest: o, pan: k ? 0.75 : -0.75 }); a.mark(t, { k, i: i % 12 }); } }); return dt; }); }
    else { const at = 0.25, s = [0, 1].map((k) => a.play(a.sample, { loop: true, offset: at, loopStart: at, loopEnd: at + Math.min(p.loop, a.sample.duration - at - 0.05), gain: 0.55, rate: p.tempo, pan: k ? 0.8 : -0.8, dest: o })); this.s = s; a.clock((t) => { let d = p.drift; if (p.lock) { if (hold > 0) { hold -= 0.05; d = 0; } else { const q = Math.floor(off * 12); off += 0.05 * d / 100 * 2 / p.loop * p.tempo; if (Math.floor(off * 12) > q) hold = 4; d *= 2; } } else off += 0.05 * d / 100 / p.loop * p.tempo; s[1].playbackRate.setValueAtTime(p.tempo * (1 + d / 100), t); ph[0] = (ph[0] + 0.05 / p.loop * p.tempo); ph[1] = ph[0] + off; return 0.05; }); }
    this.reset = () => { off = 0; hold = 3; };
  },
  live(a, p, k) { if (p.mat === 'tape' && this.s) a.set(this.s[0].playbackRate, p.tempo, 0.01); },
  press(k, a, p) { if (p.mat === 'piano') this.reset(); else window.__demo.set('mat', 'tape'); },
  draw(v, p, a) {
    const n = p.mat === 'piano' ? 12 : 1, cx = v.w * 0.25, cy = v.h * 0.53, R = v.h * 0.4, d = ((ph[1] - ph[0]) / n % 1 + 1) % 1 || 0, base = v.playing ? (ph[0] / n) % 1 : 0; v.legend(24, 26, ['First player', INK], ['second player', BLUE]);
    v.ring(cx, cy, R, INK, 1); v.ring(cx, cy, R * 0.72, BLUE, 1); for (let i = 0; i < 12; i++) { const h = (CELL[i] - 57) / 15, q = (i / 12 - base) * TAU - TAU / 4, w = ((i / 12 - base - d)) * TAU - TAU / 4; v.dot(cx + Math.cos(q) * R, cy + Math.sin(q) * R, 3 + h * 6, INK); v.dot(cx + Math.cos(w) * R * 0.72, cy + Math.sin(w) * R * 0.72, 3 + h * 6, BLUE); } v.line([[cx, cy - R - 12], [cx, cy - R * 0.55]], { color: RED, width: 2 }); v.text(p.mat === 'piano' ? `${(d * 12).toFixed(1)} steps apart` : `${(d * p.loop * 1000).toFixed(0)} ms apart`, cx, cy + 4, { align: 'center', color: INK });
    const x = v.w * 0.52, W = v.w - x - 30, y0 = 44, H = v.h - 64, rh = H / 12; v.text('The resulting pattern, for every shift', x, 26); for (let s = 0; s < 12; s++) { const on = v.playing && Math.round(d * 12) % 12 === s; if (on) v.rect(x - 4, y0 + s * rh, W + 8, rh, blue(0.12)); for (let i = 0; i < 12; i++) { const X = x + (i + 0.5) / 12 * W, y = y0 + (s + 0.5) * rh; for (const [q, c] of [[CELL[i], INK], [CELL[(i + s) % 12], BLUE]]) v.dot(X, y + rh * 0.36 - (q - 57) / 15 * rh * 0.72, on ? 3 : 2, on ? c : c === INK ? '#aaa' : blue(0.45)); } }
  },
});
