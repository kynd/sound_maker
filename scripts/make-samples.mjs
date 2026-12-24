// Renders the sample bank in public/samples from the models in public/lib/dsp.js.
// Usage: npm run samples   (needs ffmpeg with libmp3lame)
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as D from '../public/lib/dsp.js';

const SR = 44100, r = D.rng(42), tmp = join(tmpdir(), 'sound-maker-samples');
mkdirSync(tmp, { recursive: true }); mkdirSync('public/samples', { recursive: true });
const blank = (s) => new Float32Array(Math.floor(s * SR));
const mix = (out, x, t, g = 1) => { const o = Math.floor(t * SR); for (let i = 0; i < x.length && o + i < out.length; i++) out[o + i] += x[i] * g; };
// Small diffuse room
function room(x, secs = 1.2, wet = 0.25, bright = 0.4) {
  const taps = Array.from({ length: 900 }, () => { const u = r(); return [Math.floor(u * secs * SR) + 200, (r() < 0.5 ? -1 : 1) * Math.exp(-6 * u) * 0.12]; });
  const out = x.slice(); let lp = 0; const soft = x.map((v) => (lp += (v - lp) * bright));
  for (const [d, g] of taps) for (let i = d; i < x.length; i++) out[i] += soft[i - d] * g * wet;
  return out;
}

