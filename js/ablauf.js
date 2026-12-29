// ablauf.js - title picture, jumping onto the worm, the arranged first minute and the few hints.
import { S } from './spiel.js';
import { V } from './licht.js';
import { hoehe } from './gelaende.js';
import { START } from './orte-daten.js';
import { clamp, ss, mix, len, noise } from './mathe.js';
import { hoere, melde } from './ereignis.js';
import { neuePose, WEG } from './aufsprung.js';
import { D } from './stand.js';
import { uhr } from './uhr.js';
import * as A from './anzeige.js';
import { E } from './eingabe.js';
import { gegnerNah } from './wettritt.js';
const a = V(), b = V(), kc = V();
// ---------- title: the worm passes by, the camera sits in the dunes and changes its seat now and then ----------
const SITZE = [[26, 1.6, -34, 0, 5], [-20, 4.5, -26, 0, 3], [15, 1.4, -48, 0, 7], [-34, 12, -10, 10, 2]]; let sitz = -1, sz = 0, p0 = V();
export function titel() {
    S.ich.f.setzeGroesse(3); S.ich.f.stelle(-60, 1180, -.6); S.ich.f.v = 34; S.ich.r.zeige(false); sitz = -1; S.titelZiel = { ziel: [330, 700], wild: true, nah: 60 }; let r = 0; const W = [[330, 760], [60, 330], [-260, 640], [-60, 1100]];
    S.titelEin = () => { const t = S.titelZiel; if (t.da) { t.da = false; r = (r + 1) % W.length; t.ziel = W[r]; } return t; };
    S.kameraFrei = (k, dt) => { const f = S.ich.f; sz -= dt; const d = len(p0.x - f.x, p0.z - f.z); if (sitz < 0 || sz < 0 && d > 60 || d > 190) { sitz = (sitz + 1) % SITZE.length; sz = 9; const q = SITZE[sitz], c = Math.cos(f.yaw), s = Math.sin(f.yaw), v = -q[2] + f.v * 1.4; p0.set(f.x + c * q[0] - s * v, 0, f.z - s * q[0] - c * v); p0.y = hoehe(p0.x, p0.z) + q[1]; for (let i = 0; i < 6; i++) { const u = i / 6, h = hoehe(p0.x + (f.x - p0.x) * u, p0.z + (f.z - p0.z) * u); p0.y = Math.max(p0.y, h + 1.5); } b.set(f.x, f.y + 4, f.z); } const q = f.k.kopf, u = Math.min(1, dt * 3.2); b.x += (q[0] - b.x) * u; b.y += (q[1] + f.m.R - b.y) * u; b.z += (q[2] - b.z) * u; k.position.copy(p0); k.position.y += .3 * noise(S.zeit * .4, 2); k.up.set(0, 1, 0); k.fov = 46; k.lookAt(b.x, b.y + 5, b.z); k.updateProjectionMatrix(); k.updateMatrixWorld(); };
}
// ---------- the hook flies, the rider follows ----------
export function einstieg(fertig) {
    const f = S.ich.f, r = S.ich.r; f.setzeGroesse(D.groesse); const R = f.m.R, v0 = 15, T1 = 3.3 + Math.max(0, f.sitz - 14) / v0, L = v0 * (T1 + .32) - f.sitz - WEG - 2.3, NACH = 2.75; const ab = D.zeit > 30 ? T1 - 1.35 : 0; f.stelle(START.x, START.z + L - v0 * ab, START.w); f.v = v0; f.tief = 0; f.schub = 1;
    for (const s of S.spieler) { s.r.erst = true; } r.kalt = true; r.zeige(true); S.kam.erst = true; const g = V(START.x - R * 1.42 - 3.5, 0, START.z); g.y = hoehe(g.x, g.z); const e = S.einst = r.einstieg = { t: ab, g, T1, wurf: 0, beben: 0, P: neuePose() }; let ende = false, tritt = 0, satz = false, griff = false, neu = true, st = 0; const ka = V(), kb = V(), TE = S.teilchen, zz = q => (Math.random() - .5) * q;
    const staub = (p, n, k, vz = 0) => { for (let i = 0; i < n * TE.menge; i++) { TE.sand(p.x + zz(.5), p.y + .08, p.z + zz(.5), zz(2.4) * k, (.6 + Math.random() * 1.6) * k, vz + zz(2.4) * k, .16, .75 + .5 * k, .7 + Math.random() * .6, .4 + Math.random() * .5, .30); } };
    S.kameraFrei = (k, dt) => {
        e.t += dt; const t = e.t, p = r.pos, nah = ss(40, 6, Math.abs(f.z - f.sitz * -1 - g.z)); if (t < T1 + 1.1) { f.v = v0; f.lenk = 0; } e.beben = ss(0, T1 - 1.6, t); st *= Math.exp(-5 * dt);
        // strides, leap and landing: sand and sound
        const sch = Math.floor(e.P.ph / Math.PI + .3); if (t < T1 - .1 && sch > tritt) { tritt = sch; staub(p, 5, 1, 2.2); melde('tritt'); } if (t >= T1 && !satz) { satz = true; staub(p, 13, 1.7, 3); melde('satz'); } if (t >= T1 + .60 && !griff) { griff = true; st = 1; staub(p, 16, 1.5, -6); f.federV -= 1.2; melde('griff'); }
        // camera: low in front of him, runs along, swings behind him in the leap and becomes the riding camera
        const s = ss(T1 - .35, T1 + 1.0, t), z1 = ss(T1 - 2.1, T1 - .9, t), w = ss(T1 + 1.15, T1 + 2.5, t); ka.set(p.x + mix(mix(-1.5, -3.3, z1), -4.6 - R * .5, s), 0, p.z + mix(mix(-4.4, -4.9, z1), 5.2 + R * 1.3, s)); ka.y = Math.max(hoehe(ka.x, ka.z) + mix(.75, 1.0, z1), p.y + mix(-.4, 1.7 + R * .5, s)); kb.set(p.x + mix(mix(1.6, .7, z1), .6, s), p.y + mix(1.55, 1.35, s), p.z + mix(mix(3.2, .4, z1), -3.5, s));
        if (neu) { a.copy(ka); b.copy(kb); neu = false; } const u = 1 - Math.exp(-(t < T1 ? 9 : 7) * dt); a.lerp(ka, u); a.z += (ka.z - a.z) * (t > T1 ? .10 : .25); b.lerp(kb, 1 - Math.exp(-11 * dt)); k.position.copy(a); const zi = kc.copy(b); let fo = mix(46, 58, s); if (w > 0) { S.kam.setze(f, r, dt, true); k.position.lerp(S.kam.p, w); zi.lerp(S.kam.z, w); fo = mix(fo, S.kam.fov, w); }
        const be = (.012 + .05 * e.beben * nah * (1 - s) + .16 * st) * (S.kam.beben ? 1 : .25); k.position.x += (noise(t * 13, 1) - .5) * be * 2; k.position.y = Math.max(hoehe(k.position.x, k.position.z) + .5, k.position.y + (noise(t * 15, 6) - .5) * be * 2.4); k.up.set(0, 1, 0); k.fov = fo; k.lookAt(zi); k.updateProjectionMatrix(); k.updateMatrixWorld(); if (t > T1 + NACH && !ende) { ende = true; schluss(); }
    };
    const schluss = () => { r.einstieg = null; S.kameraFrei = null; S.einst = null; S.kam.k.updateProjectionMatrix(); fertig(); }; return () => { if (!ende) { ende = true; schluss(); } };
}
// ---------- first minute: run-up, jump, young worms alongside, ship overhead ----------
let M = null; export function beginn() { M = { t: 0, neu: !!D.neu, spr: 0, ta: 0, stufe: 0, lenkt: 0, schub: 0, roll: 0, tauch: 0, los: 0 }; S.erst = M; }
hoere('absprung', d => { if (M && d.wer === S.ich.f) { M.spr++; if (d.rampe && M.t < 40 && !M.jung) { M.jung = true; S.begleite(0); } } }); hoere('landung', d => { if (M && d.wer === S.ich.f && d.rampe && M.t < 60 && !S.eroeffnung) { S.eroeffnung = { t: uhr.zeit + .6, x: d.x, z: d.z }; } }); hoere('landung', d => { if (d.kopf && d.wer === S.ich.f) { D.hin.kopf = 1; } }); hoere('drehung', () => { if (M) { M.roll++; } }); hoere('auftauchen', d => { if (M && d.kraft > .4) { M.los++; } });
// helps on the very first metres: keeps the run-up straight and fast as long as nobody steers against it
export function hilf(e, dt) {
    if (!M) { return e; } M.t += dt; const f = S.ich.f; if (Math.abs(e.lenk) > .2) { M.lenkt += dt; } if (e.schub) { M.schub += dt; } if (e.tauch) { M.tauch += dt; } if (M.t < 13 && !M.jung && f.z > 960) { if (M.lenkt < .25 && Math.abs(e.lenk) < .1) { e.lenk = clamp(f.yaw * 2.2 + f.x * .035, -1, 1); } if (M.t > .4 && f.modus === 'boden' && e.gas >= 0 && !e.tauch) { e.schub = true; f.schub = Math.max(f.schub, .5); } }
    if (M.t > 14 && !S.eroeffnung) { S.eroeffnung = { t: uhr.zeit, x: f.x, z: f.z }; } return e;
}
export function hinweise() {
    if (!M || !S.laeuft) { return; } const f = S.ich.f, luft = f.modus === 'luft'; let h = null; // hunting is new for everybody: shown until it has worked once
    if (S.einheiten && M.t > 12 && f.modus === 'boden' && (!D.kunst.vonunten || !Object.keys(D.schrott).length)) { let b = null, m = 130; for (const u of S.einheiten) { if (u.tot !== null || u.hub > 5) { continue; } const e = len(u.x - f.x, u.z - f.z); if (e < m) { m = e; b = u; } } if (b) { h = !Object.keys(D.schrott).length ? ['jagd', 'Rammen!'] : b.A.pt > 8 ? (f.tief > f.m.R ? ['los', 'Darunter loslassen!'] : ['tauch', 'Von unten!']) : null; } }
    // gliding, header and racing are shown until each has worked once
    if (!h && luft && f.luft > .55 && M.t > 22 && (!M.neu || M.roll)) { if (f.gleit > .7) { D.hin.gleit = 1; } if (!D.hin.gleit && f.schub > .15) { h = ['schub', 'Gleiten!']; } else if (D.hin.gleit && !D.hin.kopf && f.vy < 6) { h = ['tauch', 'Kopfsprung!']; } } if (!h && !luft && M.t > 20 && (D.begeg.wettritt || 0) < 3) { if (S.zeit > (M.nr || 0)) { M.nr = S.zeit + .4; M.geg = gegnerNah(S, f.x, f.z); } if (M.geg && !S.rennen) { h = ['ruf', 'Wettritt!']; } }
    if (!h && S.sageHin && M.t > 14 && !S.rennen) { h = [S.sageHin.zeichen, S.sageHin.hin]; }
    // the circle around machines: shown now and then until it has worked once
    if (!h && !D.begeg.strudel && M.t > 50 && f.modus === 'boden' && S.einheiten && S.zeit > (M.stZ || 0)) { let n = 0; for (const u of S.einheiten) { if (u.tot === null && u.art !== 'koloss' && len(u.x - f.x, u.z - f.z) < 70) { n++; } } if (n > 1) { M.stA = M.stA || S.zeit; h = ['lenk', 'Im Kreis um sie herum!']; if (S.zeit - M.stA > 7) { M.stA = 0; M.stZ = S.zeit + 45; } } }
    if (!M.neu || h) { A.hinweis(...(h || [null])); return; } if (M.t < 9 && M.lenkt < .6) { h = ['lenk', 'Lenken']; } else if (luft && M.roll < 1 && f.luft > .35 && M.t > 6) { h = ['wisch', E.art === 'finger' ? 'Rechts wischen!' : 'Rollen!']; } else if (!luft && M.t > 15 && M.los < 1) { h = f.tief > f.m.R * .9 ? ['los', 'Loslassen!'] : ['tauch', 'Halten!']; } else if (!luft && M.los >= 1 && M.schub < .3 && f.schub > .5 && M.t > 24) { h = ['schub', 'Schub!']; } else if (S.klopfer && !D.begeg.klopfer) { for (const [x, z] of S.klopfer) { if (len(x - f.x, z - f.z) < 55) { h = ['ruf', 'Rufen!']; } } } if (M.t > 45 && M.los && M.roll) { D.neu = false; } A.hinweis(...(h || [null]));
}
