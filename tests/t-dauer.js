// ten minutes of riding by itself: ?test=dauer&g=1..5 - no errors, never stuck, no growing memory
import { ORTE } from '../js/orte-daten.js'; import { hoere } from '../js/ereignis.js'; import { D } from '../js/stand.js';
export async function lauf(W) {
    const { S, PA } = W, f = S.ich.f, g = +(PA.get('g') || 1), min = +(PA.get('min') || 10), z = {}, o = [2, 7, 11, 4, 5, 3, 10, 13, 8, 1, 9, 6, 0, 12]; S.laeuft = true; D.stufe = 5; f.setzeGroesse(g); f.stelle(0, 1338, 0); hoere('*', d => { z[d.art] = (z[d.art] || 0) + 1; });
    let i = 0, a = { ziel: [ORTE[o[0]].x, ORTE[o[0]].z], wild: true, nah: 90 }, hx = f.x, hz = f.z, fest = 0, laengst = 0, seit = 0, m0 = 0, besucht = 0, tauchNot = 0; const wo = [], n = min * 3600;
    for (let k = 0; k < n; k++) {
        W.schritt(W.autoEingabe(f, a)); if (k % 12 === 0) { W.bild(W.DT * 12); } if (!isFinite(f.x + f.y + f.z + f.v + f.roll)) { throw new Error('NaN bei ' + k); } if (f.zwang > 1.35) { tauchNot++; }
        seit++; if (a.da || seit > 60 * 90) { if (a.da) { besucht++; } else { wo.push('nicht erreicht ' + ORTE[o[i % 14]].id + ' @' + Math.round(f.x) + ',' + Math.round(f.z)); } i++; seit = 0; a = { ziel: [ORTE[o[i % 14]].x, ORTE[o[i % 14]].z], wild: true, nah: 90 }; }
        if (k % 60 === 0) { if (Math.hypot(f.x - hx, f.z - hz) > 6) { hx = f.x; hz = f.z; fest = 0; } else { fest++; laengst = Math.max(laengst, fest); if (fest === 5) { wo.push(`haengt ${Math.round(f.x)},${Math.round(f.z)} v${f.v.toFixed(0)} ${f.modus} tief${f.tief.toFixed(1)}`); } } }
        if (k === Math.floor(n / 4) && performance.memory) { m0 = performance.memory.usedJSHeapSize; }
    } const m1 = performance.memory ? performance.memory.usedJSHeapSize : 0; return { g, besucht, laengsterHalt: laengst, tauchNot, wo: wo.slice(0, 6), speicherMB: [Math.round(m0 / 1e6), Math.round(m1 / 1e6)], glimmer: D.glimmer, funde: Object.keys(D.funde).length, kunst: Object.keys(D.kunst).length, begeg: Object.keys(D.begeg), z: JSON.stringify(z).slice(0, 420) };
}