const S = {
  guitar() {
    const out = blank(7), f = D.mtof;
    [[0, 45], [0.02, 57], [0.42, 64], [0.8, 69], [1.05, 71], [1.62, 64], [2.0, 60], [2.45, 57], [2.9, 43], [2.92, 59], [3.4, 62], [3.8, 67], [4.05, 71], [4.7, 62], [5.1, 59]].forEach(([t, m], i) => mix(out, D.pluck(SR, f(m), { dur: 3.4, damp: 0.25, bright: 0.45 + r() * 0.2, pos: 0.16 + r() * 0.05, seed: i }), t + r() * 0.012, 0.5 + r() * 0.25));
    // Body: two broad resonances
    const a = new D.SVF(SR, 105, 3), b = new D.SVF(SR, 215, 3); for (let i = 0; i < out.length; i++) { a.run(out[i]); b.run(out[i]); out[i] += a.band * 0.9 + b.band * 0.6; }
    return room(out, 0.7, 0.2);
  },
  piano() { const out = blank(7); [38, 50, 57, 60, 64, 71].forEach((m, i) => mix(out, D.piano(SR, D.mtof(m), { dur: 7, vel: 0.55 }), 0.01 + i * 0.013, i ? 0.4 : 0.6)); return room(out, 1.4, 0.25); },
  voice() {
    return room(D.voice(SR, [
      { t: 0, f: 196, v: 'a', amp: 0, breath: 0.15 }, { t: 0.15, f: 220, v: 'a' }, { t: 0.8, f: 220, v: 'o' }, { t: 1.1, f: 247, v: 'o' }, { t: 1.6, f: 262, v: 'e' }, { t: 2.1, f: 247, v: 'i' }, { t: 2.3, f: 247, v: 'i', amp: 0.05, breath: 0.2 },
      { t: 2.6, f: 165, v: 'u', amp: 0 }, { t: 2.8, f: 175, v: 'u' }, { t: 3.4, f: 196, v: 'a' }, { t: 4.3, f: 147, v: 'o' }, { t: 5, f: 131, v: 'u', breath: 0.12 }, { t: 5.6, f: 123, v: 'u', amp: 0, breath: 0.3 }]), 0.9, 0.2);
  },
  epiano() {
    const out = blank(8), beat = 60 / 90, chords = [[45, 60, 64, 67, 71], [50, 60, 64, 65, 69], [43, 59, 62, 65, 69], [48, 59, 62, 64, 67]];
    chords.forEach((c, k) => { for (const [o, g] of [[0, 1], [1.66, 0.6]]) c.forEach((m, i) => mix(out, D.epiano(SR, D.mtof(m), { dur: 1.9, bright: 0.45 * g }), (k * 3 + o) * beat + i * 0.007, i ? 0.3 * g : 0.5 * g)); });
    for (let i = 0; i < 24; i++) mix(out, D.noiseHit(SR, { f: 4200, q: 0.7, decay: 0.16, mode: 'band', seed: i }), (i * 0.5 + (i % 2 ? 0.08 : 0)) * beat, i % 4 === 2 ? 0.13 : 0.06);
    return room(out, 0.5, 0.15);
  },
  strings() {
    const out = blank(7), n = out.length;
    for (const m of [48, 55, 60, 63, 67, 74]) for (let k = 0; k < 5; k++) {
      let ph = r(), dr = 0; const f = D.mtof(m) * 2 ** ((r() - 0.5) * 18 / 1200), vr = 4.6 + r() * 1.3, vp = r() * 6, s = new D.SVF(SR, 1500 + m * 14, 0.7), delay = r() * 0.25;
      for (let i = 0; i < n; i++) { const t = i / SR; if (i % 64 === 0) dr += (r() - 0.5) * 0.0008 - dr * 0.02; ph += f * (1 + 0.0035 * Math.sin(D.TAU * vr * t + vp) + dr) / SR; if (ph > 1) ph -= 1; s.run(ph * 2 - 1 + (r() - 0.5) * 0.12); out[i] += s.low * D.clamp((t - delay) / 0.9) * D.clamp((7 - t) / 1.4); }
    }
    return room(out, 1.6, 0.3);
  },
  bowed() {
    const modes = D.plateModes(210, 26, 8, 7).map((m) => ({ ...m, a: m.a * 0.09 })), b = new D.Friction(SR, modes), out = blank(8);
    for (let i = 0; i < out.length; i++) { const t = i / SR; b.force = 0.35 * D.clamp(t / 1.2) * D.clamp((5.6 - t) / 0.3) * (0.8 + 0.2 * Math.sin(t * 2.1)); b.speed = 0.1 + 0.16 * D.clamp(t / 4); b.rough = 0.15; out[i] = b.run(); }
    return room(out, 1.5, 0.25);
  },
  gong() {
    const n = blank(9), modes = D.plateModes(62, 90, 21, 11);
    // High modes bloom late, as energy climbs through the plate
    for (const { f, a, d } of modes) { const w = D.TAU * f / SR, p = r() * 6, bloom = 0.01 + f / 9000 * 0.9, g = a / (1 + f / 900); for (let i = 0; i < n.length; i++) { const t = i / SR; n[i] += g * Math.sin(w * i + p) * (1 - Math.exp(-t / bloom)) * Math.exp(-6.9 * t / d); } }
    return n;
  },
  glass() { const out = blank(6); [[0, 1318], [0.7, 1760], [1.1, 1174], [1.9, 2093], [2.05, 1397], [3.1, 988], [3.6, 2637]].forEach(([t, f], i) => mix(out, D.struck(SR, 'glass', f, { decay: 1.6, hard: 0.5 + 0.3 * r(), dur: 2.8 }), t, 0.4 + r() * 0.3)); return room(out, 0.9, 0.25, 0.8); },
  breath() {
    const out = blank(7), fl = [1, 2, 3, 4, 5].map((k) => new D.SVF(SR, 233 * k, 9 + k)), hp = new D.SVF(SR, 2600, 0.6);
    for (let i = 0; i < out.length; i++) { const t = i / SR, u = (t % 3.5) / 3.5, e = Math.sin(Math.PI * D.clamp(u / 0.82)) ** 1.4 * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 1.7)); if (i % 64 === 0) fl.forEach((s, k) => s.set(233 * (t > 3.5 ? 0.79 : 1) * (k + 1) * (1 + 0.01 * Math.sin(t * 3)), 9 + k)); const w = (r() * 2 - 1) * e; let y = 0; fl.forEach((s, k) => { s.run(w); y += s.band * 1.6 / (1 + k * 0.25); }); hp.run(w); out[i] = y + hp.high * 0.16 * e; }
    return room(out, 0.6, 0.2);
  },
  drops() {
    const out = blank(7); let t = 0.05;
    while (t < 6.4) { const f = 420 * 5.5 ** r(), d = 0.03 + 0.09 * r(), n = blank(d * 3); let ph = 0; for (let i = 0; i < n.length; i++) { const u = i / SR; ph += f * (1 + u * (2 + r() * 0.1) * 2.2) / SR; n[i] = Math.sin(D.TAU * ph) * Math.exp(-u * 5 / d) * D.clamp(u / 0.0015); } mix(out, n, t, 0.25 + r() * 0.6); t += 0.02 + -Math.log(1 - r()) * 0.2; }
    return room(out, 1.4, 0.45, 0.6);
  },
  gravel() {
    const out = blank(6);
    for (let step = 0; step < 9; step++) { const t0 = step * 0.64 + 0.05 + r() * 0.05; for (let i = 0; i < 230; i++) { const u = r() ** 1.5, f = 700 + r() * r() * 7000; mix(out, D.noiseHit(SR, { f, q: 3 + r() * 6, decay: 0.004 + r() * 0.014, mode: 'band', seed: i + step * 500 }), t0 + u * 0.36, r() ** 3 * Math.sin(Math.PI * (u * 0.9 + 0.1)) * 0.8); } }
    return out;
  },
  vinyl() {
    const out = blank(8), h = new D.SVF(SR, 1100, 0.6), rum = new D.SVF(SR, 38, 1.2);
    for (let i = 0; i < out.length; i++) { const w = r() * 2 - 1, t = i / SR; h.run(w); rum.run(w); out[i] = h.band * 0.022 * (1 + 0.3 * Math.sin(D.TAU * t / 1.8)) + rum.low * 0.32 + 0.012 * Math.sin(D.TAU * 50 * t); }
    for (let i = 0; i < 190; i++) { const a = r() ** 5; mix(out, D.noiseHit(SR, { f: 1500 + r() * 5000, q: 1.2, decay: 0.0015 + a * 0.006, mode: 'band', seed: i }), r() * 7.9, 0.06 + a); }
    for (let k = 0; k < 4; k++) mix(out, D.kick(SR, { f: 70, sweep: 60, decay: 0.03 }), 0.6 + k * 1.8, 0.35);
    return out;
  },
  drums() {
    const out = blank(4.8), s = 0.15, K = D.kick(SR, { f: 52, decay: 0.28 }), hat = (d, i) => D.noiseHit(SR, { f: 8200, decay: d, seed: i });
    const sn = D.noiseHit(SR, { f: 1700, q: 0.6, decay: 0.17, mode: 'band' }), tone = D.struck(SR, 'membrane', 190, { decay: 0.35 }); mix(sn, tone, 0, 0.6);
    for (let i = 0; i < 32; i++) { const q = i % 16, t = i * s + (i % 2 ? 0.018 : 0); if ([0, 7, 10].includes(q) || (i === 30)) mix(out, K, t, 0.9); if (q === 4 || q === 12) mix(out, sn, t, 0.55); if (i === 15 || i === 25) mix(out, sn, t, 0.14); mix(out, hat(q % 4 === 2 ? 0.12 : 0.035, i), t, q % 2 ? 0.1 : 0.2); }
    return room(out, 0.35, 0.18, 0.7);
  },
};

const only = process.argv.slice(2);
for (const [name, make] of Object.entries(S)) {
  if (only.length && !only.includes(name)) continue;
  const x = D.fadeEdges(D.normalize(make(), 0.86), SR, 0.002, 0.08); let e = 0; for (const v of x) e += v * v;
  const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(D.clamp(v, -1, 1) * 32767), 44 + i * 2));
  const w = join(tmp, name + '.wav'); writeFileSync(w, b);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', w, '-b:a', '128k', `public/samples/${name}.mp3`]);
  console.log(name.padEnd(8), (x.length / SR).toFixed(1) + ' s', 'rms', Math.sqrt(e / x.length).toFixed(3));
}
rmSync(tmp, { recursive: true });
