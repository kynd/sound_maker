import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';
import { master, echo, pick, S } from '../../lib/toys.js';

const SETS = { instruments: ['guitar', 'piano', 'epiano', 'strings', 'drums'], matter: ['gong', 'glass', 'gravel', 'drops', 'bowed', 'vinyl'], mouths: ['voice', 'breath', 'strings'], all: ['guitar', 'piano', 'voice', 'epiano', 'strings', 'bowed', 'gong', 'glass', 'breath', 'drops', 'gravel', 'drums'] }, ALL = SETS.all.concat('vinyl');
const NM = { guitar: 'Guitar', piano: 'Piano', voice: 'Voice', epiano: 'E-piano', strings: 'Strings', bowed: 'Bowed', gong: 'Gong', glass: 'Glass', breath: 'Breath', drops: 'Drops', gravel: 'Gravel', drums: 'Drums', vinyl: 'Vinyl' };
const TINT = Object.fromEntries(ALL.map((k, i) => [k, `hsl(${(i * 137) % 360} 45% ${i % 2 ? 62 : 70}%)`])); let tape = [], geo = [], tr = [];
const piece = (p) => { const s = pick(SETS[p.src]); return { s, at: Math.random(), len: p.len * 2 ** S(p.vary * 2.5), rate: 2 ** (S(p.speeds) * 1.6), rev: Math.random() < p.rev, hush: Math.random() < p.hush }; }, cut = (p) => { tape = Array.from({ length: 14 }, () => piece(p)); };
cut({ src: 'all', len: 0.35, vary: 0.6, speeds: 0.4, rev: 0.3, hush: 0.1 });
demo({
  samples: ALL,
  presets: {
    'Radio dial': {}, 'Finger tape': { src: 'instruments', len: 0.09, vary: 0.3, speeds: 0.15, soft: 0.01, layers: 1, rev: 0.2, hush: 0.15 }, 'Junk yard': { src: 'matter', len: 0.22, vary: 0.8, speeds: 0.9, layers: 2, ring: 0.35, freq: 210, echo: 0.2 },
    'Long dissolve': { src: 'mouths', len: 1.7, vary: 0.4, speeds: 0.6, soft: 0.95, layers: 3, wash: 0.7, rev: 0.5, hush: 0 }, 'One second of everything': { src: 'all', len: 0.05, vary: 0.9, speeds: 0.8, layers: 3, soft: 0.05, change: 0.5, wash: 0.1 }, 'Night shift': { src: 'matter', len: 0.9, vary: 0.7, speeds: 0.5, tape: 0.45, layers: 2, soft: 0.6, wash: 0.55, hush: 0.4, ring: 0.15, freq: 47 },
  },
  controls: {
    src: { sec: 'Scissors', label: 'Pieces from', options: { all: 'Everything', instruments: 'Instruments', matter: 'Metal, stone, water', mouths: 'Voices and breath' }, value: 'all' }, len: { label: 'Length of a piece', min: 0.02, max: 3, value: 0.35, log: true, unit: 's', rnd: [0.06, 1.2] }, vary: { label: 'Uneven', min: 0, max: 1, value: 0.6 }, speeds: { label: 'Different speeds', min: 0, max: 1, value: 0.4 }, rev: { label: 'Backwards', min: 0, max: 1, value: 0.3 }, hush: { label: 'Blank tape', min: 0, max: 0.8, value: 0.1, rnd: [0, 0.4] },
    neu: { label: 'Cut a new tape', button: true }, mix: { label: 'Same pieces, new order', button: true }, change: { sec: 'Machine', label: 'Pieces replaced', min: 0, max: 1, value: 0.06 }, tape: { label: 'Tape speed', min: 0.2, max: 3, value: 1, log: true, unit: '×', rnd: [0.5, 1.6] }, soft: { label: 'Slanted cut', min: 0, max: 1, value: 0.12 }, layers: { label: 'Playback heads', min: 1, max: 3, value: 1, step: 1 },
    ring: { sec: 'Color', label: 'Ring modulation', min: 0, max: 1, value: 0 }, freq: { label: 'at', min: 5, max: 2500, value: 140, log: true, unit: 'Hz' }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.1 }, wash: { label: 'Room', min: 0, max: 1, value: 0.15 },
  },
  onPreset(x, n, a, p) { cut(p); }, onShuffle() { this.fresh = true; },
  start(a, p) {
    if (this.fresh) { cut(p); this.fresh = false; } const o = master(a, 1.25), dry = this.dry = a.gain(1, o), wet = this.wet = a.gain(0, o), rm = a.gain(0, wet), bus = a.gain(1, dry); bus.connect(rm); this.mo = a.osc('sine', p.freq, rm.gain); this.e = echo(a, { t: 0.27, dest: o }); this.rv = a.reverb(2.2, { dest: o, wet: 0 }); bus.connect(this.e); bus.connect(this.rv); tr = [];
    const LV = { gong: 1.2, gravel: 0.9, voice: 0.6, drops: 0.9, breath: 0.9, bowed: 0.5, vinyl: 0.8, drums: 0.9 };
    for (let k = 0; k < 3; k++) { let i = k * 5; a.clock((t) => { if (k >= Math.round(p.layers)) return 0.2; const n = i++ % tape.length; if (Math.random() < p.change) tape[n] = piece(p); const q = tape[n], b = a.samples[q.s], r = q.rate * p.tape * [1, 0.5, 1.5][k], L = q.len / p.tape, d = Math.min(L * (1 + p.soft * 0.6), b.duration / r * 0.95); a.mark(t, { k, n, L }); if (!q.hush) a.play(b, { t, offset: q.at * Math.max(0, b.duration - d * r), dur: d, rate: r, reverse: q.rev, attack: 0.001 + p.soft * d * 0.45, release: 0.002 + p.soft * d * 0.45, gain: (LV[q.s] ?? 0.75) / Math.sqrt(p.layers), pan: [0, -0.7, 0.7][k], dest: bus }); return L; }, 0.05 + k * 0.1); }
  },
  live(a, p, k) { a.set(this.dry.gain, 1 - p.ring); a.set(this.wet.gain, p.ring * 1.4); a.set(this.mo.frequency, p.freq); a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.6); a.set(this.rv.wet, p.wash); if (['src', 'len', 'vary', 'speeds', 'rev', 'hush'].includes(k)) cut(p); },
  press(k, a, p) { if (k === 'neu') cut(p); else tape.sort(() => Math.random() - 0.5); },
  pointer(t, x, y, a, v) { if (t !== 'down') return; const i = geo.findIndex((q) => x >= q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (i >= 0) tape[i] = piece(v.p); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, y0 = 46, H = (v.h - 74) / 2, tot = tape.reduce((s, q) => s + Math.sqrt(q.len), 0); v.text('Fourteen pieces of tape, glued into a loop. A click replaces one.', L, 26, { color: INK }); geo = []; let x = L, row = 0; const on = [0, 1, 2].map((k) => v.playing ? v.recent(8).filter((m) => m.k === k).at(-1) : null);
    tape.forEach((q, i) => { const w = Math.sqrt(q.len) / tot * W * 2; if (row === 0 && x + w * 0.5 > L + W) { row = 1; x = L; } const ww = Math.min(w, L + W - x), y = y0 + row * (H + 14); geo.push({ x, y, w: ww, h: H }); v.g.globalAlpha = q.hush ? 0.12 : 0.55; v.rect(x + 1, y, Math.max(1, ww - 2), H, TINT[q.s]); v.g.globalAlpha = 1; const b = a?.samples?.[q.s], u = b ? clamp(q.len * q.rate / b.duration, 0.002, 0.9) : 0.1; if (!q.hush && ww > 6) v.wave(b, x + 3, y + 18, ww - 6, H - 22, 'rgba(52,52,52,.6)', +(q.at * (1 - u)).toFixed(3), +(q.at * (1 - u) + u).toFixed(3)); if (ww > 62) v.text(q.hush ? 'blank' : (q.rev ? '← ' : '') + NM[q.s], x + 6, y + 13, { size: 10, color: INK }); on.forEach((m, k) => { if (m && m.n === i && m.age <= m.L) { const X = x + (q.rev ? 1 - m.age / m.L : m.age / m.L) * ww; v.rect(X - 1, y - 6, 3, H + 12, [BLUE, RED, INK][k]); } }); x += ww; });
  },
});
