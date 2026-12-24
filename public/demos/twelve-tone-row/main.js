import { demo, INK, BLUE, RED, FAINT, LINE, blue, mtof } from '../../lib/demo.js';

let row = [0, 11, 3, 4, 8, 7, 9, 5, 6, 1, 2, 10], cur = null; const mod = (x) => ((x % 12) + 12) % 12, NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const cell = (r, c) => mod(row[c] - row[r] + row[0]); const FORM = { P: 'Original', I: 'Inversion', R: 'Backwards', RI: 'Backwards inversion' };
const pick = (f) => { const k = Math.floor(Math.random() * 12); return Array.from({ length: 12 }, (_, i) => f === 'P' ? [k, i] : f === 'R' ? [k, 11 - i] : f === 'I' ? [i, k] : [11 - i, k]); };
demo({
  controls: { all: { label: 'The row controls', options: { pitch: 'Pitch', time: 'Pitch, duration', all: 'Pitch, duration, loudness, touch' }, value: 'time' }, spread: { label: 'Octave spread', min: 0, max: 3, value: 2, step: 1, unit: 'octaves' }, unit: { label: 'Shortest value', min: 0.03, max: 0.3, value: 0.085, log: true, unit: 's' }, voices: { label: 'Rows at once', min: 1, max: 3, value: 2, step: 1 }, neu: { label: 'New row', button: true } },
  start(a, p) {
    const o = a.gain(1); o.connect(a.reverb(1.8, { wet: 0.3 })); cur = [null, null, null];
    for (let k = 0; k < 3; k++) { let form = 'P', cells = pick('P'), other = pick('P'); a.clock((t, i) => { const j = i % 12; if (k >= Math.round(p.voices)) return 0.3; if (j === 0) { form = Object.keys(FORM)[Math.floor(Math.random() * 4)]; cells = pick(form); other = pick('I'); } const [r, c] = cells[j], pc = cell(r, c), q = cell(...other[j]), z = cell(...other[(j + 5) % 12]); const oct = p.spread ? Math.floor(Math.random() * (p.spread + 1)) : 1, m = 48 + pc + oct * 12 - (p.spread > 2 ? 12 : 0), dur = p.all === 'pitch' ? 4 : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12][q], lv = p.all === 'all' ? 0.12 + z / 11 * 0.5 : 0.36, touch = p.all === 'all' ? (q + z) % 3 : k;
      const b = touch === 0 ? a.tone('piano', +mtof(m).toFixed(1), { dur: 3, vel: 0.3 + lv }) : touch === 1 ? a.tone('pluck', +mtof(m).toFixed(1), { damp: 0.6, bright: 0.4, dur: 2 }) : a.tone('struck', 'glass', +mtof(m).toFixed(1), { hard: 0.25, decay: 0.8 }); a.play(b, { t, gain: lv * 1.25, dur: Math.max(0.14, dur * p.unit * 1.5), release: 0.09, dest: o, pan: [-0.5, 0.5, 0][k] }); a.mark(t, { k, r, c, m, form, d: dur * p.unit }); return dur * p.unit; }, 0.05 + k * 0.4); }
  },
  press() { row = row.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); },
  draw(v, p) {
    const s = Math.min((v.h - 50) / 12, v.w * 0.038), L = 30, T = 36, C = [BLUE, RED, '#2f8f83'], ev = v.recent(1.4); v.text('All 48 forms of one row', L, 24, { color: INK });
    for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) { const x = L + c * s, y = T + r * s, h = ev.filter((m) => m.r === r && m.c === c).at(-1); if (h) { v.g.globalAlpha = Math.max(0, 1 - h.age / 1.4); v.rect(x, y, s - 1, s - 1, C[h.k]); v.g.globalAlpha = 1; } else v.rect(x, y, s - 1, s - 1, r === 0 ? '#ececec' : '#f7f7f7'); v.text(NAMES[cell(r, c)], x + s / 2 - 0.5, y + s / 2 + 4, { align: 'center', size: Math.min(11, s * 0.45), color: h && h.age < 0.6 ? '#fff' : '#666' }); }
    const x = L + 12 * s + 34, W = v.w - x - 24, H = v.h - 54, last = v.recent(4); v.legend(x, 24, ...[0, 1, 2].slice(0, Math.round(p.voices)).map((k) => [FORM[last.filter((m) => m.k === k).at(-1)?.form ?? 'P'], C[k]])); v.score(7, x, 36, W, H, (m, X, Y, k) => v.rect(X, Y((m.m - 36) / 60) - 3, Math.max(3, Math.min(m.d, m.age) * k - 1), 6, C[m.k]));
  },
});
