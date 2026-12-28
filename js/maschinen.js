// maschinen.js - ships, harvesters and the flyers that lift them, factory arms, caravans, walkers, drones. All of it is a function of the
// world time (timetables); only reactions to the player are events with a time stamp.
import * as T from '../lib/three.module.js';
import { U } from './licht.js';
import { Haufen } from './haufen.js';
import * as St from './stoffe.js';
import { hoehe } from './gelaende.js';
import { ort, HAFEN_PLATZ, FELDER } from './orte-daten.js';
import { bewegt } from './orte.js';
import { Fahrplan, uhr } from './uhr.js';
import { clamp, ss, mix, len, TAU, winkel, noise } from './mathe.js';
import { GLUT, RAUCH, STAUB } from './teilchen.js';
import { hoere, melde } from './ereignis.js';

const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), g = new T.Vector3(), o3 = new T.Vector3(), R = Math.random;
const stell = (h, i, x, y, z, ry, rx = 0, rz = 0, s = 1) => { m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), g.setScalar(s)); h.an[i] = 1; h.matrix(i, m, s); };
const welt = (x, y, z) => o3.set(x, y, z).applyMatrix4(m);                                      // point on the thing placed last
export const klang = [];                                      // sounding things for ton.js: { art, x, y, z, vx, vy, vz, k }

