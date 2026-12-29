// haufen.js - many copies of one model: instanced, with levels of detail, sorted out by distance and view a few times per second.
import * as T from '../lib/three.module.js';
import { M } from './modelle.js';
import { len } from './mathe.js';
const Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), P = new T.Vector3(), G = new T.Vector3(), MX = new T.Matrix4(), VR = new T.Vector3(), C = new T.Vector3();
export const alle = []; export const wahl = { stufe: 1, sicht: 1, weite: 60, tuch: 5 };

export class Haufen {
    // liste: [{ x, y, z, ry, rx, rz, s | sx, sy, sz }]; r = size of the model (for levels); bewegt = positions change every frame
    constructor(szene, name, mat, liste, { r, bewegt = false, max, schatten = true, nah = 9, mittel = 27, fern = 1e9 } = {}) {
        const g = M[name]; if (!g) { throw new Error('Modell fehlt: ' + name); } this.n = liste.length; max = max || Math.max(1, this.n); this.max = max; this.r = r || g[0].boundingSphere.radius; Object.assign(this, { name, bewegt, schatten, nah, mittel, fern, liste, takt: alle.length % 12, zaehl: 0, sicht: true });
        this.mitte = g[0].boundingSphere.center; this.mt = new Float32Array(max * 16); this.ort = new Float32Array(max * 4); this.an = new Uint8Array(max).fill(1); liste.forEach((o, i) => this.leg(i, o));
        this.stufen = g.map((geo, i) => { const m = new T.InstancedMesh(geo, mat, max); m.frustumCulled = false; m.count = 0; m.visible = false; m.receiveShadow = i < 2; m.instanceMatrix.setUsage(T.DynamicDrawUsage); szene.add(m); return m; }); alle.push(this);
    }
    leg(i, o) { E.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(E); const s = o.s || 1; G.set(o.sx || s, o.sy || s, o.sz || s); MX.compose(P.set(o.x, o.y, o.z), Q, G); this.matrix(i, MX, Math.max(G.x, G.y, G.z)); if (i >= this.n) { this.n = i + 1; } }
    // centre of the model, not its origin: tiles of the canyon carry world coordinates
    matrix(i, m, g = 1) { m.toArray(this.mt, i * 16); C.copy(this.mitte).applyMatrix4(m); this.ort[i * 4] = C.x; this.ort[i * 4 + 1] = C.y; this.ort[i * 4 + 2] = C.z; this.ort[i * 4 + 3] = this.r * g; if (i >= this.n) { this.n = i + 1; } }
    sortiere(k) {
        k.getWorldDirection(VR); const kx = k.position.x, ky = k.position.y, kz = k.position.z, n = [0, 0, 0], q = wahl.stufe, bw = Math.tan(k.fov * Math.PI / 360) * Math.max(1, k.aspect), co = 1 / Math.sqrt(1 + bw * bw), si = bw * co; let nahst = 1e9;
        if (this.sicht) for (let i = 0; i < this.n; i++) {
            if (!this.an[i]) { continue; } const o = i * 4, dx = this.ort[o] - kx, dy = this.ort[o + 1] - ky, dz = this.ort[o + 2] - kz, r = this.ort[o + 3], d = len(dx, dy, dz); if (d - r > this.fern * wahl.sicht) { continue; } if (d < nahst) { nahst = d - r; }
            // outside the view cone, and too far to throw a shadow into it
            const v = dx * VR.x + dy * VR.y + dz * VR.z, s = Math.sqrt(Math.max(0, d * d - v * v)); if (s * co - v * si > r * 1.25 && d > r + wahl.weite * 1.3) { continue; }
            const l = d < r * this.nah * q ? 0 : d < r * this.mittel * q ? 1 : 2, m = this.stufen[Math.min(l, this.stufen.length - 1)], z = n[l]++; for (let j = 0; j < 16; j++) { m.instanceMatrix.array[z * 16 + j] = this.mt[i * 16 + j]; }
        }
        this.stufen.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.castShadow = this.schatten && i < (q < .7 ? 1 : 2) && nahst < wahl.weite * 1.4; if (n[i]) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[i] * 16); m.instanceMatrix.needsUpdate = true; } });
    }
}
let nr = 0; export function sortiereAlle(k, alles) { nr++; for (const h of alle) { if (alles || h.bewegt || nr % 12 === h.takt) { h.sortiere(k); } } }
// one mesh at a fixed place with levels (tiles of the canyon and caves)
export const einzeln = (szene, name, mat, o, opt) => new Haufen(szene, name, mat, [o], opt);
