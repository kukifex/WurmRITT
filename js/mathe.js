// mathe.js - small numeric helpers shared by the game and the model builder. Everything here is deterministic.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const winkel = a => { a = (a + Math.PI) % TAU; if (a < 0) { a += TAU; } return a - Math.PI; };       // to -pi .. pi
export const naeher = (a, b, k) => a + (b - a) * k;
// frame-rate independent approach: k = rate per second
export const folge = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

export function hash(x, y, z = 0) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483629 ^ 0x5bd1e995);
    n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
export function noise(x, y, z = 0) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const l = c => mix(mix(hash(i, j, c), hash(i + 1, j, c), u), mix(hash(i, j + 1, c), hash(i + 1, j + 1, c), u), v);
    return w === 0 ? l(k) : mix(l(k), l(k + 1), w);
}
export function fbm(x, y, z = 0, o = 4) {
    let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x = x * 2.03 + 17; y = y * 2.03 + 9; z = z * 2.03 + 5; a *= .5; } return s;
}
// own random numbers: same start, same row
export function wuerfel(seed) {
    let s = (seed % 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5; i++) { r(); } r.von = (a, b) => a + (b - a) * r(); r.aus = l => l[Math.floor(r() * l.length) % l.length]; return r;
}

// ---------- distance functions (negative = inside) ----------
export const len = Math.hypot;
export const sMin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const sMax = (a, b, k) => -sMin(-a, -b, k);
export const kapsel = (x, y, z, a, b, r0, r1 = r0) => {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return len(px - bx * h, py - by * h, pz - bz * h) - mix(r0, r1, h);
};
export const ell = (x, y, z, c, r) => {
    const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = len(a, b, d);
    return (k - 1) * Math.min(r[0], r[1], r[2]) * (k < 1 ? 1 : 1.15);
};
export const quader = (x, y, z, c, b, r = 0) => {
    const a = Math.abs(x - c[0]) - b[0] + r, e = Math.abs(y - c[1]) - b[1] + r, d = Math.abs(z - c[2]) - b[2] + r;
    return len(Math.max(a, 0), Math.max(e, 0), Math.max(d, 0)) + Math.min(Math.max(a, e, d), 0) - r;
};
// distance to a polyline [[x, z], ...] on the ground, plus the share of its length
export function zuLinie(x, z, p) {
    let b = 1e9, l = 0, wo = 0, ges = 0;
    for (let i = 0; i < p.length - 1; i++) {
        const ax = p[i][0], az = p[i][1], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, q = dx * dx + dz * dz, h = clamp(((x - ax) * dx + (z - az) * dz) / q);
        const d = len(x - ax - dx * h, z - az - dz * h), sl = Math.sqrt(q); if (d < b) { b = d; wo = l + sl * h; } l += sl; ges = l;
    }
    return [b, wo / ges];
}
