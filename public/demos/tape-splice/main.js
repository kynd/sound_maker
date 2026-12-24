import { demo, INK, BLUE, RED, FAINT, LINE, blue, mtof, clamp } from '../../lib/demo.js';

const SEC = [{ n: 'Motorik', c: INK }, { n: 'Organ', c: BLUE }, { n: 'Mallets', c: RED }, { n: 'Dub', c: '#2f8f83' }]; let g = [], cur = 0, tape = [], want = null, wear = 0;
const go = (a, p, t, k) => { if (k === cur && tape.length) k = (cur + 1 + Math.floor(Math.random() * 3)) % 4; cur = k; const x = p.fade; g.forEach((q, i) => { q.gain.cancelScheduledValues(t); q.gain.setTargetAtTime(i === k ? 1 : 0, t, Math.max(0.0004, x / 4)); }); tape.push({ t, k }); if (tape.length > 60) tape.shift(); if (x < 0.03) a.play(a.noiseBuffer('white'), { t: t - 0.002, dur: 0.012, gain: 0.25, attack: 0, release: 0.008, offset: Math.random() }); };
demo({
  samples: ['drums'],
  controls: { every: { label: 'Average section', min: 0.25, max: 16, value: 4, log: true, unit: 's' }, fade: { label: 'Crossfade', min: 0, max: 2, value: 0, unit: 's' }, grid: { label: 'Cut on the beat', toggle: true, value: false }, wear: { label: 'Damaged tape', min: 0, max: 1, value: 0.35 }, cut: { label: 'Splice now', button: true } },
  start(a, p) {
    const out = a.filter('lowpass', 9000, 0.4); this.lp = out; g = SEC.map(() => a.gain(0, out)); tape = []; const s = 0.15;
    const n = a.ctx.createGain(); this.drop = out;
    a.clock((t, i) => { const q = i % 16, b = Math.floor(i / 16) % 4, r = [40, 40, 43, 38][b]; // every section keeps running silently, like tracks on one tape
      a.play(a.tone('kick', { f: 54, sweep: 100, decay: 0.14 }), { t, gain: q % 4 === 0 || q === 10 ? 0.6 : 0, dest: g[0] }); if (q % 8 === 4) a.play(a.tone('noiseHit', { f: 1900, q: 0.6, decay: 0.12, mode: 'band' }), { t, gain: 0.35, dest: g[0] }); if (q % 2 === 0) { a.play(a.tone('noiseHit', { f: 8000, decay: 0.04 }), { t, gain: 0.14, dest: g[0] }); a.play(a.tone('pluck', +mtof(r + (q === 14 ? 7 : 0)).toFixed(1), { damp: 0.6, bright: 0.25, dur: 1 }), { t, dur: 0.27, gain: 0.6, dest: g[0] }); }
      if (q === 0) for (const m of [[52, 59, 64, 66], [52, 59, 64, 66], [55, 59, 62, 69], [50, 57, 62, 66]][b]) for (const [h, w] of [[1, 1], [2, 0.5], [3, 0.3]]) { const e = a.gain(0, g[1]), z = a.osc('sine', mtof(m) * h * (1 + Math.random() * 0.002), e, t); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.08 * w, t + 0.12); e.gain.setValueAtTime(0.08 * w, t + 2.35); e.gain.linearRampToValueAtTime(0, t + 2.6); z.stop(t + 2.7); }
      const M = [64, 71, 76, 0, 74, 71, 0, 66, 69, 0]; if (M[i % 10]) a.play(a.tone('struck', 'marimba', +mtof(M[i % 10] + (b === 2 ? 3 : 0)).toFixed(1), { hard: 0.35 }), { t, gain: 0.4, dest: g[2], pan: -0.4 }); if (M[i % 7]) a.play(a.tone('struck', 'vibraphone', +mtof(M[i % 7] - 12).toFixed(1), { hard: 0.2, decay: 0.4 }), { t, gain: 0.3, dest: g[2], pan: 0.4 });
      if (q === 0) a.play(a.samples.drums, { t, rate: 0.5, dur: 2.4, offset: b * 0.6, gain: 0.7, dest: g[3] }); if (q === 6 || q === 14) for (let k = 0; k < 7; k++) a.play(a.tone('epiano', +mtof(r + 24).toFixed(1), { dur: 0.7, bright: 0.7 }), { t: t + k * 0.45, gain: 0.32 * 0.66 ** k, dest: g[3], rate: 1, pan: k % 2 ? 0.5 : -0.5 });
      return s; });
    go(a, p, a.now + 0.05, Math.floor(Math.random() * 4)); let next = a.now + p.every; a.clock((t) => { if (want || t >= next) { go(a, p, t, Math.floor(Math.random() * 4)); want = null; next = t + p.every * (0.3 + Math.random() * 1.4); } if (Math.random() < p.wear * 0.05) { out.frequency.setTargetAtTime(250 + Math.random() * 900, t, 0.004); out.frequency.setTargetAtTime(9000, t + 0.03 + Math.random() * 0.14, 0.01); } return p.grid ? 0.3 : 0.05; });
  },
  press() { want = 1; },
  draw(v, p) {
    const L = 30, W = v.w - 60, y = v.h * 0.36, h = v.h * 0.26, T = 14, mid = L + W * 0.72; v.text('Four pieces running side by side, one of them on the tape', L, 26, { color: INK }); v.line([[L, y - 6], [L + W, y - 6]], { color: LINE }); v.line([[L, y + h + 6], [L + W, y + h + 6]], { color: LINE });
    const tp = tape.length ? tape : [{ t: -9, k: 0 }, { t: -6, k: 2 }, { t: -1.6, k: 1 }], X = (t) => mid - (v.t - t) / T * W; v.g.save(); v.g.beginPath(); v.g.rect(L, 0, W, v.h); v.g.clip(); tp.forEach((q, i) => { const x1 = X(q.t), x2 = i < tp.length - 1 ? X(tp[i + 1].t) : mid, s = 14; if (x2 < L - 20) return; v.line([[x1 + s, y], [x2 + (i < tp.length - 1 ? s : 0), y], [x2 - (i < tp.length - 1 ? s : 0), y + h], [x1 - s, y + h]], { fill: SEC[q.k].c, width: 0, close: true }); v.line([[x1 + s, y - 3], [x1 - s, y + h + 3]], { color: '#fff', width: 3 }); if (x2 - x1 > 70) v.text(SEC[q.k].n, Math.max(L + 8, x1 + 18), y + h / 2 + 4, { color: '#fff' }); }); v.g.restore();
    v.rect(mid, y, L + W - mid, h, '#f4f4f4'); v.rect(mid - 8, y + h + 10, 16, 20, INK); v.text('Head', mid, y + h + 46, { align: 'center', size: 11 }); SEC.forEach((q, i) => { const on = v.playing && i === cur, x = L + i * 92; v.rect(x, v.h - 26, 10, 10, on ? q.c : '#ddd'); v.text(q.n, x + 16, v.h - 17, { size: 11, color: on ? q.c : '#aaa' }); });
  },
});
