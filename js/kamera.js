// kamera.js - behind the rider: pulls back and sinks with speed, sees the whole arc in the air, never inside ground or rock.
import * as T from '../lib/three.module.js';
import { clamp, ss, mix, folge, noise, winkel } from './mathe.js';
import { hoehe } from './gelaende.js';
import { abstand, grund } from './welt-koerper.js';
const V = (x, y, z) => new T.Vector3(x, y, z), a = V(), b = V(), c = V(), O = [0, 0, 0, 0, 0, 0];

export class Kamera {
    constructor(seiten) { this.k = new T.PerspectiveCamera(60, seiten, .25, 6000); Object.assign(this, { p: V(), z: V(), yaw: 0, hoch: 0, weit: 8, fov: 60, t: 0, stoss: 0, dreh: 0, kipp: 0, drehZ: 0, kippZ: 0, ruhe: 9, erst: true, beben: true, zug: true, nah: 0, raum: 0, roll: 0 }); }
    // the player looks around: dx, dy in screen heights; swings back after a moment
    schau(dx, dy) { this.drehZ = clamp(this.drehZ - dx * 3.4, -3.1, 3.1); this.kippZ = clamp(this.kippZ + dy * 1.7, -.35, .9); this.ruhe = 0; }
    setze(f, r, dt, stand) {
        this.t += dt; this.ruhe += dt; const bl = this.blick; if (bl) { bl.t -= dt; const w0 = Math.atan2(-(bl.x - r.pos.x), -(bl.z - r.pos.z)), w = winkel(w0 - this.yaw); if (bl.t < 0 || this.ruhe < .3) { this.blick = null; } else { this.drehZ = clamp(w, -2.7, 2.7) * bl.k; this.kippZ = .10; this.dreh = folge(this.dreh, this.drehZ, 9, dt); } } else if (this.ruhe > 1.4) { this.drehZ = folge(this.drehZ, 0, 2, dt); this.kippZ = folge(this.kippZ, 0, 2, dt); } this.dreh = folge(this.dreh, this.drehZ, 12, dt); this.kipp = folge(this.kipp, this.kippZ, 12, dt);
        const R = f.m.R, vn = clamp(f.v / 95), rel = clamp(f.v / f.m.vm), luft = f.modus === 'luft', tief = ss(R * .6, R * 1.7, f.tief), k = this.k, still = ss(5, 0, f.v);
        // direction: between the rider's place and the head, so that curves are seen early
        const K = f.k.kopf, w0 = Math.atan2(-(K[0] - r.pos.x), -(K[2] - r.pos.z)), ziel = f.yaw + winkel(w0 - f.yaw) * .55; if (this.erst) { this.yaw = ziel; } this.yaw += winkel(ziel - this.yaw) * (1 - Math.exp(-(3.2 + rel * 1.2) * dt));
        const eng = this.raum = folge(this.raum, abstand(r.pos.x, r.pos.y + 3, r.pos.z) < 26 ? 1 : 0, 2, dt), hub = clamp((r.pos.y - hoehe(r.pos.x, r.pos.z)) / 30) * (luft ? 1 : .4);
        const weit = (4.5 + R * .98) * (1 + (this.zug ? .26 : .1) * rel + hub * .75 + still * .25 - eng * .18) + (f.schubt && this.zug ? .8 + R * .2 : 0); this.weit = folge(this.weit, weit, 2.4, dt);
        const hw = (2.15 + R * .42) * (1 - .24 * rel + hub * .30 + still * .22) + this.kipp * this.weit * .8 + tief * R * .9, y = this.yaw + this.dreh, sx = Math.cos(this.yaw) * (.95 + R * .15) * (1 - Math.abs(this.dreh) / 3.2), sz = -Math.sin(this.yaw) * (.95 + R * .15) * (1 - Math.abs(this.dreh) / 3.2);
        // target points: softly behind in height, so that waves are felt but not copied
        const gx = r.pos.x, gz = r.pos.z, by = tief > .02 ? mix(r.pos.y, hoehe(gx, gz) + 1.4, tief) : r.pos.y; if (this.erst) { this.hoch = by; } this.hoch = folge(this.hoch, by, luft ? 7 : 6.5, dt); this.hoch = clamp(this.hoch, by - 2.5 - R * .8, by + 2.5 + R * .8);
        a.set(gx + Math.sin(y) * this.weit + sx, this.hoch + hw, gz + Math.cos(y) * this.weit + sz); const vorn = 9 + R * 5 + f.v * .16; b.set(gx - Math.sin(this.yaw) * vorn * Math.cos(this.dreh) + sx * .35, this.hoch + 1.55 + R * .10 + (luft ? clamp(f.vy * .10, -3.4, 1.6) : clamp((f.steig || 0) * vorn * .55, -5, 6)) - this.kipp * 6 + still * R * .5, gz - Math.cos(this.yaw) * vorn * Math.cos(this.dreh) + sz * .35);
        if (Math.abs(this.dreh) > .02) { const q = clamp(Math.abs(this.dreh) / .8); b.lerp(c.set(gx, this.hoch + 1.6, gz), q); }
        // free sight: pull in until the camera is out of the rock
        let s = 1; c.set(gx, this.hoch + 2.2, gz); for (let i = 1; i <= 8; i++) { const u = i / 8, x = mix(c.x, a.x, u), yy = mix(c.y, a.y, u), z = mix(c.z, a.z, u); if (abstand(x, yy, z) < .9) { s = Math.max(.16, (i - 1) / 8); break; } } this.nah = s < this.nah ? folge(this.nah, s, 14, dt) : folge(this.nah, s, 2.5, dt); if (this.erst) { this.nah = s; } a.lerp(c, 1 - this.nah);
        // never inside the own worm: its body follows in an arc right through the place behind the rider
        for (let n = 0, sl = r.s + R * .5; n < 26 && sl < f.k.L; n++, sl += Math.max(.8, R * .7)) { if (sl > r.s + this.weit * 2.4) { break; } f.k.ort(sl, O); let dx = a.x - O[0], dy = a.y - O[1] + .01, dz = a.z - O[2]; const d = Math.hypot(dx, dy, dz), m = R * 1.42 + .8; if (d < m) { if (dy < 0) { dy *= -.3; } const l = Math.hypot(dx, dy, dz) || 1; a.x = O[0] + dx / l * m; a.y = O[1] + dy / l * m; a.z = O[2] + dz / l * m; } }
        const gy = grund(a.x, a.z, a.y + 3) + .9 + R * .06; if (a.y < gy) { a.y = gy; }
        if (this.erst) { this.p.copy(a); this.z.copy(b); this.erst = false; } const st = stand ? 3 : 1; this.p.x = folge(this.p.x, a.x, 26 / st, dt); this.p.z = folge(this.p.z, a.z, 26 / st, dt); this.p.y = Math.max(gy, folge(this.p.y, a.y, 13 / st, dt)); this.z.x = folge(this.z.x, b.x, 14 / st, dt); this.z.z = folge(this.z.z, b.z, 14 / st, dt); this.z.y = folge(this.z.y, b.y, 7 / st, dt);
        this.stoss = Math.max(this.stoss * Math.exp(-4.5 * dt), f.stoss * .9); const be = this.beben ? this.stoss * .34 + (luft ? 0 : rel * rel * .030) + (f.schubt ? .035 : 0) + (this.fern || 0) : 0, q = this.t; k.position.copy(this.p); k.position.x += (noise(q * 14, 1) - .5) * be * 2; k.position.y += (noise(q * 16, 5) - .5) * be * 2.6; // the rider stays in the picture, however steep it gets
        { const zx = this.z.x - k.position.x, zy = this.z.y - k.position.y, zz = this.z.z - k.position.z, l = Math.hypot(zx, zz) || 1, rx = r.pos.x - k.position.x, rz = r.pos.z - k.position.z, rl = Math.max(1.5, Math.hypot(rx, rz)), w1 = Math.atan2(zy, l), w2 = Math.atan2(mix(r.pos.y, this.hoch, tief) + 1.7 - k.position.y, rl), m = k.fov * Math.PI / 180, w = clamp(w1, w2 - m * .30, w2 + m * .24); if (w !== w1) { this.z.y = k.position.y + Math.tan(clamp(w, -1.3, 1.3)) * l; } }
        k.up.set(0, 1, 0); k.lookAt(this.z);
        this.roll = folge(this.roll, -f.lenk * .055 * rel + (luft ? -(f.lenk || 0) * .05 : 0), 4, dt); k.rotateZ(this.roll + (noise(q * 11, 9) - .5) * be * .06);
        const fz = 57 + (this.zug ? rel * rel * 17 + (f.schubt ? 7 : 0) : rel * 5) - eng * 2; this.fov = folge(this.fov, fz + (f.fluss || 0) * 3 + (f.gleit || 0) * 4, 3.4, dt); const h = k.aspect < 1.2 ? this.fov * 1.15 : this.fov; if (Math.abs(k.fov - h) > .02) { k.fov = h; k.updateProjectionMatrix(); } k.updateMatrixWorld();
    }
}
