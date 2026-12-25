// welt-koerper.js - what the worm can bump into: distance functions of the rocks and buildings, plus the ground it rides on.
import { hoehe, oben } from './gelaende.js';
import { RAMPEN, rampeOben, vor } from './orte-daten.js';
import { len, clamp } from './mathe.js';

export const koerper = [];                                    // { x, z, r, d(x, y, z), weich } - weich = breaks instead of blocking
export const bauKoerper = k => { koerper.push(k); return k; };
const nah = []; let nx = 1e9, nz = 1e9;
export function naheKoerper(x, z) { if (len(x - nx, z - nz) > 12) { nx = x; nz = z; nah.length = 0; for (const k of koerper) { if (len(k.x - x, k.z - z) < k.r + 60) { nah.push(k); } } } return nah; }
export function abstand(x, y, z) { let d = 1e9; for (const k of naheKoerper(x, z)) { if (!k.aus) { d = Math.min(d, k.d(x, y, z)); } } return d; }

const RF = RAMPEN.map(r => { const [dx, dz] = vor(r.w); return { ...r, dx, dz, y: null }; }); export const rampen = RF;
export function rampeBei(x, z) {
    for (const r of RF) { const ax = x - r.x, az = z - r.z; if (ax * ax + az * az > 5600) { continue; } if (r.y === null) { r.y = hoehe(r.x, r.z); } const t = (ax * r.dx + az * r.dz) / r.l, q = -ax * r.dz + az * r.dx, o = rampeOben(r, q, t); if (o !== null) { return { r, y: r.y + o, t, q }; } }
    return null;
}
// height of the ground for something at height y: sand, ramp, or the top of a rock when coming from above
export function grund(x, z, y = -1e9) {
    let g = hoehe(x, z); const r = rampeBei(x, z); if (r && r.y > g && y > r.y - 5) { g = r.y; }
    const o = oben(x, z); if (o > g + 3 && y > o - 2.5) { const s = 4; g = Math.max(g, (o * 2 + Math.max(g, oben(x + s, z)) + Math.max(g, oben(x - s, z)) + Math.max(g, oben(x, z + s)) + Math.max(g, oben(x, z - s))) / 6); } return g;
}
// push a ball out of the rocks, sideways only. -> [dx, dz, depth]
const E = .7; export const aus = [0, 0, 0];
export function raus(x, y, z, r) {
    aus[0] = aus[1] = aus[2] = 0;
    for (let n = 0; n < 3; n++) { const d = abstand(x + aus[0], y, z + aus[1]); if (d >= r) { break; } const px = x + aus[0], pz = z + aus[1]; let gx = abstand(px + E, y, pz) - abstand(px - E, y, pz), gz = abstand(px, y, pz + E) - abstand(px, y, pz - E); const l = len(gx, gz); if (l < .05) { break; } const t = clamp(r - d, 0, 6); aus[0] += gx / l * t; aus[1] += gz / l * t; aus[2] += t; }
    return aus;
}