export function baue(S) {
    const s = S.szene, met = S.stoffe.metall, fein = S.stoffe.fein, t = S.teilchen, k = S.kam.k; const quell = (art, x, y, z, vx, vy, vz, st, rate) => { klang.push({ art, x, y, z, vx, vy, vz, k: st, rate }); }, nah = (x, z, d) => len(x - k.position.x, z - k.position.z) < d;
    const triebwerk = (n, x, y, z, gr, dt, staerke, wx, wy, wz) => { if (!nah(x, z, 900) || staerke < .03) { return; } if (R() < dt * 34 * t.menge * n) { t.neu(GLUT, x, y, z, wx * 8, wy * 8, wz * 8, gr * (.9 + R() * .4), gr * .5, .28, 1.7 * staerke, .62 * staerke, .16 * staerke, .75); t.neu(GLUT, x, y, z, wx * 34, wy * 34, wz * 34, gr * .8, gr * .15, .55, 1.3 * staerke, .36 * staerke, .06, .55); } };
    // ---------- ships: port lines (land, wait, start) and fly-bys ----------
    const sch = new Haufen(s, 'schiff', met, [], { r: 30, max: 9, bewegt: true, nah: 9, mittel: 26 }), jag = new Haufen(s, 'jaeger', fein, [], { r: 13, max: 8, bewegt: true, nah: 12, mittel: 34 }); const linie = HAFEN_PLATZ.map(([x, z], i) => ({ x, z, y: hoehe(x, z), f: new Fahrplan(300 + i, [96, 78, 70][i], [90, 74, 66][i], [30, 52, 8][i]), g: [1.25, .8, 1][i], h: i ? jag : sch, i: i ? i - 1 : 0, r: 44 }));
    const vorbei = [0, 1, 2, 3].map(i => ({ f: new Fahrplan(900 + i * 7, [44, 58, 72, 37][i], [34, 40, 46, 24][i], [12, 40, 5, 20][i]), h: i % 2 ? jag : sch, i: i % 2 ? 2 + (i >> 1) : 1 + (i >> 1) })); const eroeffnung = { h: sch, i: 4 };
    S.druck = null; // shock wave of a launch, felt by the player
    const flug = (dt, zeit) => {
        for (const l of linie) {
            const a = l.f.jetzt(zeit); if (!a) { l.h.an[l.i] = 0; l.steht = false; continue; } const w = a.w, D = l.f.dauer; if (a.neu) { a.neu = false; l.a0 = w() * TAU; l.a1 = w() * TAU; } const land = 17, start = D - 15; let y, d = 0, ri, kipp = 0, sub = 0; const G = l.h === sch ? 7 * l.g : 3.2 * l.g;
            if (a.t < land) { const p = 1 - a.t / land, u = p * p; y = l.y + G + 240 * u * (.35 + .65 * p) + 14 * ss(0, .25, p); d = 900 * Math.pow(p, 1.7); ri = l.a0; kipp = -.20 * ss(0, .4, p); sub = ss(.75, .15, p) * ss(0, .05, p) + .25; } else if (a.t < start) { y = l.y + G - .3 * ss(land, land + 1, a.t); ri = l.a0 + winkel(l.a1 - l.a0) * ss(start - 16, start - 6, a.t); sub = ss(start - 2.5, start, a.t); } else { const p = (a.t - start) / 15; y = l.y + G + 26 * ss(0, .25, p) + 330 * p * p; d = -1300 * Math.pow(p, 2.6); ri = l.a1; kipp = .34 * ss(.12, .5, p); sub = 1; }
            const x = l.x + Math.sin(ri) * d, z = l.z + Math.cos(ri) * d; stell(l.h, l.i, x, y, z, ri, kipp, 0, l.g); l.steht = a.t > land && a.t < start; const bo = clamp(1 - (y - l.y - G) / 46) * sub; const hi = l.h === sch ? [[0, 0, 26], [17, -1, 20], [-17, -1, 20]] : [[2.6, .2, 10], [-2.6, .2, 10]]; for (const p of hi) { const w0 = welt(...p); triebwerk(1, w0.x, w0.y, w0.z, (l.h === sch ? 7 : 2.6) * l.g, dt, a.t > land + 1 && a.t < start - 2 ? 0 : 1, Math.sin(ri), -.3 - bo, Math.cos(ri)); }
            if (bo > .05 && nah(l.x, l.z, 700)) { for (let n = R() < dt * 60 * bo * t.menge ? 3 : 0; n--;) { const w0 = R() * TAU, c = Math.cos(w0), q0 = Math.sin(w0), r0 = 8 + R() * 16; t.sand(l.x + c * r0, l.y + 1, l.z + q0 * r0, c * (22 + R() * 26), 1 + R() * 5, q0 * (22 + R() * 26), 3, 13 + R() * 8, 1.6 + R() * 1.5, .5 + R() * .5, .34 * bo); } }
            quell('triebwerk', x, y, z, 0, 0, 0, (.35 + .65 * bo) * (a.t > land + 1 && a.t < start - 3 ? .10 : 1) * (l.h === sch ? 1 : .6)); if (a.t >= start && !l.los) { l.los = true; melde('start', { x: l.x, y: l.y, z: l.z }); } if (a.t < start) { l.los = false; }
        }
        for (const l of vorbei) {
            const a = l.f.jetzt(zeit); if (!a) { l.h.an[l.i] = 0; continue; } if (a.neu) { a.neu = false; const w = a.w, r = w() * TAU, qx = (w() - .5) * 1500, qz = (w() - .5) * 1500; Object.assign(l, { r, qx, qz, hh: l.h === sch ? w.von(110, 220) : w.von(48, 120), g: l.h === sch ? w.von(1, 1.7) : w.von(1, 1.4), bo: w.von(-.35, .35) }); } const u = a.p * 2 - 1, W0 = l.h === sch ? 2300 : 2600, r = l.r + l.bo * u, x = l.qx - Math.sin(l.r) * u * W0 + Math.cos(l.r) * l.bo * 700 * u * u, z = l.qz - Math.cos(l.r) * u * W0 - Math.sin(l.r) * l.bo * 700 * u * u, y = l.hh + 60 * u * u + hoehe(l.qx, l.qz) * .5;
            stell(l.h, l.i, x, y, z, r, 0, -l.bo * .8, l.g); const hi = l.h === sch ? [[0, 0, 26], [17, -1, 20], [-17, -1, 20]] : [[2.6, .2, 10], [-2.6, .2, 10]]; for (const p of hi) { const w0 = welt(...p); triebwerk(1, w0.x, w0.y, w0.z, (l.h === sch ? 7 : 3) * l.g, dt, 1, Math.sin(r), 0, Math.cos(r)); } const V0 = W0 * 2 / l.f.dauer; quell('triebwerk', x, y, z, -Math.sin(l.r) * V0, 0, -Math.cos(l.r) * V0, l.h === sch ? 1 : .8);
        }
        // the ship that passes over the player's head in the first minute
        const E = S.eroeffnung; if (E && zeit - E.t < 16 && zeit >= E.t) { const p = (zeit - E.t) / 16, x = mix(E.x - 260, E.x + 420, p) , z = mix(E.z + 760, E.z - 1500, p), y = mix(150, 62, ss(0, .42, p)) + 170 * ss(.45, 1, p) + 12, r = Math.atan2(-680, 2260); stell(sch, 4, x, y, z, r, 0, .1, 1.35); for (const p2 of [[0, 0, 26], [17, -1, 20], [-17, -1, 20]]) { const w0 = welt(...p2); triebwerk(1.6, w0.x, w0.y, w0.z, 8, dt, 1, 0, 0, 1); } quell('triebwerk', x, y, z, 42, 0, -141, 1.2); } else { sch.an[4] = 0; }
    };
    hoere('start', d => { S.druckwelle = { ...d, r: 0 }; });

    // ---------- harvesters on the glimmer field ----------
    // the machines themselves live in jagd.js; the lantern balloons of the desert people are drawn here
    const fli = new Haufen(s, 'flieger', S.stoffe.zeug, [], { r: 11, max: 14, bewegt: true, nah: 10, mittel: 30 }); let fn = 0;
    const flieger = (x, y, z, ry, rx, rz, gr, laut = 1) => { if (fn >= 14) { return; } stell(fli, fn, x, y, z, ry, rx, rz, gr); fn++; quell('fluegel', x, y, z, 0, 0, 0, laut); };

    // ---------- caravans, walkers, drones, patrols ----------
    const rau = new Haufen(s, 'raupe', fein, [], { r: 8, max: 14, bewegt: true, nah: 13, mittel: 38 }), rob = new Haufen(s, 'roboter', fein, [], { r: 11, max: 5, bewegt: true, nah: 11, mittel: 32 }), dro = new Haufen(s, 'drohne', fein, [], { r: 3, max: 24, bewegt: true, nah: 22, mittel: 60, fern: 500 });
    const WEGE = [[[640, 330], [420, 640], [820, 900], [1090, 640], [1250, 200], [1010, -60], [880, 160]], [[1180, -820], [900, -600], [980, -330], [1320, -420], [1480, -700]], [[-180, 640], [-420, 560], [-900, 420], [-1240, 520], [-1020, 640], [-560, 640]]].map(P => { const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p[0], 0, p[1])), true, 'centripetal'); return { c, l: c.getLength(), n: 4 }; }), p1 = new T.Vector3(), p2 = new T.Vector3();
    const wagen = (dt, zeit) => { let n = 0; WEGE.forEach((w, j) => { for (let i = 0; i < w.n; i++) { const u = (((zeit * 7.5 - i * 19 + j * 300) / w.l) % 1 + 1) % 1; w.c.getPointAt(u, p1); w.c.getPointAt((u + 4 / w.l) % 1, p2); const ry = Math.atan2(-(p2.x - p1.x), -(p2.z - p1.z)), h = hoehe(p1.x, p1.z), h2 = hoehe(p1.x - Math.sin(ry) * 5, p1.z - Math.cos(ry) * 5); stell(rau, n++, p1.x, h + .15, p1.z, ry, Math.atan2(h2 - h, 5), 0, 1.15); if (nah(p1.x, p1.z, 260) && R() < dt * 8 * t.menge) { t.sand(p1.x + Math.sin(ry) * 6, h + .3, p1.z + Math.cos(ry) * 6, R() - .5, 1, R() - .5, .8, 4, 1.8, .6, .26); } if (!i) { quell('raupe', p1.x, h + 2, p1.z, 0, 0, 0, 1); } if (nah(p1.x, p1.z, 120)) { S.gelaende.druck(p1.x + Math.sin(ry) * 5, p1.z + Math.cos(ry) * 5, p1.x + Math.sin(ry) * 6, p1.z + Math.cos(ry) * 6, 2.4, .35, .25); } } }); };
    const laeufer = (dt, zeit) => { for (let i = 0; i < 2; i++) { const [mx, mz] = [1170 + i * 120, -1010 + i * 90], a = zeit * .03 * (i % 2 ? 1 : -1) + i * 2, r = 46 + i * 7, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, sch2 = Math.abs(Math.sin(zeit * 2.6 + i)); stell(rob, i, x, hoehe(x, z) + .1 + sch2 * .35, z, -a + (i % 2 ? Math.PI : 0), .04 * Math.sin(zeit * 2.6 + i), .07 * Math.sin(zeit * 1.3 + i), 1.2); if (sch2 < .06 && nah(x, z, 200) && R() < .3 * t.menge) { t.sand(x + (R() - .5) * 14, hoehe(x, z) + .2, z + (R() - .5) * 14, 0, 1, 0, .6, 3, 1.1, .7, .3); } quell('roboter', x, hoehe(x, z) + 4, z, 0, 0, 0, .6); } };
    const schwarm = (dt, zeit) => { const O = [ort('hafen'), ort('fabrik'), ort('wrack')]; for (let i = 0; i < 12; i++) { const o = O[i % 3], a = zeit * (.16 + (i % 4) * .03) + i * 1.9, r = 40 + (i * 37) % 90, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a * 1.3) * r, y = o.y + 13 + (i % 5) * 7 + 3 * Math.sin(zeit + i); stell(dro, i, x, y, z, -a * 1.1, .15, 0, 1.3); if (i < 3) { quell('drohne', x, y, z, 0, 0, 0, .5); } }  // scouts circle over the mining fields and come down to look at the rider
        const f = S.ich.f; let n = 12; for (const q of FELDER) { if (len(q.x - f.x, q.z - f.z) > q.r + 520) { continue; } for (let k = 0; k < 3 && n < 24; k++, n++) { const a = zeit * .34 + k * TAU / 3 + q.nr, r = q.r * .55 + 12 * Math.sin(zeit * .2 + k), x0 = q.x + Math.cos(a) * r, z0 = q.z + Math.sin(a) * r, d = len(x0 - f.x, z0 - f.z), u = .45 * ss(190, 60, d), x = mix(x0, f.x + Math.cos(a * 3) * 26, u), z2 = mix(z0, f.z + Math.sin(a * 3) * 26, u), y = hoehe(x, z2) + mix(30 + k * 5, 15 + f.m.R * 2, u) + 2 * Math.sin(zeit * 1.7 + k); stell(dro, n, x, y, z2, Math.atan2(x - f.x, z2 - f.z), .22, .12 * Math.sin(zeit + k), 2.1); quell('drohne', x, y, z2, 0, 0, 0, .8); } } for (; n < 24; n++) { dro.an[n] = 0; } };
    // lantern balloons: small families of them drift with the wind, higher by day, low and bright at night
    const zug = [new Fahrplan(51, 131, 124, 9), new Fahrplan(77, 157, 150, 50), new Fahrplan(93, 143, 136, 90)];
    const patrouille = (dt, zeit) => { zug.forEach((f, j) => { const a = f.jetzt(zeit); if (!a) { return; } if (a.neu) { a.neu = false; f.r = .56 + (a.w() - .5) * .9; f.x = (a.w() - .5) * 1900; f.z = (a.w() - .5) * 1900; f.h = a.w.von(34, 74); } const u = a.p * 2 - 1; for (let i = 0; i < 4; i++) { const l = u * 640 - i * 27, q0 = 22 * Math.sin(i * 2.4 + j), x = f.x + Math.sin(f.r) * l + Math.cos(f.r) * q0, z = f.z + Math.cos(f.r) * l - Math.sin(f.r) * q0, hub = ss(1, .82, Math.abs(u)); flieger(x, hoehe(x, z) + 7 + (f.h + (i % 3) * 11 - 14 * U.uNacht.value + 3 * Math.sin(zeit * .4 + i * 2)) * hub, z, zeit * .06 + i, .05 * Math.sin(zeit * .7 + i), .05 * Math.cos(zeit * .6 + i * 1.7), (.85 + .18 * ((i + j) % 3)) * (.05 + .95 * hub), .5); } }); };

    // ---------- factory: arms and load on the belts ----------
    const fabrik = (dt, zeit) => {
        bewegt.arme.forEach((a, i) => { const z = zeit * .55 + a.t, ry = a.ry + 1.15 * Math.sin(z) + .3 * Math.sin(z * 2.3), n = .5 + .5 * Math.sin(z * 1.7); stell(bewegt.armA, i, a.x, a.y, a.z, ry); m.multiply(M2.makeTranslation(0, 17, -3)).multiply(M3.makeRotationX(-.15 - .75 * n)); bewegt.armB.an[i] = 1; bewegt.armB.matrix(i, m); if (n < .06 && nah(a.x, a.z, 300) && R() < .4 * t.menge) { const w0 = welt(0, -7, -13.6); S.bild.funken(w0.x, w0.y, w0.z, 2); } if (!i) { quell('arm', a.x, a.y + 12, a.z, 0, 0, 0, .8); } });
        const L = bewegt.last; let n = 0; for (const [a, b, y0, y1] of bewegt.baender) { const l = len(b[0] - a[0], b[1] - a[1]), st = 11; for (let i = 0; i < l / st; i++) { const u = ((i * st + zeit * 4.8) % l) / l; if (n < 30) { stell(L, n++, mix(a[0], b[0], u), bewegt.lastY + mix(y0, y1, u) + 1.5, mix(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1]) + i, 0, 0, .95); } } } quell('band', bewegt.baender[0][0][0], bewegt.lastY + 20, bewegt.baender[0][0][1], 0, 0, 0, .8);
        for (const [x, y, z] of S.schlote) { if (nah(x, z, 1100) && R() < dt * 2.6 * t.menge) { t.neu(RAUCH, x, y, z, R() - .5, 6 + R() * 2, R() - .5, 4, 24 + R() * 14, 8, .20, .15, .13, .34); } } for (const o of S.ofen) { if (nah(o.x, o.z, 500) && R() < dt * 9 * t.menge) { t.neu(GLUT, o.x + (R() - .5) * 4, o.y + 27, o.z + (R() - .5) * 4, 0, 7, 0, 3, .6, 1.2, 1.5, .5, .08, .5); } quell('ofen', o.x, o.y + 6, o.z, 0, 0, 0, .9); }
    };
    const M2 = new T.Matrix4(), M3 = new T.Matrix4();
    S.teile.push({
        schritt(dt, zeit) {
            const f = S.ich.f; S.jagdSchritt(zeit);
            const d = S.druckwelle; if (d) { d.r += 95 * dt; const e2 = len(f.x - d.x, f.z - d.z); if (!d.traf && e2 < d.r) { d.traf = true; const st = clamp(1 - e2 / 260); if (st > 0) { S.kam.stoss = Math.max(S.kam.stoss, st * .8); if (f.modus === 'luft') { f.vy += 7 * st; } f.v += 5 * st; } } if (d.r > 320) { S.druckwelle = null; } }
        },
        bild(dt, zeit) { klang.length = 0; fn = 0; flug(dt, zeit); S.jagdBild(dt, zeit, quell); patrouille(dt, zeit); for (let i = fn; i < 14; i++) { fli.an[i] = 0; } wagen(dt, zeit); laeufer(dt, zeit); schwarm(dt, zeit); fabrik(dt, zeit); }
    });
    void noise; void STAUB; void St; void uhr;
}
