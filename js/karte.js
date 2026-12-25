// karte.js - the map: painted once from the height data like a hand-tinted relief, fog lifts where the player has been.
import { hoehenFeld, bodenArt } from './gelaende.js';
import { ORTE, SCHLUCHT, RAND } from './orte-daten.js';
import { gesehen, D } from './stand.js';
import { FUNDE, TORE } from './sammeln.js';
import { clamp, len, ss } from './mathe.js';
let bild = null; const N = 512, px = (x, g) => (x + 2048) / 4096 * g;
function relief() {
    const { H, OB, N: M } = hoehenFeld(), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N), s = M / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const I = Math.min(M - 3, i * s | 0), J = Math.min(M - 3, j * s | 0), h = H[J * M + I], o = OB[Math.min(1023, j * 2) * 1024 + Math.min(1023, i * 2)] / 2 - 28, fels = o > h + 3, o2 = OB[Math.min(1023, j * 2 + 2) * 1024 + Math.min(1023, i * 2 + 2)] / 2 - 28, gx = fels ? (Math.max(o2, h) - o) * -.05 : (H[J * M + I + 2] - H[J * M + Math.max(0, I - 2)]) / 8, gz = fels ? 0 : (H[(J + 2) * M + I] - H[Math.max(0, J - 2) * M + I]) / 8, l = clamp(.62 + gx * .9 - gz * .45, .2, 1.15), x = i * 8 - 2048, z = j * 8 - 2048, a = bodenArt(x, z); let r = 222, q = 160, b = 98; if (a.salz > .4) { r = 236; q = 220; b = 198; } if (a.glimmer > .35) { r = 226; q = 132 + 20 * Math.sin(x * .1) * Math.sin(z * .1); b = 150; } if (a.fest > .5) { r = 196; q = 140; b = 98; } if (fels) { r = 150; q = 82; b = 54; } const e = len(x, z), rn = ss(RAND - 60, RAND + 60, e); r = r * l * (1 - rn) + 120 * rn; q = q * l * (1 - rn) + 74 * rn; b = b * l * (1 - rn) + 48 * rn; d.data.set([r, q, b, 255], (j * N + i) * 4);
    } g.putImageData(d, 0, 0); g.strokeStyle = 'rgba(80,32,14,.55)'; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); SCHLUCHT.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](px(p[0], N), px(p[1], N))); g.stroke(); return c;
}
export function zeichneKarte(c, S, alles = false) {
    bild = bild || relief(); const g = c.getContext('2d'), G = c.width, f = S.ich.f, k = G / 900; g.clearRect(0, 0, G, G); g.drawImage(bild, 0, 0, G, G);
    // fog: soft blobs of paper colour over everything not seen
    const n = document.createElement('canvas'); n.width = n.height = 64; const h = n.getContext('2d'), d = h.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { d.data.set([58, 28, 17, alles || gesehen(i, j) ? 0 : 238], (j * 64 + i) * 4); } h.putImageData(d, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(n, 0, 0, G, G);
    g.textAlign = 'center'; g.font = `600 ${17 * k}px system-ui`; g.lineJoin = 'round'; for (const o of ORTE) { const x = px(o.x, G), y = px(o.z, G), da = D.orte[o.id]; g.beginPath(); g.arc(x, y, da ? 7 * k : 5 * k, 0, 7); g.fillStyle = da ? '#ffb45a' : 'rgba(255,214,160,.42)'; g.fill(); if (da) { g.lineWidth = 4.5 * k; g.strokeStyle = 'rgba(48,20,10,.9)'; g.strokeText(o.name, x, y - 13 * k); g.fillStyle = '#fff2dc'; g.fillText(o.name, x, y - 13 * k); } else { g.fillStyle = 'rgba(255,230,190,.75)'; g.fillText('?', x, y - 9 * k); } }
    for (const t of TORE) { if (alles || gesehen(Math.floor((t.x + 2048) / 64), Math.floor((t.z + 2048) / 64))) { g.beginPath(); g.arc(px(t.x, G), px(t.z, G), 4.5 * k, 0, 7); g.lineWidth = 2.2 * k; g.strokeStyle = D.tore[t.nr] ? '#ffd37a' : '#6fe6ff'; g.stroke(); } }
    for (const o of FUNDE) { if (D.funde[o.nr]) { g.save(); g.translate(px(o.x, G), px(o.z, G)); g.rotate(.785); g.fillStyle = '#ffd34d'; g.fillRect(-3.4 * k, -3.4 * k, 6.8 * k, 6.8 * k); g.restore(); } }
    if (S.ziel) { const a = 9 * k + 3 * k * Math.sin(performance.now() / 260); g.beginPath(); g.arc(px(S.ziel.x, G), px(S.ziel.z, G), a, 0, 7); g.lineWidth = 2.6 * k; g.strokeStyle = S.ziel.art === 'fund' ? '#ffd34d' : '#6fe6ff'; g.stroke(); }
    for (const p of S.spieler) { const q = p.f; g.save(); g.translate(px(q.x, G), px(q.z, G)); g.rotate(-q.yaw); g.beginPath(); g.moveTo(0, -14 * k); g.lineTo(9 * k, 10 * k); g.lineTo(0, 5 * k); g.lineTo(-9 * k, 10 * k); g.closePath(); g.fillStyle = p.css || '#e5372c'; g.fill(); g.lineWidth = 2.4 * k; g.strokeStyle = '#fff'; g.stroke(); g.restore(); } void f;
}
