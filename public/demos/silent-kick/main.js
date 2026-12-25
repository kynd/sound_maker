import { demo, rig, cut, chord, thump, tick, euclid, deg, BPM, AMT, REL, CUT, AIR, SCALE, ROOT, last, INK, BLUE, RED, LINE, blue, clamp, S, TAU, SCALES } from '../../lib/rig.js';

const R = rig({ kick: ['Kick', INK, 0], pad: ['Chord', BLUE, 0.8, { f: (p) => p.cut, q: () => 1.5 }], cloud: ['Cloud', '#2f8f83', 0.8], dust: ['Dust', '#b58a2b', 0.7] }, [['kick', 'pad', 'duck', (p) => p.duck], ['kick', 'cloud', 'duck', (p) => p.cd, { rel: (p) => p.rel * 2 }], ['kick', 'dust', 'open', (p) => p.lift, { rel: 0.15 }]]);
let pat = euclid(16, 4).map(Number), geo;
demo({
  sample: 'voice', restartOnSample: false,
  presets: {
    'Nobody is drumming': {}, 'Now somebody is': { l_kick: 0.9, bpm: 122, rel: 0.2, cut: 1500 }, 'Limping giant': { hits: 5, turn: 3, bpm: 76, rel: 0.7, scale: 'minor', root: 33, cut: 700, sample: 'gong', wash: 0.5 }, 'Three against the bar': { hits: 7, turn: 1, bpm: 108, l_kick: 0.4, rel: 0.16, sample: 'epiano', cd: 0.3, echo: 0.35 },
    'Slow lungs': { hits: 1, bpm: 62, rel: 3, duck: 1, cd: 1, cut: 2400, sample: 'strings', scale: 'pure', wash: 0.7, lift: 0.4 }, 'Only the holes': { l_pad: 0.35, l_cloud: 0.4, l_dust: 1.3, lift: 1, hits: 9, bpm: 132, sample: 'gravel', cut: 500 },
  },
  controls: {
    grains: { label: 'Grains', min: 2, max: 60, value: 18, log: true, unit: 'per second' }, size: { label: 'Grain size', min: 0.02, max: 0.6, value: 0.2, log: true, unit: 's' },
    duck: { sec: 'Between', ...AMT('Pushes the chord', 0.95) }, cd: AMT('Pushes the cloud', 0.7) , lift: AMT('Lets the dust in', 0.9), rel: REL(0.4),
    bpm: { sec: 'Kick', ...BPM(112) }, hits: { label: 'Kicks in 16 steps', min: 0, max: 16, value: 4, step: 1, rnd: [2, 9] }, turn: { label: 'Rotated by', min: 0, max: 15, value: 0, step: 1 },
    scale: { sec: 'Chord', ...SCALE('minor') }, root: ROOT(40, 28, 55), cut: CUT(1100), slow: { label: 'Chord changes', min: 1, max: 8, value: 2, step: 1, unit: 'bars' }, ...AIR(0.15, 0.35), ...R.levels,
  },
  onPreset(_, n, a, p) { pat = euclid(16, p.hits, p.turn).map(Number); },
  start(a, p) {
    const L = R.start(a, p), pad = chord(a, L.pad, 4, 'sawtooth', 0.22), n = SCALES[p.scale][1].length, C = [0, -2, 2, 1];
    a.clock((t, i) => { const s = i % 16; if (i % (16 * p.slow) === 0) { const c = C[(i / 16 / p.slow | 0) % 4]; pad.set([0, 2, 4, 6].map((d) => deg(p.scale, Math.round(d * n / 7) + c + (d > 2 ? n : 0), p.root)), t, 0.06); } if (pat[s]) thump(a, t, L.kick, { gain: 0.9 }); a.mark(t, { s }); return 15 / p.bpm; });
    a.clock((t) => { const b = a.sample, d = p.size, u = (t * 0.06) % 1; a.play(b, { t, offset: u * Math.max(0, b.duration - d * 2 - 0.05) + Math.random() * d, dur: d, rate: [0.5, 1, 1, 1.5][Math.random() * 4 | 0], attack: d * 0.4, release: d * 0.5, gain: 0.7 / Math.sqrt(1 + p.grains * d), pan: S(0.9), dest: L.cloud }); return 1 / p.grains; });
    a.clock((t) => { tick(a, t, L.dust, { f: [2500, 4500, 8000][Math.random() * 3 | 0], mode: 'band', q: 1.5, decay: 0.008, gain: 0.3 + Math.random() * 0.7, pan: S(0.8) }); return 0.012 + Math.random() * 0.05; });
  },
  onShuffle() { this.re = true; },
  live(a, p, k) { if (k === 'hits' || k === 'turn' || this.re) { this.re = false; pat = euclid(16, p.hits, p.turn).map(Number); } R.live(a, p); },
  pointer(t, x, y) { if (t !== 'down' || R.tap(x, y) || !geo) return; const k = geo.findIndex((g) => Math.hypot(g[0] - x, g[1] - y) < 20); if (k >= 0) pat[k] ^= 1; },
  draw(v, p) { const b = R.area(v), cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.min(b.w, b.h) * 0.42, e = v.playing ? R.env(0) : 0.3, s = last(v, 's')?.s; v.text('Sixteen steps. A click adds or removes a kick.', 30, 26, { color: INK }); const q = r * 0.72 * (1 - e * p.duck * 0.75); for (let i = 0; i < 4; i++) v.ring(cx, cy, Math.max(2, q * (1 - i * 0.2)), blue(0.75 - i * 0.15), 5 * (1 - e * 0.7)); for (let i = 0; i < 26; i++) { const an = i * 2.4, z = r * (0.76 + 0.12 * Math.sin(i * 7)); v.dot(cx + Math.cos(an) * z, cy + Math.sin(an) * z, 1 + e * p.lift * 2.4, '#b58a2b'); } geo = pat.map((k, i) => { const an = i / 16 * TAU - TAU / 4, x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r; v.dot(x, y, k ? 11 : 6, k ? (p.l_kick > 0.01 ? INK : '#9a9a9a') : '#e6e6e6'); if (i === s && v.playing) v.ring(x, y, 15, RED, 2); return [x, y]; }); R.draw(v, p); },
});
