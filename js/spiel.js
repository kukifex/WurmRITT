// spiel.js - builds the world and runs it: world clock, players, camera, light, drawing. No menus and no DOM in here.
import * as T from '../lib/three.module.js';
import { U, V, nebel, grundTexturen } from './licht.js';
import { ladeGelaende, Gelaende, hoehe, bodenArt, imLicht } from './gelaende.js';
import { Himmel } from './himmel.js';
import { WurmGruppe } from './wurm.js';
import { ladeModelle } from './modelle.js';
import { Reiter, FARBEN } from './reiter.js';
import { Kamera } from './kamera.js';
import { Fahrt, DT } from './fahrt.js';
import { Teilchen, Koerner } from './teilchen.js';
import { Fahrbild } from './fahrbild.js';
import { Kronen, Linse } from './krone.js';
import { uhr, boe } from './uhr.js';
import { clamp, ss, winkel, len } from './mathe.js';
import { START } from './orte-daten.js';
import { abstand, rampeBei } from './welt-koerper.js';

let GL = .08; export const S = { bereit: false, spieler: [], teile: [], zeit: 0, bilder: 0, auto: false };
export const GRUPPEN = ['figur', 'fels', 'maschine', 'bauten', 'schlucht', 'hoehle', 'wrack', 'jagd'];

export const KONTEXT = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' };
export async function baue(leinwand, { guete = 2, stand = () => { }, context } = {}) {
    const R = S.R = new T.WebGLRenderer({ canvas: leinwand, context, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!S.pruefen, stencil: false }); R.debug.checkShaderErrors = !!S.pruefen; if (S.pruefen) { R.debug.onShaderError = (gl, p, v, f) => { S.fehler = 'SHADER ' + gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f) + gl.getProgramInfoLog(p); console.error(S.fehler); }; }
    R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; S.schattenNeu = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.info.autoReset = false; stand(.05); grundTexturen(R);
    await Promise.all([ladeGelaende(), ladeModelle(GRUPPEN, () => stand((GL += .06)))]); await new Promise(o => setTimeout(o, 0));
    const s = S.szene = new T.Scene(); s.fog = nebel; S.gelaende = new Gelaende(R, s, { n: guete > 3 ? 96 : 72 }); stand(.6); S.himmel = new Himmel(s, { schatten: guete > 2 ? 2048 : 1024 }); S.kam = new Kamera(leinwand.clientWidth / Math.max(1, leinwand.clientHeight)); S.teilchen = new Teilchen(R, s, guete > 2 ? 1400 : 760); S.koerner = new Koerner(s, guete > 2 ? 460 : 240); S.bild = new Fahrbild(S.gelaende, S.teilchen); S.kronen = S.bild.kronen = new Kronen(s, S.teilchen.u); S.linse = new Linse(s, S.teilchen.u);
    S.held = new WurmGruppe(R, s, { fein: guete > 3 ? 'fein' : 'gut', max: 1 }); S.ich = neuerSpieler(0, S.held); stand(.7);
    const w = await import('./welt.js'); await w.baueWelt(S, stand); S.ich.f.stelle(START.x, START.z, START.w); stand(1); S.bereit = true; return S;
}
export function neuerSpieler(farbe, gruppe) { const k = gruppe.neu({ farbe: FARBEN[farbe].glut }), f = new Fahrt(k, { nr: farbe, still: S.spieler.length > 0 }), r = new Reiter(S.szene, { farbe, fein: !S.spieler.length }), p = { f, k, r, farbe, eigen: !S.spieler.length }; S.spieler.push(p); return p; }

