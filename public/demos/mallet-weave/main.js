import { demo, INK, BLUE, RED, FAINT, LINE, blue, mtof, TAU } from '../../lib/demo.js';

const PL = [
  { name: 'Marimba', k: 'marimba', c: RED, n: [45, 0, 52, 57, 0, 52, 59, 0], len: 8 }, { name: 'Vibraphone 1', k: 'vibraphone', c: BLUE, n: [69, 0, 71, 76, 0, 74, 0], len: 7 },
  { name: 'Vibraphone 2', k: 'vibraphone', c: INK, n: [64, 67, 0, 71, 0], len: 5 }, { name: 'Marimba, high', k: 'marimba', c: '#2f8f83', n: [76, 0, 0, 81, 79, 0, 0, 76, 0, 0, 74], len: 11 } ];
demo({
  controls: { bpm: { label: 'Tempo', min: 50, max: 180, value: 112, step: 1, unit: 'bpm' }, players: { label: 'Players', min: 1, max: 4, value: 3, step: 1 }, shift: { label: 'Mode', options: { 0: 'A minor', 1: 'D dorian side', 2: 'F lydian side' }, value: '0' }, trem: { label: 'Vibraphone motor', min: 0, max: 8, value: 4.6, unit: 'Hz' }, drums: { label: 'Drums and bass', toggle: true, value: true }, room: { label: 'Room', min: 0, max: 1, value: 0.35 } },
  start(a, p) {
    const bus = a.gain(0.7), rv = a.reverb(1.6, { wet: 1, bright: 0.45, dest: this.r = a.gain(p.room) }); bus.connect(rv); const vb = a.gain(0.8, bus); this.l = a.osc('sine', p.trem, a.gain(0.22, vb.gain));
    a.clock((t, i) => { const s = 15 / p.bpm, sh = [0, 5, -4][+p.shift]; PL.forEach((q, k) => { if (k >= Math.round(p.players)) return; const n = q.n[i % q.len]; if (!n) return; const acc = i % q.len === 0 ? 1 : 0.68, tt = t + Math.random() * 0.007; let m = n + sh; if (sh === -4 && [59, 71].includes(n)) m += 1; a.play(a.tone('struck', q.k, +mtof(m).toFixed(1), { hard: q.k === 'marimba' ? 0.35 : 0.22, decay: q.k === 'marimba' ? 0.9 : 0.55 }), { t: tt, gain: 0.32 * acc, pan: [-0.5, 0.5, -0.15, 0.75][k], dest: q.k === 'marimba' ? bus : vb }); a.mark(t, { k, i }); });
      if (p.drums) { const q = i % 16; if ([0, 6, 10].includes(q)) a.play(a.tone('kick', { f: 56, sweep: 90, decay: 0.16, click: 0.15 }), { t, gain: 0.5, dest: bus }); if (q === 4 || q === 12) a.play(a.tone('noiseHit', { f: 1900, q: 0.6, decay: 0.11, mode: 'band' }), { t, gain: 0.24, dest: bus }); a.play(a.tone('noiseHit', { f: 7600, decay: q % 4 === 2 ? 0.09 : 0.03, seed: q }), { t, gain: q % 4 ? 0.05 : 0.09, dest: bus }); if ([0, 3, 6, 10, 13].includes(q)) a.play(a.tone('pluck', +mtof([33, 33, 40, 33, 43][[0, 3, 6, 10, 13].indexOf(q)] + sh).toFixed(1), { damp: 0.75, bright: 0.12, pos: 0.3, dur: 1.4 }), { t, gain: 0.62, dur: s * 2.6, release: 0.05 }); } return s; });
  },
  live(a, p) { a.set(this.r.gain, p.room * 0.5); a.set(this.l.frequency, p.trem); },
  draw(v, p) {
    const cx = v.w * 0.28, cy = v.h * 0.53, R = v.h * 0.43, m = v.recent(3), I = m.at(-1)?.i ?? 0, N = Math.round(p.players); v.text('Cycles of 8, 7, 5, and 11 steps', 24, 26, { color: INK });
    PL.slice(0, N).forEach((q, k) => { const r = R * (1 - k * 0.21); v.ring(cx, cy, r, LINE, 1); q.n.forEach((n, j) => { const an = j / q.len * TAU - TAU / 4, on = v.playing && I % q.len === j; v.dot(cx + Math.cos(an) * r, cy + Math.sin(an) * r, n ? (on ? 8 : 5) : 1.5, n ? (on ? q.c : 'rgba(52,52,52,.35)') : '#bbb'); }); const an = (I % q.len) / q.len * TAU - TAU / 4; v.line([[cx + Math.cos(an) * (r - 14), cy + Math.sin(an) * (r - 14)], [cx + Math.cos(an) * (r + 10), cy + Math.sin(an) * (r + 10)]], { color: q.c, width: 1.5 }); });
    const x = v.w * 0.55, W = v.w - x - 24, H = v.h - 60, S = 32; v.rect(x, 40, W, H, null, LINE); for (const e of m) { const u = I - e.i; if (u < 0 || u >= S) continue; const q = PL[e.k], n = q.n[e.i % q.len], X = x + W - (u + 1) / S * W; v.rect(X, 40 + H - (n - 42) / 42 * H, W / S - 2, 6, q.c); if (e.i % q.len === 0) v.line([[X, 40], [X, 40 + H]], { color: q.c, width: 0.5 }); }
    v.legend(x, 26, ...PL.slice(0, N).map((q) => [q.name.replace('Vibraphone', 'Vibes'), q.c]));
  },
});
