import { demo, INK, BLUE, RED, FAINT, LINE, blue } from '../../lib/demo.js';

const SM = ['voice', 'epiano', 'guitar', 'glass', 'strings', 'breath'], COL = [BLUE, INK, RED, '#2f8f83', '#8a63b8', '#999']; let pat = [];
const fresh = () => { pat = Array.from({ length: 32 }, (_, i) => Math.random() < (i % 4 === 2 ? 0.95 : i % 2 ? 0.45 : 0.6) ? { s: Math.floor(Math.random() * SM.length), at: Math.random() * 0.9, r: [1, 1, 1, 2, 0.5, 1.5][Math.floor(Math.random() * 6)], l: 0.4 + Math.random() * 1.2, rev: Math.random() < 0.2 } : null); }; fresh();
demo({
  samples: SM,
  controls: { len: { label: 'Sliver length', min: 5, max: 260, value: 62, log: true, unit: 'ms' }, dens: { label: 'Slivers', min: 0, max: 1, value: 0.85 }, swing: { label: 'Swing', min: 0, max: 0.6, value: 0.24 }, bpm: { label: 'Tempo', min: 90, max: 140, value: 122, step: 1, unit: 'bpm' }, change: { label: 'Change per bar', min: 0, max: 1, value: 0.15 }, beat: { label: 'Kick and hat', toggle: true, value: true }, neu: { label: 'New cuts', button: true } },
  start(a, p) {
    const o = a.gain(1); a.clock((t, i) => { const s = 15 / p.bpm, q = i % 32; if (q % 16 === 0) for (let k = 0; k < 32; k++) if (Math.random() < p.change * 0.4) { const b = Math.floor(Math.random() * 32);[pat[k], pat[b]] = [pat[b], pat[k]]; }
      if (p.beat) { if (q % 4 === 0) a.play(a.tone('kick', { f: 50, sweep: 130, decay: 0.2 }), { t, gain: 0.75 }); if (q % 4 === 2) a.play(a.tone('noiseHit', { f: 9000, decay: 0.05 }), { t, gain: 0.16 }); if (q % 8 === 4) a.play(a.tone('noiseHit', { f: 2100, q: 0.8, decay: 0.07, mode: 'band' }), { t, gain: 0.3 }); }
      const c = pat[q]; if (c && (q * 0.618 % 1) < p.dens) { const b = a.samples[SM[c.s]], d = p.len / 1000 * c.l; a.play(b, { t, offset: c.at * b.duration * 0.85, dur: d, rate: c.r, reverse: c.rev, gain: [0.65, 0.75, 0.75, 0.6, 0.6, 1][c.s], attack: 0.0008, release: 0.002, pan: Math.sin(q * 2.4) * 0.6, dest: o }); a.mark(t, { q, d }); } return s * (q % 2 ? 1 - p.swing : 1 + p.swing); });
  },
  press() { fresh(); },
  draw(v, p, a) {
    const L = 90, W = v.w - L - 30, rh = (v.h * 0.6 - 40) / SM.length, now = v.recent(0.4).at(-1); v.text('Where each sliver comes from', L, 26, { color: INK });
    SM.forEach((s, k) => { const y = 40 + k * rh; v.text(['Voice', 'E-piano', 'Guitar', 'Glass', 'Strings', 'Breath'][k], L - 12, y + rh / 2 + 4, { align: 'right', size: 11 }); v.wave(a?.samples?.[s], L, y + 2, W, rh - 4, 'rgba(52,52,52,.2)'); pat.forEach((c, i) => { if (!c || c.s !== k || (i * 0.618 % 1) >= p.dens) return; const on = now?.q === i && now.age < 0.15; v.rect(L + c.at * 0.85 * W, y + 2, Math.max(2, p.len / 1000 * c.l * c.r / 7 * W), rh - 4, on ? COL[k] : 'rgba(49,113,222,.35)'); }); });
    const y = v.h * 0.66, h = v.h - y - 24, cw = W / 32; v.text('Order', L - 12, y + h / 2 + 4, { align: 'right', size: 11 }); pat.forEach((c, i) => { const on = now?.q === i && now.age < 0.15; v.rect(L + i * cw + 1, y, cw - 2, h, i % 4 ? '#f6f6f6' : '#ececec'); if (c && (i * 0.618 % 1) < p.dens) v.rect(L + i * cw + 1, y + h * (1 - Math.min(1, 0.3 + c.l * 0.4)), cw - 2, h * Math.min(1, 0.3 + c.l * 0.4), on ? BLUE : COL[c.s]); });
  },
});
