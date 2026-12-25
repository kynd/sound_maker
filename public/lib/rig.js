// Layers that act on each other. A layered toy imports everything from here.
import { INK, RED, FAINT, LINE, MUTED, clamp, modal } from './demo.js';
import { master, echo, mix } from './toys.js';
export * from './demo.js';
export * from './toys.js';

const VERB = { duck: 'pushed down by', open: 'opened by', filter: 'brightened by', mod: 'bent by' };

// layers: { key: [name, color, level, { f, q, type, dry }] }   f and q: filter settings, functions of p
// links:  [from, to, kind, (p) => amount, { rel, atk, sens, id, verb, band }]
//   duck   0..1, how far `to` goes down while `from` is loud
//   open   0..1, how far `to` stays closed until `from` is loud
//   filter octaves added to the filter of `to`
//   post: listen after `from` has itself been pushed, so that the louder one wins
//   mod    a control signal at rig.mod[id], to connect to any AudioParam
export function rig(layers, links = [], { time = (p) => 45 / (p.bpm ?? 90), gain = 0.85, secs = 5 } = {}) {
  const keys = Object.keys(layers), R = { L: {}, mod: {}, h: [], e: links.map(() => 0) }; let box = null, N = {}, F = [], air = null;
  R.levels = Object.fromEntries(keys.map((k, i) => ['l_' + k, { ...(i ? {} : { sec: 'Levels' }), label: layers[k][0], min: 0, max: 1.5, value: layers[k][2] ?? 0.8, rnd: [0.45, 1.1] }]));
  R.start = (a, p) => {
    R.h = []; R.mod = {}; const o = R.out = master(a, gain), e = echo(a, { t: Math.min(2.9, time(p)), dest: o }), rv = a.reverb(2.8, { dest: o, wet: 0, bright: 0.45 }); air = { e, rv }; N = {};
    for (const k of keys) { const x = layers[k][3] ?? {}, inp = a.gain(1, null), fl = a.filter(x.type ?? 'lowpass', 20000, 0.5, null), an = a.ctx.createAnalyser(), lev = a.gain(0, o); an.fftSize = 1024; inp.connect(fl); if (!x.dry) { lev.connect(e); lev.connect(rv); } N[k] = { inp, fl, an, lev, tail: fl }; R.L[k] = inp; }
    F = links.map(([from, to, kind, , x = {}]) => {
      const f = a.node('follow', { sens: 2.5, atk: 0.004, rel: 0.2 }, null), c = a.gain(0, null); f.connect(c); let s = N[from].inp; if (x.band) { const h = a.filter('highpass', x.band[0], 0.7, null), l = a.filter('lowpass', x.band[1], 0.7, null); s.connect(h).connect(l); s = l; } if (!x.post) s.connect(f); const T = N[to], q = { f, c };
      if (kind === 'filter') c.connect(T.fl.detune); else if (kind === 'mod') R.mod[x.id] = c; else { const g = q.g = a.gain(1, null); T.tail.connect(g); T.tail = g; c.connect(g.gain); } return q;
    });
    for (const k of keys) { N[k].tail.connect(N[k].lev); N[k].tail.connect(N[k].an); }
    links.forEach(([from, , , , x], i) => { if (x?.post) { const d = a.delay(0.004, null, 0.1); N[from].tail.connect(d).connect(F[i].f); } }); // a delay, since these can form a circle
    return R.L;
  };
  R.live = (a, p) => {
    for (const k of keys) { const x = layers[k][3] ?? {}; a.set(N[k].lev.gain, p['l_' + k]); if (x.f) a.set(N[k].fl.frequency, clamp(x.f(p), 20, 20000)); if (x.q) a.set(N[k].fl.Q, x.q(p)); }
    links.forEach(([, , kind, amt, x = {}], i) => { const m = amt(p), { f, c, g } = F[i]; a.set(c.gain, kind === 'duck' ? -m : kind === 'filter' ? m * 1200 : m); if (kind === 'open') a.set(g.gain, 1 - m); const v = (z) => typeof z === 'function' ? z(p) : z; f.p({ rel: v(x.rel) ?? p.rel ?? 0.2, atk: v(x.atk) ?? 0.004, sens: v(x.sens) ?? 2.5 }); });
    a.set(air.e.wet, (p.echo ?? 0) * 0.7); a.set(air.e.fb, 0.2 + (p.echo ?? 0) * 0.6); a.set(air.e.dt, clamp(time(p), 0.01, 2.9), 0.1); a.set(air.rv.wet, (p.wash ?? 0) * 0.9);
  };
  R.env = (i) => F[i]?.f.view.e ?? 0; // how strongly link i acts right now
  // Clicking a lane silences the layer. What it does to the others goes on.
  R.tap = (x, y) => { if (!box || x < box.x) return false; const i = Math.floor((y - box.y) / box.h); if (i < 0 || i >= keys.length) return true; const k = 'l_' + keys[i], d = window.__demo, on = d.p[k] > 0.01; R.old ??= {}; if (on) R.old[k] = d.p[k]; d.set(k, on ? 0 : R.old[k] ?? layers[keys[i]][2] ?? 0.8); return true; };
  // Where the picture of the toy goes, left of the lanes
  R.area = (v) => ({ x: 30, y: 42, w: v.w * 0.47 - 30, h: v.h - 56 });
  R.draw = (v, p) => {
    const X = v.w * 0.47 + 62, W = v.w - X - 24, y0 = 38, H = (v.h - 48) / keys.length; box = { x: X, y: y0, h: H }; if (v.w > 800) v.text('Layers. A click silences one, but not its influence.', X, 26, { size: 11 });
    if (v.playing && N[keys[0]]) { const d = new Float32Array(1024), l = keys.map((k) => { N[k].an.getFloatTimeDomainData(d); let m = 0; for (const s of d) m = Math.max(m, Math.abs(s)); return m; }); R.h.push({ t: v.t, l, e: links.map((_, i) => R.env(i)) }); while (R.h.length && v.t - R.h[0].t > secs) R.h.shift(); }
    const PX = (t) => X + W - (v.t - t) / secs * W, amt = links.map(([, , k, f]) => k === 'filter' ? clamp(f(p) / 6) : k === 'mod' ? 1 : f(p));
    keys.forEach((k, i) => {
      const y = y0 + H * i, h = H - 8, c = y + h / 2 + 4, [name, color] = layers[k], on = p['l_' + k] > 0.01, inn = links.map((l, j) => [l, j]).filter(([l]) => l[1] === k); v.rect(X, y, W, h, '#fafafa');
      if (R.h.length > 1) { const up = R.h.map((q) => [PX(q.t), c - Math.min(1, Math.sqrt(q.l[i]) * 0.95) * (h / 2 - 5)]), dn = up.map(([x, z]) => [x, 2 * c - z]).reverse(); v.g.globalAlpha = on ? 0.75 : 0.18; v.line([...up, ...dn], { width: 0, fill: on ? color : INK, close: true }); v.g.globalAlpha = 1;
        for (const [l, j] of inn) { const dk = l[2] === 'duck'; v.line(R.h.map((q) => [PX(q.t), dk ? y + 1 + q.e[j] * amt[j] * (h - 4) : y + h - 1 - q.e[j] * amt[j] * (h - 4)]), { color: RED, width: 1.1 }); } } else v.line([[X, c], [X + W, c]], { color: '#ddd', width: 1 });
      v.rect(X + 3, y + 3, v.g.measureText(name).width + 8, 15, 'rgba(255,255,255,.75)'); v.text(name, X + 6, y + 14, { size: 11, weight: 600, color: on ? color : FAINT });
      const by = {}; for (const [l] of inn) { const w = l[4]?.verb ?? VERB[l[2]]; if (l[3](p) > 0.01 || l[2] === 'mod') (by[w] ??= new Set()).add(layers[l[0]][0].toLowerCase()); } const s = Object.entries(by).map(([w, n]) => `${w} ${[...n].join(', ')}`).join('; '); if (s && v.w > 800) { v.g.font = "400 10px 'Sora',sans-serif"; const tw = v.g.measureText(s).width; v.rect(X + W - tw - 9, y + 3, tw + 8, 15, 'rgba(255,255,255,.85)'); v.text(s, X + W - 5, y + 14, { size: 10, align: 'right', color: RED }); }
    });
    links.forEach(([f, t], j) => { if (f === t) return; const m = (k) => y0 + H * (keys.indexOf(k) + 0.5) - 4, up = keys.indexOf(t) < keys.indexOf(f), a = m(f) + (up ? -5 : 5), b = m(t) + (up ? 7 : -7), bend = 14 + 9 * Math.abs(keys.indexOf(t) - keys.indexOf(f)) - (up ? 0 : 5), e = v.playing ? R.env(j) * amt[j] : 0.25, g = v.g; if (amt[j] < 0.01) return; g.beginPath(); g.moveTo(X - 4, a); g.bezierCurveTo(X - 4 - bend, a, X - 4 - bend, b, X - 7, b); g.strokeStyle = RED; g.globalAlpha = 0.3 + 0.7 * e; g.lineWidth = 1 + e * 2.5; g.stroke(); v.line([[X - 9, b - 4], [X - 3, b], [X - 9, b + 4]], { color: RED, width: 1.5 }); g.globalAlpha = 1; });
  };
  return R;
}

