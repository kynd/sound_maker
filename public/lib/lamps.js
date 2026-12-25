// A panel of square lamps, for pages where the sound switches lights. Colors are [r, g, b].
import { clamp } from './demo.js';

export const LAMP = { white: [244, 241, 228], red: [236, 84, 62], blue: [84, 142, 250], green: [92, 206, 140], yellow: [246, 200, 74], purple: [172, 122, 236], amber: [250, 160, 72] };
const mixc = (c, u) => `rgb(${c.map((q) => Math.round(38 + (q - 38) * u)).join()})`;

export class Lamps {
  constructor(c, r) { this.c = c; this.r = r; this.b = new Float32Array(c * r); this.col = new Array(c * r).fill(LAMP.white); }
  fade(k) { for (let i = 0; i < this.b.length; i++) this.b[i] *= k; }
  set(x, y, col, b = 1) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.c || y >= this.r) return; const i = y * this.c + x; if (b >= this.b[i]) { this.b[i] = b; this.col[i] = col; } }
  // art: rows of text, any character but a space or a dot is a lamp
  sprite(art, x, y, col, b = 1) { art.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== ' ' && row[i] !== '.') this.set(x + i, y + j, col, b); }); }
  // levels: how many steps of brightness a lamp has, 0 for as many as it likes
  draw(v, B, { power = 1, levels = 5, back = '#1c1c21' } = {}) {
    const g = v.g, s = Math.min(B.w / this.c, B.h / this.r), x0 = B.x + (B.w - s * this.c) / 2, y0 = B.y + (B.h - s * this.r) / 2, m = s * 0.12; this.box = { x: x0, y: y0, s };
    if (back) { g.fillStyle = back; g.beginPath(); g.roundRect(x0 - 8, y0 - 8, s * this.c + 16, s * this.r + 16, 8); g.fill(); }
    for (let j = 0; j < this.r; j++) for (let i = 0; i < this.c; i++) { const k = j * this.c + i; let b = clamp(this.b[k] * power); if (levels) b = Math.round(b * levels) / levels; const x = x0 + i * s, y = y0 + j * s; if (b > 0.3) { g.globalAlpha = 0.16 * b; g.fillStyle = mixc(this.col[k], 1); g.fillRect(x - s * 0.3, y - s * 0.3, s * 1.6, s * 1.6); g.globalAlpha = 1; } g.fillStyle = b > 0.02 ? mixc(this.col[k], b) : '#26262c'; g.fillRect(x + m, y + m, s - 2 * m, s - 2 * m); }
  }
  at(x, y) { const b = this.box; if (!b) return null; const i = Math.floor((x - b.x) / b.s), j = Math.floor((y - b.y) / b.s); return i < 0 || j < 0 || i >= this.c || j >= this.r ? null : [i, j]; }
}
