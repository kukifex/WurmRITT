// ablauf.js - title picture, jumping onto the worm, the arranged first minute and the few hints.
import { S } from './spiel.js';
import { V } from './licht.js';
import { hoehe } from './gelaende.js';
import { START } from './orte-daten.js';
import { clamp, ss, mix, len, noise } from './mathe.js';
import { hoere } from './ereignis.js';
import { D } from './stand.js';
import { uhr } from './uhr.js';
import * as A from './anzeige.js';
import { E } from './eingabe.js';
import { gegnerNah } from './wettritt.js';
const a = V(), b = V();
// ---------- title: the worm passes by, the camera sits in the dunes and changes its seat now and then ----------
const SITZE = [[26, 1.6, -34, 0, 5], [-20, 4.5, -26, 0, 3], [15, 1.4, -48, 0, 7], [-34, 12, -10, 10, 2]]; let sitz = -1, sz = 0, p0 = V();
export function titel() {
    S.ich.f.setzeGroesse(3); S.ich.f.stelle(-60, 1180, -.6); S.ich.f.v = 34; S.ich.r.zeige(false); sitz = -1; S.titelZiel = { ziel: [330, 700], wild: true, nah: 60 }; let r = 0; const W = [[330, 760], [60, 330], [-260, 640], [-60, 1100]];
    S.titelEin = () => { const t = S.titelZiel; if (t.da) { t.da = false; r = (r + 1) % W.length; t.ziel = W[r]; } return t; };
    S.kameraFrei = (k, dt) => { const f = S.ich.f; sz -= dt; const d = len(p0.x - f.x, p0.z - f.z); if (sitz < 0 || sz < 0 && d > 60 || d > 190) { sitz = (sitz + 1) % SITZE.length; sz = 9; const q = SITZE[sitz], c = Math.cos(f.yaw), s = Math.sin(f.yaw), v = -q[2] + f.v * 1.4; p0.set(f.x + c * q[0] - s * v, 0, f.z - s * q[0] - c * v); p0.y = hoehe(p0.x, p0.z) + q[1]; for (let i = 0; i < 6; i++) { const u = i / 6, h = hoehe(p0.x + (f.x - p0.x) * u, p0.z + (f.z - p0.z) * u); p0.y = Math.max(p0.y, h + 1.5); } b.set(f.x, f.y + 4, f.z); } const q = f.k.kopf, u = Math.min(1, dt * 3.2); b.x += (q[0] - b.x) * u; b.y += (q[1] + f.m.R - b.y) * u; b.z += (q[2] - b.z) * u; k.position.copy(p0); k.position.y += .3 * noise(S.zeit * .4, 2); k.up.set(0, 1, 0); k.fov = 46; k.lookAt(b.x, b.y + 5, b.z); k.updateProjectionMatrix(); k.updateMatrixWorld(); };
}
// ---------- the hook flies, the rider follows ----------
export function einstieg(fertig) {
    const f = S.ich.f, r = S.ich.r; S.ich.f.setzeGroesse(D.groesse); const R = f.m.R, v0 = 21, T1 = 2.1; const L = f.sitz + v0 * T1 + 6; f.stelle(START.x, START.z + L, START.w); f.v = v0; f.tief = 0; f.schub = 1; for (const s of S.spieler) { s.r.erst = true; } r.kalt = true; r.zeige(true); S.kam.erst = true; const g = V(START.x - R - 4.2, 0, START.z); g.y = hoehe(g.x, g.z); const e = S.einst = { t: 0, g, T1, weg: false }; r.einstieg = { u: 0, wurf: 0, g }; let ende = false;
    S.kameraFrei = (k, dt) => { e.t += dt; const t = e.t, u = ss(T1 - .55, T1 + .35, t); r.einstieg.wurf = ss(T1 - 1.15, T1 - .62, t); r.einstieg.u = u; const x = g.x - 3.4 - .8 * u, z = g.z - 5.6 - 1.5 * ss(0, T1, t); a.set(x, Math.max(hoehe(x, z) + 1.1, g.y + 1.1 - .5 * ss(0, T1, t)), z); const w = ss(T1 + .25, T1 + 1.35, t); if (w > 0) { S.kam.setze(f, r, dt, true); a.lerp(S.kam.p, w); a.x -= Math.sin(w * Math.PI) * (3 + R); } k.position.copy(a); b.set(mix(g.x + 1.6, r.pos.x, u), mix(g.y + 1.9, r.pos.y + 1.7, u), mix(g.z + 7, r.pos.z, u)); if (w > 0) { b.lerp(S.kam.z, w); } k.up.set(0, 1, 0); k.fov = mix(52, S.kam.fov, w); k.lookAt(b); k.updateProjectionMatrix(); k.updateMatrixWorld(); if (t > T1 + 1.4 && !ende) { ende = true; schluss(); } };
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
    if (!M.neu || h) { A.hinweis(...(h || [null])); return; } if (M.t < 9 && M.lenkt < .6) { h = ['lenk', 'Lenken']; } else if (luft && M.roll < 1 && f.luft > .35 && M.t > 6) { h = ['wisch', E.art === 'finger' ? 'Rechts wischen!' : 'Rollen!']; } else if (!luft && M.t > 15 && M.los < 1) { h = f.tief > f.m.R * .9 ? ['los', 'Loslassen!'] : ['tauch', 'Halten!']; } else if (!luft && M.los >= 1 && M.schub < .3 && f.schub > .5 && M.t > 24) { h = ['schub', 'Schub!']; } else if (S.klopfer && !D.begeg.klopfer) { for (const [x, z] of S.klopfer) { if (len(x - f.x, z - f.z) < 55) { h = ['ruf', 'Rufen!']; } } } if (M.t > 45 && M.los && M.roll) { D.neu = false; } A.hinweis(...(h || [null]));
}
