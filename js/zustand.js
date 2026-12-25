// zustand.js - the small state of one rider: 22 bytes (place, direction, tilt, speed, marks). Other riders are moved by it alone,
// 150 ms behind and smooth between two states. Ready for an online mode; there is no network code in this app.
import { clamp, winkel, mix } from './mathe.js';
export const BYTES = 22, VERSATZ = .15, TAKT = 1 / 12;
const q = (v, a, b, n) => Math.round((clamp(v, a, b) - a) / (b - a) * n), u = (n, a, b, m) => a + n / m * (b - a);
export function packen(z, puffer = new ArrayBuffer(BYTES)) {
    const d = new DataView(puffer); d.setUint32(0, Math.round((z.zeit % 86400) * 1000)); const X = q(z.x, -2048, 2048, 16777215), Z = q(z.z, -2048, 2048, 16777215); d.setUint16(4, X >> 8); d.setUint16(6, Z >> 8); d.setUint8(20, X & 255); d.setUint8(21, Z & 255);     // 24 bits: a quarter of a millimetre, coarser steps would jerk
    d.setUint16(8, q(z.y, -60, 340, 65535)); d.setUint16(10, q(winkel(z.yaw), -Math.PI, Math.PI, 65535)); d.setUint8(12, q(z.neig, -1.6, 1.6, 255)); d.setUint8(13, q(winkel(z.roll), -Math.PI, Math.PI, 255)); d.setUint8(14, q(z.v, 0, 130, 255)); d.setUint8(15, q(z.groesse, 1, 5, 255));
    d.setUint8(16, (z.taucht ? 1 : 0) | (z.springt ? 2 : 0) | (z.schub ? 4 : 0) | (z.ruft ? 8 : 0) | (z.farbe & 7) << 4); d.setUint8(17, z.muster & 15 | (z.haut & 15) << 4); d.setInt8(18, q(z.lenk, -1, 1, 254) - 127); d.setUint8(19, z.nr & 255); return puffer;
}
export function lesen(puffer) { const d = new DataView(puffer), f = d.getUint8(16), m = d.getUint8(17); return { zeit: d.getUint32(0) / 1000, x: u(d.getUint16(4) * 256 + d.getUint8(20), -2048, 2048, 16777215), z: u(d.getUint16(6) * 256 + d.getUint8(21), -2048, 2048, 16777215), y: u(d.getUint16(8), -60, 340, 65535), yaw: u(d.getUint16(10), -Math.PI, Math.PI, 65535), neig: u(d.getUint8(12), -1.6, 1.6, 255), roll: u(d.getUint8(13), -Math.PI, Math.PI, 255), v: u(d.getUint8(14), 0, 130, 255), groesse: u(d.getUint8(15), 1, 5, 255), taucht: !!(f & 1), springt: !!(f & 2), schub: !!(f & 4), ruft: !!(f & 8), farbe: f >> 4 & 7, muster: m & 15, haut: m >> 4, lenk: d.getInt8(18) / 127, nr: d.getUint8(19) }; }
export const vonFahrt = (f, zeit, o = {}) => ({ zeit, x: f.x, y: f.y, z: f.z, yaw: f.yaw, neig: f.neig, roll: f.roll, v: f.v * f.tempoZeit, groesse: f.groesse, taucht: f.tief > f.m.R * .4, springt: f.modus === 'luft', schub: f.schubt, ruft: f.ruf > .3, lenk: f.lenk, farbe: 0, muster: 0, haut: 0, nr: 0, ...o });

// moves a ride from received states: Hermite between two of them, short straight guess if one is late
export class Fern {
    constructor(f) { this.f = f; this.l = []; this.erst = true; }
    nimm(puffer) { const z = lesen(puffer), l = this.l[this.l.length - 1]; if (l && z.zeit <= l.zeit) { return; } z.tx = -Math.sin(z.yaw) * z.v; z.tz = -Math.cos(z.yaw) * z.v; const v = this.l[this.l.length - 2]; if (l && v && z.zeit - v.zeit < .4) { l.tx = (z.x - v.x) / (z.zeit - v.zeit); l.tz = (z.z - v.z) / (z.zeit - v.zeit); } this.l.push(z); if (this.l.length > 20) { this.l.shift(); } }
    setze(zeit, dt) {
        const t = zeit % 86400 - VERSATZ, L = this.l, f = this.f; if (L.length < 2) { return false; } while (L.length > 2 && L[1].zeit < t) { L.shift(); } const a = L[0], b = L[1], T = Math.max(.001, b.zeit - a.zeit), p = clamp((t - a.zeit) / T, 0, 2.2), k = Math.min(1, p);
        const va = [-Math.sin(a.yaw) * a.v, a.v * Math.tan(a.neig), -Math.cos(a.yaw) * a.v], vb = [-Math.sin(b.yaw) * b.v, b.v * Math.tan(b.neig), -Math.cos(b.yaw) * b.v], h = (x, y, vx, vy) => { const p2 = k * k, p3 = p2 * k; return (2 * p3 - 3 * p2 + 1) * x + (p3 - 2 * p2 + k) * vx * T + (3 * p2 - 2 * p3) * y + (p3 - p2) * vy * T; };
        va[0] = a.tx; va[2] = a.tz; vb[0] = b.tx; vb[2] = b.tz; let x = h(a.x, b.x, va[0], vb[0]), z = h(a.z, b.z, va[2], vb[2]), y = mix(a.y, b.y, k); if (a.springt || b.springt) { y = mix(y, h(a.y, b.y, clamp(va[1], -40, 40), clamp(vb[1], -40, 40)), .6); } if (p > 1) { const r = Math.min(.25, (p - 1) * T); x += vb[0] * r; z += vb[2] * r; }
        if (Math.abs(b.groesse - f.groesse) > .02) { f.setzeGroesse(b.groesse); } if (this.erst || Math.hypot(x - f.x, z - f.z) > 60) { f.stelle(x, z, a.yaw); this.erst = false; } const yaw = a.yaw + winkel(b.yaw - a.yaw) * k, v0 = f.y; f.x = x; f.y = y; f.z = z; f.vy = (y - v0) / Math.max(dt, .001); f.yaw = yaw; f.v = mix(a.v, b.v, k); f.neig = mix(a.neig, b.neig, k); f.roll = a.roll + winkel(b.roll - a.roll) * k; f.lenk = mix(a.lenk, b.lenk, k); f.modus = b.springt ? 'luft' : 'boden'; f.tief = b.taucht ? f.m.R * 2 : 0; f.schubt = b.schub; f.ruf = b.ruft ? 1 : 0; f.auf += ((b.ruft ? 1 : .06) - f.auf) * Math.min(1, dt * 6); f.steig = Math.tan(f.neig); f.schreibe(-Math.sin(yaw), -Math.cos(yaw), dt); f.erstBild = true; return true;
    }
}
