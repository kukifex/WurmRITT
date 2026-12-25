// fahrbild.js - what a moving worm does to the sand: furrow, walls, bow wave, dust along the flanks, fountains, travelling hump.
import { clamp, ss } from './mathe.js';
import { U } from './licht.js';
import { hoehe, bodenArt } from './gelaende.js';
import { STAUB, FUNKE, GLUT } from './teilchen.js';
import { hoere } from './ereignis.js';

const Z = Math.random, zz = (a, b) => a + (b - a) * Z(), P = [0, 0, 0, 0, 0, 0], Q = [0, 0, 0, 0, 0, 0];
export class Fahrbild {
    // sand of this player: tinted by the look that was chosen
    st(x, y, z, vx, vy, vz, g0, g1, l, h, a) { const c = this.eigen && this.ton; if (c) { this.t.neu(STAUB, x, y, z, vx, vy, vz, g0, g1, l, (.60 + .24 * h) * c[0], (.385 + .20 * h) * c[1], (.225 + .165 * h) * c[2], a); if (this.gold && Z() < .25) { this.t.neu(FUNKE, x, y + .3, z, vx, vy * 1.8 + 2, vz, .09, .03, l * .8, 2.6, 1.6, .4, 1); } } else { this.t.sand(x, y, z, vx, vy, vz, g0, g1, l, h, a); } }
    constructor(gelaende, teilchen) { this.g = gelaende; this.t = teilchen; this.s = new Map(); this.ton = null; this.gold = false; this.eigen = false; hoere('landung', d => this.landung(d)); hoere('durchbruch', d => this.fontaene(d.x, d.y, d.z, d.R, clamp(d.vy / 22, .5, 1.3), d.v)); hoere('eintauchen', d => this.fontaene(d.x, d.y, d.z, d.R, .55, d.v)); hoere('absprung', d => this.fontaene(d.x, d.y, d.z, d.R, .30, d.v)); hoere('schramme', d => this.funken(d.x, d.y, d.z, 3)); }
    huegel(platz, x, z, h, r) { U.uBeule.value[platz].set(x, z, h, r); }
    // one worm: furrow under the head, dust; staerke 0..1 = share of the particles it may use
    zug(w, k, R, v, tief, luft, dt, staerke = 1, platz = -1, dx = 0, dz = -1) {
        this.eigen = platz === 0; const kx = k.kopf[0], ky = k.kopf[1], kz = k.kopf[2], g = hoehe(kx, kz); let s = this.s.get(w); if (!s) { s = { x: kx, z: kz, e: 0 }; this.s.set(w, s); }
        const unten = ky - g, frei = unten > R * .95; if (Math.hypot(kx - s.x, kz - s.z) > R * 6 + 20) { s.x = kx; s.z = kz; }
        if (!frei && v > .5) { const d = Math.hypot(kx - s.x, kz - s.z); if (d > R * .3) { if (unten > -R * 1.2) { const q = clamp((unten + R * 1.2) / R); this.g.druck(s.x, s.z, kx, kz, R * 1.08, Math.min(7, R * .50) * q, Math.min(5.5, R * .52)); } else { this.g.druck(s.x, s.z, kx, kz, R * .9, 0, R * .20); } s.x = kx; s.z = kz; } } else if (frei) { s.x = kx; s.z = kz; }
        if (platz >= 0) { const h = ss(R * .3, R * 1.5, -unten) * (v > 1 ? 1 : .4); this.huegel(platz, kx, kz, R * 1.05 * h, R * 1.75); this.huegel(platz + 1, kx - dx * R * 2.6, kz - dz * R * 2.6, R * .62 * h, R * 1.5); }
        if (staerke <= 0) { return; } const t = this.t, vn = clamp(v / 60), m = t.menge * staerke; s.e += dt * m * (v < 1 ? 1.5 : 10 + 62 * vn); let n = Math.min(14, s.e | 0); s.e -= n; const fx = dx * v, fz = dz * v, salz = this.salz || 0;
        while (n-- > 0) {
            const weit = Z(), l = k.L * weit * weit * .8 + R * .6; k.roh(l, P); k.roh(l + R * .5, Q); const u = P[1] - hoehe(P[0], P[2]); if (u > R * 1.1 || u < -R * 1.4) { continue; } let ax = P[0] - Q[0], az = P[2] - Q[2]; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al; const se = Z() < .5 ? -1 : 1, q = R * zz(.85, 1.35), nah = 1 - weit, x = P[0] - az * se * q, z = P[2] + ax * se * q, y = hoehe(x, z), h = (.6 + 3.4 * nah) * (1 + R * .16) * (.3 + vn);
            this.st(x, y + R * .06, z, -az * se * zz(.6, 2.6) * (1 + R * .25) * (.3 + vn) + ax * v * .10, h, ax * se * zz(.6, 2.6) * (1 + R * .25) * (.3 + vn) + az * v * .10, R * zz(.18, .40) + .15, R * zz(.65, 1.35) * (.6 + vn) + .5, zz(1.0, 2.3), zz(.25, 1), zz(.13, .34) * (.35 + .65 * nah) * (1 - salz * .5));
        }
        // bow wave at the head, grains thrown aside
        if (!frei && unten > -R && v > 7) { s.b = (s.b || 0) + dt * m * (14 + 60 * vn); let b = Math.min(10, s.b | 0); s.b -= b; while (b-- > 0) { const se = Z() < .5 ? -1 : 1, x = kx + dx * R * .7 - dz * se * R * zz(.6, 1.05), z = kz + dz * R * .7 + dx * se * R * zz(.6, 1.05), y = hoehe(x, z), h = (1.5 + 5.5 * vn) * (.7 + R * .16) * zz(.5, 1.2), sw = (2 + 7 * vn) * (.6 + R * .18) * zz(.5, 1.2); if (Z() < .55) { this.st(x, y, z, -dz * se * sw + fx * .35, h, dx * se * sw + fz * .35, R * .22 + .1, R * zz(.7, 1.3) + .3, zz(.7, 1.4), zz(.4, 1), zz(.22, .46)); } else { t.neu(FUNKE, x, y + .1, z, -dz * se * sw * 1.4 + fx * .5, h * 1.5, dx * se * sw * 1.4 + fz * .5, .05 + R * .012, .03, zz(.5, 1.1), 1.1, .62, .30, .55); } } }
    }
    fontaene(x, y, z, R, k, v = 0) {
        const t = this.t, n = Math.round((16 + 26 * k) * t.menge); for (let i = 0; i < n; i++) { const w = Z() * 6.283, q = Math.sqrt(Z()), c = Math.cos(w), s = Math.sin(w), h = (4 + 13 * k * Z()) * (.55 + R * .16), a = (1 + 5 * Z()) * (.6 + R * .20) * k; t.sand(x + c * q * R, y + Z() * R * .3, z + s * q * R, c * a, h, s * a, R * zz(.25, .6) + .2, R * zz(1.1, 2.3) * (.5 + k * .6) + .4, zz(1.3, 2.9), zz(.25, 1), zz(.20, .44)); }
        for (let i = 0; i < n; i++) { const w = Z() * 6.283, c = Math.cos(w), s = Math.sin(w), a = (2 + 9 * Z()) * (.5 + R * .16) * k; t.neu(FUNKE, x + c * R * .8, y + .2, z + s * R * .8, c * a, zz(6, 19) * k * (.6 + R * .12), s * a, .05 + R * .014, .03, zz(.8, 1.9), 1.1, .60, .28, .6); }
    }
    landung(d) { const k = clamp(d.wucht / 22, .15, 1.25); this.fontaene(d.x, d.y, d.z, d.R, k * .8, d.v); if (d.sauber > .5) { this.ring(d.x, d.y, d.z, d.R, k); } }
    ring(x, y, z, R, k, farbe) { const t = this.t, n = Math.round(26 * t.menge); for (let i = 0; i < n; i++) { const w = i / n * 6.283, c = Math.cos(w), s = Math.sin(w), a = (9 + 7 * k) * (.7 + R * .16); t.sand(x + c * R, y + .2, z + s * R, c * a, zz(.6, 1.8), s * a, R * .3 + .2, R * 1.3 + .8, zz(.9, 1.5), .9, .30); } }
    funken(x, y, z, n) { for (let i = 0; i < n * this.t.menge; i++) { this.t.neu(FUNKE, x, y + zz(0, 1.5), z, zz(-6, 6), zz(1, 9), zz(-6, 6), .07, .02, zz(.3, .8), 3, 1.5, .5, 1); this.t.sand(x, y, z, zz(-2, 2), zz(1, 3), zz(-2, 2), .3, 1.8, 1.1, .2, .3); } }
    glanz(x, y, z, r, g, b, n = 18, s = 1) { for (let i = 0; i < n * this.t.menge; i++) { const w = Z() * 6.283, a = zz(2, 9) * s; this.t.neu(FUNKE, x, y, z, Math.cos(w) * a, zz(2, 11) * s, Math.sin(w) * a, .10 * s, .03, zz(.6, 1.5), r, g, b, 1); } this.t.neu(GLUT, x, y, z, 0, 1, 0, 1 * s, 4.2 * s, .45, r, g, b, .55); }
}
export { STAUB, bodenArt };
