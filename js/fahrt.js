// fahrt.js - riding: momentum over dunes, take-off, dive and burst out, boost, tricks. Fixed steps of 1/60 s, no drawing in here.
import { clamp, ss, mix, winkel, len, TAU } from './mathe.js';
import { grund, raus, rampeBei, naheKoerper, abstand } from './welt-koerper.js';
import { hoehe } from './gelaende.js';
import { RAND } from './orte-daten.js';
import { melde } from './ereignis.js';

export const DT = 1 / 60, G = 15.5;
// the five sizes: length, radius, cruising and top speed (m/s), turning (rad/s), jump power
export const STUFEN = [null,
    { name: 'Jungwurm', L: 25, R: 1.4, v: 27, vm: 48, dreh: 1.75, sprung: 1 }, { name: 'Springer', L: 50, R: 2.2, v: 31, vm: 57, dreh: 1.5, sprung: 1.28 },
    { name: 'Läufer', L: 90, R: 3.4, v: 40, vm: 72, dreh: 1.25, sprung: 1.36 }, { name: 'Riese', L: 150, R: 5.2, v: 45, vm: 82, dreh: 1.05, sprung: 1.5 }, { name: 'Alter', L: 250, R: 7.4, v: 54, vm: 104, dreh: .92, sprung: 1.72 }];
export function mass(g) { const i = clamp(Math.floor(g), 1, 4), f = clamp(g - i), a = STUFEN[i], b = STUFEN[i + 1], o = {}; for (const k of ['L', 'R', 'v', 'vm', 'dreh', 'sprung']) { o[k] = mix(a[k], b[k], f); } return o; }

export class Fahrt {
    constructor(koerper, { nr = 0, still = false } = {}) {
        Object.assign(this, { k: koerper, nr, still, x: 0, y: 0, z: 0, yaw: 0, v: 0, vy: 0, modus: 'boden', tief: 0, tauchZeit: 0, schub: .6, schubt: false, lenk: 0, gas: 0, roll: 0, rollV: 0, rollZiel: 0, neig: 0, luft: 0, hoch: 0, ab: null, feder: 0, federV: 0, stoss: 0, tricks: [], trick: null, tempoZeit: 1, zeitlupe: 0, sog: 0, ruf: 0, fest: 0, zwang: 0, sterne: 0, auf: 0, wach: 0, strecke: 0, salz: 0, laut: 0, plump: false, vt: 0, energie: 0, delfin: 0, trocken: 0, fluss: 0, kurve: 0, kurvS: 0, gleit: 0, nah: 99, knMin: 99, knT: 0, kratz: 9, hart: false });
        this.setzeGroesse(1);
    }
    setzeGroesse(g) { this.groesse = g; this.m = mass(g); this.m.vm *= 1 + .02 * Math.min(10, this.sterne || 0); this.k.masse(this.m.R, this.m.L); this.sitz = clamp(this.m.L * .215, 4.6, 40); }
    stelle(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.y = grund(x, z) + this.m.R * .25; this.vy = 0; this.modus = 'boden'; this.tief = 0; const dx = -Math.sin(yaw), dz = -Math.cos(yaw), R = this.m.R; this.k.lege(x, this.y, z, dx, dz, (a, b) => hoehe(a, b) + R * .25); }
    sag(art, d = {}) { if (!this.still) { d.wer = this; melde(art, d); } }