const EIN = { lenk: 0, gas: 0, tauch: false, schub: false, roll: 0, figur: 0, ruf: false };
// steers by itself: towards a point, around rocks; used by the title, the tests and nobody else
export function autoEingabe(f, a) {
    const e = EIN; e.gas = 0; e.roll = e.figur = 0; e.ruf = false; const z = a.ziel, dx = z[0] - f.x, dz = z[1] - f.z, d = len(dx, dz); let w = winkel(Math.atan2(-dx, -dz) - f.yaw); if (d < (a.nah || 40)) { a.da = true; }
    const R = f.m.R, v = 14 + f.v * 1.1, pr = (o) => { const y = f.yaw + o, x = f.x - Math.sin(y) * v, q = f.z - Math.cos(y) * v; const rp = rampeBei(x, q); return rp ? 99 : abstand(x, Math.max(f.y, hoehe(x, q)) + R * .5, q); }; if (!a.stur) { const m = pr(0); if (m < R * 2 + 3) { const l = pr(.6), r = pr(-.6); w = l > r ? 1.1 : -1.1; if (Math.max(l, r) < R && f.modus === 'boden') { w = l > r ? 2 : -2; } } }
    e.lenk = clamp(-w * 1.8, -1, 1); const t = f.strecke / Math.max(20, f.m.v); e.schub = !!a.wild && Math.abs(w) < .3 && t % 7 > 4.5; e.tauch = !!a.wild && t % 9 > 7.6; if (a.wild && f.modus === 'luft' && f.luft > .5 && !f.rollZiel && f.vy > 0 && f.hoch > 6) { e.roll = t % 2 > 1 ? 1 : -1; } return e;
}

// one fixed step of everything that has rules
export function schritt(ein, dt = DT) {
    uhr.schritt(dt); S.zeit = uhr.zeit; const f = S.ich.f; if (ein) { const a = bodenArt(f.x, f.z); f.salz += (a.salz - f.salz) * .05; f.schritt(ein, dt); } for (const t of S.teile) { if (t.schritt) { t.schritt(dt, uhr.zeit); } }
}
// everything that only needs to look right
export function bild(dt) {
    const f = S.ich.f, z = uhr.zeit, k = S.kam.k; U.uZeit.value = z; U.uTempo.value = clamp(f.v / 100); S.ich.r.setze(f, dt); if (S.laeuft && !S.kameraFrei) { const p = S.ich.r.pos, u = p.y + .9 < hoehe(p.x, p.z); if (u !== S.imSand) { if (S.imSand !== undefined) { if (S.kam.art !== 2) { S.linse.wirf(u ? (f.plump ? 1 : .62) : .72); } S.kam.stoss = Math.max(S.kam.stoss, u ? .5 : .3); } S.imSand = u; } } if (S.kameraFrei) { S.kameraFrei(k, dt); } else { S.kam.setze(f, S.ich.r, dt); }
    S.himmel.setze(z, S.schattenMitte || SM.copy(S.ich.r.pos).addScaledVector(V1.set(-Math.sin(f.yaw), 0, -Math.cos(f.yaw)), 10 + f.m.R * 4), 34 + f.m.R * 9); S.bild.salz = f.salz; S.bild.lenk = f.lenk; S.bild.kurvS = f.kurvS; S.bild.laufe(dt); { const q = S.bild.s.get(f); f.riesel = q && q.nass > 0 ? Math.min(1, q.nass * .6) : 0; } f.boe = U.uBoe.value = boe(z) * (1 - U.uSturm.value); f.wx = U.uWind.value.x; f.wz = U.uWind.value.y; S.bild.zug(f, f.k, f.m.R, f.v, f.tief, f.modus === 'luft', dt, 1, 0, -Math.sin(f.yaw), -Math.cos(f.yaw));
    for (const t of S.teile) { if (t.bild) { t.bild(dt, z, k); } } S.held.hochladen(); S.gelaende.setze(k.position); S.teilchen.setze(z, S.himmel); S.kronen.setze(z); S.linse.setze(dt, k, S.kameraFrei ? 0 : S.kam.tiefe); S.koerner.setze(dt, -Math.sin(f.yaw) * f.v, f.vy, -Math.cos(f.yaw) * f.v, ss(12, 85, f.v), S.himmel);
}
const SM = V(), V1 = V();
export function zeichne(dt) { S.R.info.reset(); if (S.schattenNeu || S.pruefen || S.bilder % (S.schattenTakt || 1) === 0) { S.R.shadowMap.needsUpdate = true; S.schattenNeu = false; } S.gelaende.zeichneSpuren(dt); S.R.render(S.szene, S.kam.k); S.bilder++; }
export function groesse(b, h, pr) { S.R.setPixelRatio(pr); S.R.setSize(b, h, false); S.kam.k.aspect = b / h; S.kam.k.updateProjectionMatrix(); }
export { imLicht, DT };
