// wettritt.js - races against riders of the desert people: call out near them, the first one at the light of the next place wins.
import { Fahrt, mass } from './fahrt.js';
import { Reiter, FARBEN } from './reiter.js';
import { ORTE, ort } from './orte-daten.js';
import { autoEingabe } from './spiel.js';
import { abstand } from './welt-koerper.js';
import { hoehe } from './gelaende.js';
import { len, clamp, winkel, ss } from './mathe.js';
import { hoere, melde } from './ereignis.js';
import { D } from './stand.js';
import { wahl } from './haufen.js';

const LEER = { lenk: 0, gas: 0, tauch: false, schub: false, roll: 0, figur: 0, ruf: false };
// is there somebody close by who would race? never at a thumper: there the call belongs to the Old One
export function gegnerNah(S, x, z) { if (S.rennen) { return false; } for (const [a, b] of S.klopfer || []) { if (len(a - x, b - z) < 62) { return false; } } const r = ort('start'); if (len(r.x - x, r.z - z) < r.r) { return true; } for (const l of S.leute || []) { if (len(l.x - x, l.z - z) < 55) { return true; } } return false; }
export function baue(S) {
    const k = S.wurmGross.neu({ R: 3, L: 80, farbe: [.25, 1.1, 1.7] }); k.sichtbar = false; const g = new Fahrt(k, { nr: 2, still: true }), r = new Reiter(S.szene, { farbe: 2, fein: false }); r.zeige(false); const p = { f: g, k, r, farbe: 2, css: FARBEN[2].css }; let W = null;
    // a place 480 to 1200 m away, roughly ahead, with as little rock as possible in between; the finish is in front of it
    const zielFuer = f => { let b = null, m = 1e9; for (const o of ORTE) { const dx = o.x - f.x, dz = o.z - f.z, d = len(dx, dz), l = d - o.r * .8 - 20; if (l < 420 || l > 1150 || o.id === 'hoehlen' || o.id === 'schlucht') { continue; } let q = Math.abs(winkel(Math.atan2(-dx, -dz) - f.yaw)) * 260 + Math.abs(l - 720) * .35; for (let i = 1; i < 16; i++) { const u = i / 16 * l / d, x = f.x + dx * u, z = f.z + dz * u; if (abstand(x, hoehe(x, z) + 4, z) < 14) { q += 160; } } if (q < m) { m = q; b = { x: f.x + dx / d * l, z: f.z + dz / d * l, art: 'rennen', name: o.name, id: o.id, l }; } } return b; };
    const los = () => {
        const f = S.ich.f, z = zielFuer(f); if (!z) { return; } g.sterne = f.sterne; g.setzeGroesse(f.groesse); const wz = Math.atan2(-(z.x - f.x), -(z.z - f.z)), c = Math.cos(wz), s = Math.sin(wz), q = 14 + f.m.R * 4.5; let se = 1; if (abstand(f.x + c * q, f.y + 2, f.z - s * q) < g.m.R + 6) { se = -1; } g.stelle(f.x + c * q * se - s * 14, f.z - s * q * se - c * 14, wz); g.v = Math.max(f.v * .8, 10); g.schub = 1; g.fluss = 0; r.erst = true; r.kalt = true;
        W = S.rennen = { ziel: z, t: 0, l: Math.max(1, len(z.x - f.x, z.z - f.z)), ich: 0, er: 0, a: { ziel: [z.x, z.z], wild: true, nah: 5 }, se, qx: c * q * se, qz: -s * q * se, ende: 0, name: z.name }; S.ziel = z; S.spieler.push(p); k.sichtbar = true; r.zeige(true); melde('wettritt', { phase: 'start', name: z.name, id: z.id });
    };
    hoere('ruf', d => { if (S.laeuft && d.wer === S.ich.f && !W && gegnerNah(S, d.x, d.z)) { los(); } });
    const weg = () => { k.sichtbar = false; r.zeige(false); S.rennNah = false; const i = S.spieler.indexOf(p); if (i > 0) { S.spieler.splice(i, 1); } W = S.rennen = null; };
    S.teile.unshift({ schritt(dt) {
        if (!W) { return; } const f = S.ich.f, z = W.ziel; W.t += dt; let e = LEER; const dI = len(z.x - f.x, z.z - f.z), dE = len(z.x - g.x, z.z - g.z); W.ich = clamp(1 - dI / W.l); W.er = clamp(1 - dE / W.l);
        if (!W.ende) {
            // stays within reach: a little slower in front, a little faster behind; good riding beats it
            const b = mass(f.groesse), h = clamp(1 - (dI - dE) / 260, .70, 1.12), an = ss(1.6, 3.2, W.t); g.m.v = b.v * 1.13 * h * (.45 + .55 * an); g.m.vm = b.vm * .95 * h * (1 + .02 * Math.min(10, f.sterne)); { const u = ss(40, 240, dE); W.a.ziel[0] = z.x + W.qx * u; W.a.ziel[1] = z.z + W.qz * u; } e = autoEingabe(g, W.a); e.ruf = false; if (W.t < 2.2) { e.schub = e.tauch = false; }
            // side by side, never through each other
            const q = len(g.x - f.x, g.z - f.z), m = f.m.R * 4.5 + 6; if (q < m && q > .1) { const s = (m - q) * 1.6 * dt / q; g.x += (g.x - f.x) * s; g.z += (g.z - f.z) * s; }
            if (dI < 48 || dE < 48) { const sieg = dI <= dE; W.ende = W.t; D.siege = (D.siege || 0) + (sieg ? 1 : 0); S.gibGlimmer(sieg ? (D.siege === 1 ? 40 : 18) : 5, f.x, f.y, f.z); if (sieg) { f.plus(.4); f.schub = 1; for (let i = 0; i < 5; i++) { S.bild.glanz(f.x + (i - 2) * 9, hoehe(f.x, f.z) + 14 + 5 * (i % 2), f.z, ...[[1.9, 1.2, .3], [.3, 1.5, 1.9], [1.8, .3, 1.3]][i % 3], 22, 1.7); } } melde('wettritt', { phase: 'ziel', sieg, name: W.name, id: z.id, zeit2: W.t }); S.ziel = null; }
            else if (W.t > 170 || len(g.x - f.x, g.z - f.z) > 900) { melde('wettritt', { phase: 'ab', name: W.name }); S.ziel = null; weg(); return; }
        } else { const t = W.t - W.ende; e = { ...LEER, lenk: .25, tauch: t > 3.2 }; if (t > 3.2 && g.tief > g.m.R * 1.9 && t > 4.6 || t > 9) { weg(); return; } }
        g.schritt(e, dt);
    }, bild(dt) {
        if (!W) { return; } const f = S.ich.f, d = len(g.x - f.x, g.z - f.z), nah = d < 420; r.zeige(nah); if (nah) { r.setze(g, dt); r.koerper.castShadow = r.umhang.castShadow = d < wahl.weite; } S.rennNah = d < wahl.weite + g.m.L * .5; S.bild.zug('wett', k, g.m.R, g.v, g.tief, g.modus === 'luft', dt, nah ? .5 : 0, -1, -Math.sin(g.yaw), -Math.cos(g.yaw));
    } });
}