    // riding well keeps the flow going: faster, brighter, more music
    plus(x) { this.fluss = clamp(this.fluss + x); }
    // ein = { lenk -1..1, gas -1..1, tauch, schub, roll (-1/1 once), figur (-1/1 once), ruf }
    schritt(ein, dt0 = DT) {
        const m = this.m, R = m.R; this.zeitlupe = Math.max(0, this.zeitlupe - dt0); this.tempoZeit += ((this.zeitlupe > 0 ? .45 : 1) - this.tempoZeit) * Math.min(1, dt0 * 9); const dt = dt0 * this.tempoZeit;
        this.lenk += (clamp(ein.lenk, -1, 1) - this.lenk) * Math.min(1, dt0 * 9); this.gas = ein.gas; this.sog = Math.max(0, this.sog - dt); this.ruf = Math.max(0, this.ruf - dt0); this.zwang = Math.max(0, this.zwang - dt); this.stoss *= Math.exp(-6 * dt0);
        if (ein.ruf && this.ruf <= 0) { this.ruf = 2.2; this.sag('ruf', { x: this.x, z: this.z, R }); }
        // turning: large worms are slower, fast ones too; in the air only a little
        const luft = this.modus === 'luft', vn = this.v / m.vm; let dreh = m.dreh * (1 - .38 * vn) * (luft ? .38 : 1) * ss(0, 5, this.v + 1.5);
        const rand = len(this.x, this.z), zurueck = ss(RAND - 190, RAND - 30, rand); if (zurueck > 0) { const w = Math.atan2(this.x, this.z), d = winkel(w - this.yaw); this.yaw += clamp(d, -1, 1) * zurueck * 2.4 * dt; }
        this.yaw -= this.lenk * dreh * dt; const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
        const tauchen = (ein.tauch || this.zwang > 0) && !luft, vm = m.vm * (1 + .10 * this.fluss + .16 * (this.rausch || 0)); this.fluss = clamp(this.fluss - dt0 * (this.v < m.v * .45 ? .16 : .022)); this.kratz += dt0; this.knT = Math.max(0, this.knT - dt0);

        if (!luft) {
            const w = Math.max(1.6, R * .8), g0 = grund(this.x, this.z, this.y), steig = clamp((grund(this.x + fx * w, this.z + fz * w, this.y) - grund(this.x - fx * w, this.z - fz * w, this.y)) / (2 * w), -.9, .9);
            // speed: seeks the cruising speed, keeps momentum for long, dunes give and take
            let ziel = m.v * (1 + .14 * this.fluss) * (ein.gas < 0 ? 1 + ein.gas : 1 + ein.gas * .34) * (1 + this.salz * .45); if (tauchen) { ziel *= 1.12; } this.schubt = !!ein.schub && this.schub > 0 && this.v > 3 && !tauchen; if (this.schubt) { this.schub = Math.max(0, this.schub - dt * .30); ziel = vm; }
            const a = this.schubt ? (ziel - this.v) * 1.7 + 6 : this.v < ziel ? (ziel - this.v) * .85 : (ziel - this.v) * (ein.gas < -.3 ? 1.5 : this.sog > 0 ? .10 : .26); this.v += a * dt; if (!tauchen) { this.v -= steig / Math.hypot(1, steig) * G * 1.15 * dt * (this.v > 2 ? 1 : 0) * (ein.gas <= -.95 ? .3 : 1); }
            this.v = clamp(this.v, 0, m.vm * 1.22); if (ein.gas <= -.95 && this.v < .6) { this.v = 0; }
            this.schub = Math.min(1, this.schub + dt * (.022 + .10 * clamp(-steig - .08, 0, .5) * vn * 2));
            // carving: a long hard turn winds the worm up, straightening out lets it go
            if (Math.abs(this.lenk) > .62 && this.v > m.v * .5 && !tauchen && !this.plump) { this.kurve += dt; this.kurvS = this.kurve > 1.9 ? 2 : this.kurve > .9 ? 1 : 0; } else if (Math.abs(this.lenk) < .35 || tauchen) { if (this.kurvS && !tauchen) { this.v = Math.min(vm * 1.1, this.v + this.kurvS * (4.5 + R * .7)); this.sog = 1.6; this.schub = Math.min(1, this.schub + .07 * this.kurvS); this.plus(.05 * this.kurvS); this.sag('kurvenschub', { stufe: this.kurvS, x: this.x, y: this.y, z: this.z, R }); } this.kurve = this.kurvS = 0; }
            const z0 = this.z, x0 = this.x; this.bewege(fx, fz, dt); const gz = grund(this.x, this.z, this.y), sinkt = this.tief;
            // diving: depth follows softly; letting go shoots the worm out, higher the longer it was down
            // plunge after a jump: the way goes on under the sand and comes up again by itself like a dolphin; holding turns it into a dive
            if (this.plump) {
                this.vt -= (27 + R * 1.3) * dt; this.tief = Math.min(R * 3.2 + 5, Math.max(0, this.tief + this.vt * dt)); if (tauchen && this.vt < 0) { this.plump = false; this.tauchZeit = .3; } else if (this.tief <= 0 && this.vt < 0) {
                    this.plump = false; const hoch = Math.min(12 + R * .6, -this.vt * .52); if (this.imFels()) { this.tauchZeit = .2; this.zwang = .3; } else if (hoch > 3.4) { this.vy = hoch; this.modus = 'luft'; this.beginnLuft('auftauchen', .2); this.y = gz + R * .25; this.unten = true; this.schreibe(fx, fz, dt); return; } else { this.federV = hoch * .5; } }
            } else if (tauchen) { if (this.tauchZeit === 0) { this.sag('eintauchen', { x: this.x, y: gz, z: this.z, R, v: this.v }); } this.tauchZeit += dt; this.tief += (R * 2.15 + .8 - this.tief) * Math.min(1, dt * 4.2); }
            else if (this.tauchZeit > 0) { if (this.imFels()) { this.tief += (R * 2.15 + .8 - this.tief) * Math.min(1, dt * 4); this.tauchZeit += dt; } else { const kraft = Math.max(ss(.05, 1.5, this.tauchZeit), clamp(this.energie / 24)), vy = (6.5 + 15.5 * kraft) * m.sprung * (1 + .06 * Math.min(5, this.delfin)); this.tauchZeit = 0; this.energie = 0; this.vy = vy; this.modus = 'luft'; this.beginnLuft('auftauchen', kraft); this.y = gz + R * .25 - this.tief; this.unten = true; this.schreibe(fx, fz, dt); return; } }
            else { this.tief += (0 - this.tief) * Math.min(1, dt * 5); }
            // head springs in after a landing, like a dolphin
            this.federV += (-this.feder * 46 - this.federV * 7.5) * dt; this.feder += this.federV * dt;
            const yb = gz + R * .25 - this.tief + this.feder, vg = (yb - this.y) / dt; const vyAlt = this.vy;
            // take-off: the ground falls away faster than a thrown body would
            if (!tauchen && !this.plump && this.tauchZeit === 0 && sinkt < R * .5 && this.v > 9 && vyAlt > 2.4 && yb < this.y + vyAlt * dt - G * dt * dt - .004 - .012 * R && (vyAlt - vg > 1.5 || gz < g0 - R * .6)) {
                const rp = rampeBei(x0, z0); this.vy = vyAlt * (rp ? 1.10 : 1.17) + (rp ? 1.5 : .6); this.modus = 'luft'; this.unten = false; this.y += this.vy * dt; this.beginnLuft('absprung', clamp(this.vy / 20), rp && rp.t > .8 ? rp.r : null);
            } else { this.y = Math.abs(yb - this.y) > R * 2.5 + 2 ? yb : yb; this.vy = mix(vyAlt, clamp(vg, -40, 45), Math.min(1, dt * 22)); }
            this.neig += (Math.atan(steig) - this.neig) * Math.min(1, dt * 7); this.rollZiel = 0; this.roll += (winkel(-this.lenk * .42 * ss(4, 25, this.v)) - winkel(this.roll)) * Math.min(1, dt * 5); this.rollV = 0; this.steig = steig; this.gleit = Math.max(0, this.gleit - dt * 4); if (!tauchen && !this.plump && this.tief < R * .3) { this.trocken += dt; if (this.trocken > 1.6) { this.delfin = 0; } } else { this.trocken = 0; }
        } else {
            this.vy -= G * dt; this.y += this.vy * dt; this.luft += dt; this.v *= 1 - .012 * dt; const gl = ein.schub && this.schub > 0 && !ein.tauch; this.gleit += ((gl ? 1 : 0) - this.gleit) * Math.min(1, dt * 7); if (gl) { this.schubt = true; this.schub = Math.max(0, this.schub - dt * .15); this.v = Math.min(vm * 1.12, this.v + 7 * dt); if (this.vy < 5) { this.vy += G * .56 * dt; } } else { this.schubt = false; }
            if (ein.tauch && this.luft > .22 && this.vy < 9 && !this.unten) { this.vy -= G * 1.25 * dt; this.kopfsprung = true; } this.fluss = clamp(this.fluss + dt * .045);
            this.bewege(fx, fz, dt); const gz = grund(this.x, this.z, this.y - this.vy * dt), yb = gz + R * .25; this.tief = clamp(yb - this.y, 0, R * 2.5); this.hoch = Math.max(this.hoch, this.y - gz); if (this.unten && this.y > gz - R * .4) { this.unten = false; this.sag('durchbruch', { x: this.x, y: gz, z: this.z, R, v: this.v, vy: this.vy }); }
            this.neig += (Math.atan2(this.vy, Math.max(8, this.v)) - this.neig) * Math.min(1, dt * 6);
            // rolls: every swipe adds a full turn, always finished before the landing
            if (ein.roll) { this.rollZiel += ein.roll * TAU; this.tricks.push(ein.roll > 0 ? 'rechts' : 'links'); this.sag('drehung', { x: this.x, y: this.y, z: this.z }); } if (ein.figur && !this.trick) { this.trick = { art: ein.figur > 0 ? 'wirbel' : 'fahne', t: 0 }; this.tricks.push(this.trick.art); this.sag('drehung', { x: this.x, y: this.y, z: this.z }); }
            const rest = (this.rollZiel - this.lenk * .3) - this.roll; this.rollV += (rest * 26 - this.rollV * 8.5) * dt; this.roll += this.rollV * dt;
            if (this.y <= yb && this.vy < 0) { this.lande(gz, yb, fx, fz, tauchKommt(ein)); }
        }
        if (this.trick) { this.trick.t += dt / (this.trick.art === 'wirbel' ? .75 : 1.5); if (this.trick.t >= 1) { this.trick = null; } }
        // mouth: open when calling and bursting out, otherwise nearly closed
        const auf = this.ruf > .3 ? 1 : this.modus === 'luft' && this.vy > 2 ? .8 : .06 + .05 * Math.sin(this.strecke * .11); this.auf += (auf - this.auf) * Math.min(1, dt0 * 6); this.schreibe(fx, fz, dt);
    }
    beginnLuft(art, kraft, rampe) { this.luft = 0; this.abArt = art; this.hoch = 0; this.tricks = []; this.rollZiel = 0; this.roll = winkel(this.roll); this.rollV = 0; this.ab = { x: this.x, z: this.z, y: this.y, rampe }; if (rampe) { this.schub = Math.min(1, this.schub + .25); } this.zeitlupe = this.vy > 13 ? .42 : 0; this.sag(art, { x: this.x, y: this.y, z: this.z, R: this.m.R, v: this.v, vy: this.vy, kraft, rampe }); }
    lande(gz, yb, fx, fz, tauch) {
        const R = this.m.R, w = Math.max(2, R), steig = (grund(this.x + fx * w, this.z + fz * w, this.y) - grund(this.x - fx * w, this.z - fz * w, this.y)) / (2 * w), bahn = Math.atan2(this.vy, Math.max(6, this.v)), wucht = Math.max(0, steig * this.v - this.vy);
        // clean = the path fits the slope; gives extra speed and boost
        const sauber = ss(.80, .16, Math.abs(bahn - Math.atan(steig))) * ss(.35, .8, this.luft), weit = len(this.x - this.ab.x, this.z - this.ab.z); this.v = Math.min(this.m.vm * 1.2, this.v * (1 + .20 * sauber) + sauber * 3); if (sauber > .4) { this.sog = 2.2; }
        this.schub = Math.min(1, this.schub + clamp(this.luft * .09 + sauber * .16 + this.tricks.length * .12, 0, .6)); this.modus = 'boden'; this.y = yb; this.vy = clamp(steig * this.v, -30, 30); this.stoss = clamp(wucht / 26); this.tief = 0; this.feder = 0;
        // sand gives way: deep plunge; ramps, rock and paving do not
        const hart = !!rampeBei(this.x, this.z) || gz > hoehe(this.x, this.z) + 2, kopf = tauch || this.kopfsprung; this.hart = hart; this.kopfsprung = false; if (!hart && (wucht > 7.5 || tauch)) { this.plump = true; this.vt = clamp(wucht * .60 + (kopf ? 4 : 0), 5, 14 + R * 1.7); this.energie = wucht * (kopf ? 1.15 : .8); this.federV = 0; } else { this.federV = -clamp(wucht * .55, 0, 9 + R * 1.6) * (.6 + R * .10); }
        if (this.plump && (kopf || sauber > .45)) { this.delfin++; this.plus(.07 + .03 * Math.min(4, this.delfin)); } else if (sauber > .45) { this.plus(.06); } this.plus(this.tricks.length * .05); this.trocken = 0; this.zeitlupe = 0; this.roll = winkel(this.roll);
        this.sag('landung', { x: this.x, y: gz, z: this.z, R, v: this.v, wucht, sauber, luft: this.luft, hoch: this.hoch, weit, tricks: this.tricks, rampe: this.ab.rampe, tor: this.torJetzt, plump: this.plump, kopf, hart, delfin: this.delfin, dx: fx, dz: fz, bahn }); this.torJetzt = false;
    }
    imFels() { for (const k of naheKoerper(this.x, this.z)) { if (!k.aus && !k.weich && !k.masch && k.d(this.x, hoehe(this.x, this.z) + this.m.R * .6, this.z) < this.m.R * .8) { return true; } } return false; }
    bewege(fx, fz, dt) {
        const x0 = this.x, z0 = this.z, R = this.m.R; this.x += fx * this.v * dt; this.z += fz * this.v * dt; this.strecke += this.v * dt;
        const unter = this.modus === 'boden' && this.tief > R * 1.3; if (!unter) {
            const nah = abstand(this.x, this.y + R * .4, this.z); if (this.v > 17 && nah < R + 3.4) { this.knMin = Math.min(this.knMin, nah); } else if (this.knMin < 90 && nah > this.knMin + 2.2) { if (this.kratz > .9 && this.knT <= 0 && this.knMin > R * .5) { this.knT = 1.1; this.plus(.09); this.schub = Math.min(1, this.schub + .06); const l = abstand(this.x + fz * 9 - fx * 9, this.y + R * .4, this.z - fx * 9 - fz * 9), r = abstand(this.x - fz * 9 - fx * 9, this.y + R * .4, this.z + fx * 9 - fz * 9); this.sag('knapp', { x: this.x, y: this.y, z: this.z, d: this.knMin - R, seite: l < r ? -.8 : .8 }); } this.knMin = 99; } this.nah = nah;
            const a = raus(this.x, this.y + R * .4, this.z, R * .92); if (a[2] > 0) { this.kratz = 0;
                // glide along the rock: turn towards the free direction, lose only what hits head-on
                this.x += a[0]; this.z += a[1]; const l = len(a[0], a[1]) || 1, nx = a[0] / l, nz = a[1] / l, d = fx * nx + fz * nz; if (d < 0) { const tx = fx - nx * d * 1.12, tz = fz - nz * d * 1.12, w = Math.atan2(-tx, -tz); this.yaw += clamp(winkel(w - this.yaw), -4.2 * dt, 4.2 * dt); this.v *= 1 + d * .35 * dt; if (d < -.45 && this.modus === 'boden' && this.v > 8 && !this.plump) { this.zwang = Math.max(this.zwang, .7); } if (d < -.35 && this.v > 14) { this.sag('schramme', { x: this.x - nx * R, y: this.y, z: this.z - nz * R, v: this.v }); } }
            }
            const weg = len(this.x - x0, this.z - z0) / dt; if (this.v > 5 && weg < this.v * .3) { this.fest += dt; } else { this.fest = Math.max(0, this.fest - dt * 2); } if (this.fest > .3 && this.modus === 'boden') { this.fest = 0; this.zwang = 1.4; }
        }
        const r = len(this.x, this.z); if (r > RAND) { this.x *= RAND / r; this.z *= RAND / r; }
    }
    schreibe(fx, fz, dt) {
        const c = Math.cos(this.roll), s = Math.sin(this.roll), rx = -fz, rz = fx, cp = Math.cos(this.neig), sp = Math.sin(this.neig); // up vector of the unrolled frame, then roll around the axis
        const ux = -fx * sp, uy = cp, uz = -fz * sp, k = this.k; k.schritt(this.x, this.y, this.z, rx * c - ux * s, -uy * s, rz * c - uz * s);
        const R = this.m.R, still = ss(6, 0, this.v), ziel = this.modus === 'boden' && this.tief < R * .5 ? R * (.42 + .75 * (this.schubt ? 1 : 0) + still * 2.7 + (this.ruf > .3 ? 1.6 : 0)) : 0; this.wach += dt; k.heben += (ziel - k.heben) * Math.min(1, dt * 2.6); k.hebL = R * (5.5 + still * 3); k.auf = this.auf; k.glut = clamp(this.v / this.m.vm * 1.15) + (this.schubt ? .25 : 0) + this.fluss * .45 + (this.rausch || 0) * .9; k.regung = clamp(this.v / this.m.vm);
    }
}
const tauchKommt = e => !!e.tauch;
