// geister.js - proof for the online mode (?geister=5): riders that steer by themselves on a hidden ride and are shown only through
// packed states, 12 per second, 150 ms late.
import { WurmGruppe, Koerper } from './wurm.js';
import { Fahrt } from './fahrt.js';
import { packen, vonFahrt, Fern, TAKT } from './zustand.js';
import { neuerSpieler, autoEingabe, S } from './spiel.js';
import { wahl } from './haufen.js';
import { ORTE } from './orte-daten.js';
import { FARBEN } from './reiter.js';
export function rufeGeister(n) {
    const g = new WurmGruppe(S.R, S.szene, { fein: 'mittel', max: 5 }), L = []; for (let i = 0; i < Math.min(5, n); i++) { const p = neuerSpieler(1 + i, g), quelle = new Fahrt(new Koerper(null, {}), { nr: i + 1, still: true }); p.css = FARBEN[1 + i].css; quelle.setzeGroesse(1 + (i % 4)); quelle.stelle((i - 2) * 26, 1330 - (i % 2) * 22, 0); L.push({ p, quelle, fern: new Fern(p.f), a: { ziel: [(i - 2) * 26, 900], wild: true }, t: i * .017, o: i }); }
    S.geister = L; S.teile.push({ schritt(dt, zeit) { for (const l of L) { if (l.a.da) { l.a.da = false; l.o = (l.o + 3) % 12; l.a.ziel = [ORTE[l.o].x, ORTE[l.o].z]; l.a.nah = 150; } l.quelle.schritt(autoEingabe(l.quelle, l.a), dt); l.t += dt; if (l.t >= TAKT) { l.t -= TAKT; l.fern.nimm(packen(vonFahrt(l.quelle, zeit, { farbe: l.p.farbe, nr: l.p.farbe }))); } } }, bild(dt, zeit) { for (const l of L) { const da = l.fern.setze(zeit, dt); l.p.k.sichtbar = da; const nah = da && Math.hypot(l.p.f.x - S.ich.f.x, l.p.f.z - S.ich.f.z) < 420; l.p.r.zeige(nah); if (nah) { l.p.r.setze(l.p.f, dt); l.p.r.koerper.castShadow = l.p.r.umhang.castShadow = Math.hypot(l.p.f.x - S.ich.f.x, l.p.f.z - S.ich.f.z) < wahl.weite; } S.bild.zug('q' + l.p.farbe, l.p.k, l.p.f.m.R, l.p.f.v, l.p.f.tief, l.p.f.modus === 'luft', dt, nah ? .35 : 0, -1, -Math.sin(l.p.f.yaw), -Math.cos(l.p.f.yaw)); } g.mesh.castShadow = L.some(l => Math.hypot(l.p.f.x - S.ich.f.x, l.p.f.z - S.ich.f.z) < wahl.weite); g.hochladen(); } });
}