/* ── Controls that many toys share ────────────────────────────────────── */
export const BPM = (value = 96) => ({ label: 'Tempo', min: 50, max: 170, value, step: 1, unit: 'bpm', rnd: [65, 140] });
export const AMT = (label, value = 0.5, rnd) => ({ label, min: 0, max: 1, value, ...(rnd ? { rnd } : {}) });
export const REL = (value = 0.3, label = 'Comes back in') => ({ label, min: 0.03, max: 4, value, log: true, unit: 's', rnd: [0.08, 1.2] });
export const CUT = (value = 600, label = 'Tone') => ({ label, min: 60, max: 14000, value, log: true, unit: 'Hz', rnd: [150, 4000] });
export const SPEED = (value = 1, label = 'Speed') => ({ label, min: 0.25, max: 2, value, log: true, unit: '×', rnd: [0.5, 1.5] });
export const AIR = (e = 0.15, w = 0.25) => ({ echo: { sec: 'Air', label: 'Echo', min: 0, max: 0.9, value: e, rnd: [0, 0.6] }, wash: { label: 'Room', min: 0, max: 1, value: w, rnd: [0, 0.8] } });

/* ── Material ─────────────────────────────────────────────────────────── */
const cuts = new Map(); let ids = 0;
// A piece of a buffer at an even level, `secs` long, repeated if the buffer is shorter. ring: ends join without a click
export function cut(a, b, at, secs, { ring = false } = {}) {
  b._id ??= ++ids; const key = [b._id, at.toFixed(2), secs.toFixed(3), ring].join(); if (cuts.has(key)) return cuts.get(key);
  const d = b.getChannelData(0), f = Math.floor(0.02 * a.sr), n = Math.max(f * 3, Math.floor(secs * a.sr)), m = n + f, x = new Float32Array(m), span = Math.min(m, d.length), s = Math.floor(at * (d.length - span));
  if (span >= m) x.set(d.subarray(s, s + m)); else { const st = span - f; for (let o = 0; o < m; o += st) for (let i = 0; i < span && o + i < m; i++) x[o + i] += d[s + i] * Math.min(1, o ? i / f : 1, (span - i) / f); }
  const y = x.slice(0, n); if (ring) for (let i = 0; i < f; i++) { const u = i / f; y[i] = x[i] * u + x[n + i] * (1 - u); }
  let e = 0, k = 0; for (const q of y) { e += q * q; k = Math.max(k, Math.abs(q)); } const g = Math.min(0.17 / (Math.sqrt(e / n) + 1e-5), 0.85 / (k + 1e-5), 12); for (let i = 0; i < n; i++) y[i] *= g;
  const o = a.buffer(y); if (cuts.size > 24) cuts.delete(cuts.keys().next().value); cuts.set(key, o); return o;
}
// Sustained chord: two oscillators per note. set(freqs, t, glide)
export function chord(a, dest, n = 4, type = 'sawtooth', gain = 0.2) {
  const V = Array.from({ length: n }, (_, k) => [-5, 6].map((c, j) => { const z = a.osc(type, 110, a.gain(gain / Math.sqrt(n), a.pan((k / Math.max(1, n - 1) - 0.5) * (j ? 1 : -1), dest))); z.detune.value = c; return z; }));
  return { V, detune: V.flat().map((z) => z.detune), set: (fs, t = a.now, tc = 0.01) => V.forEach((q, k) => q.forEach((z) => z.frequency.setTargetAtTime(fs[k % fs.length], t, tc))) };
}
export const thump = (a, t, dest, { gain = 0.75, f = 48, decay = 0.3 } = {}) => a.play(a.tone('kick', { f, sweep: 160, decay, click: 0.25 }), { t, gain, attack: 0, dest });
export const tick = (a, t, dest, { gain = 0.3, f = 7500, decay = 0.03, mode = 'high', q = 0.8, pan = 0 } = {}) => a.play(a.tone('noiseHit', { f, q, decay, mode }), { t, gain, attack: 0, pan, dest });
export function matter(a, f, x, y, ring = 1, hard = 0.4) {
  const q = (z) => Math.round(z * 10) / 10, k = ['mat', f, q(x), q(y), q(ring), q(hard)].join(); if (a.cache.has(k)) return a.cache.get(k);
  const m = mix(q(x), q(y)).map((o, i) => ({ f: f * o.r, a: Math.exp(-i * (1.1 - hard)), d: Math.max(0.03, o.d * ring) })), b = a.buffer(modal(a.sr, m, { dur: Math.min(3.5, Math.max(...m.map((o) => o.d)) + 0.08), noise: hard * 0.12 })); a.cache.set(k, b); return b;
}

