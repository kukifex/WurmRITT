// title, jumping on, first minute, as pictures; ?test=start&t=0..: which part
import * as Abl from '../js/ablauf.js'; import { D } from '../js/stand.js';
export async function lauf(W) {
    const { S, PA, Anz } = W, bg = new W.Bogen(3, 640, 400), L = {}, ein = () => ({ lenk: 0, gas: 0, tauch: false, schub: false, roll: 0, figur: 0, ruf: false }); const teil = PA.get('teil') || 'titel'; let t = 0;
    const lauf1 = (d, fn) => { for (let i = 0; i < d * 60; i++) { t += W.DT; fn(); W.bild(W.DT); if (i % 6 === 5) { S.gelaende.zeichneSpuren(.1); } } }, foto = (x) => { W.zeichne(W.DT); bg.add(W.feld, x); };
    if (teil === 'titel') { Abl.titel(); for (let i = 0; i < 9; i++) { lauf1(2.4, () => { W.schritt(W.autoEingabe(S.ich.f, S.titelEin())); }); foto('Titel ' + t.toFixed(1)); } }
    else { let fertig = false; D.groesse = D.stufe = +(PA.get('g') || 1); Abl.einstieg(() => { fertig = true; S.laeuft = true; Abl.beginn(); }); D.neu = true; if (teil === 'einstieg') { if (PA.has('ab')) { while (t < +PA.get('ab')) { lauf1(.1, () => W.schritt(ein())); } } for (let i = 0; i < +(PA.get('n') || 18); i++) { lauf1(+(PA.get('d') || .34), () => W.schritt(fertig ? Abl.hilf(ein(), W.DT) : ein())); foto(`${t.toFixed(1)} ${fertig ? 'faehrt' : ''}`); } } else { while (!fertig) { lauf1(.1, () => W.schritt(ein())); } t = 0; for (let i = 0; i < 12; i++) { lauf1(1.7, () => { W.schritt(Abl.hilf(ein(), W.DT)); }); if (!L.sprung && S.erst.spr) { L.sprung = +t.toFixed(1); } foto(`${t.toFixed(1)}s ${(S.ich.f.v * 3.6).toFixed(0)}km/h ${S.ich.f.modus}`); } } } void Anz;
    await bg.sende(PA.get('name') || teil); return L;
}