/* ── Small pictures ───────────────────────────────────────────────────── */
export const last = (v, key, secs = 3) => { const m = v.recent(secs); for (let i = m.length - 1; i >= 0; i--) if (m[i][key] != null) return m[i]; return null; };
export const inside = (b, x, y) => b && x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 8 && y < b.y + b.h + 8;
// Step grid. rows: arrays of 0/1, first row at the top
export const grid = {
  draw(v, b, rows, now, { names, colors = [INK], beat = 4 } = {}) { const l = names ? 52 : 0, n = rows[0].length, w = (b.w - l) / n, h = Math.min(b.h / rows.length, 46); rows.forEach((r, i) => { if (names) v.text(names[i], b.x, b.y + h * (i + 0.5) + 4, { size: 11 }); r.forEach((q, j) => { v.rect(b.x + l + j * w + 1, b.y + i * h + 1, w - 2, h - 2, q ? colors[i % colors.length] : j === now ? '#e4e4e4' : Math.floor(j / beat) % 2 ? '#f6f6f6' : '#efefef'); if (q && j === now) v.rect(b.x + l + j * w + 1, b.y + i * h + 1, w - 2, h - 2, 'rgba(255,255,255,.45)'); }); }); },
  hit(b, rows, x, y, names) { const l = names ? 52 : 0, n = rows[0].length, h = Math.min(b.h / rows.length, 46), i = Math.floor((y - b.y) / h), j = Math.floor((x - b.x - l) / ((b.w - l) / n)); return i >= 0 && i < rows.length && j >= 0 && j < n ? [i, j] : null; },
};
