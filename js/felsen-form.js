// felsen-form.js - shapes of rocks, canyon, caves, ribs and wreck as distance functions. The builder adds the rough surface and makes
// the meshes; the game uses the same plain shapes for bumping, camera and sound. World metres, y relative to the given base height.
import { clamp, ss, mix, noise, fbm, len, sMin, sMax, kapsel, quader, zuLinie, wuerfel } from './mathe.js';
import { FELDER, SCHLUCHT, SCHLUCHT_LANG, SCHLUCHT_BREITE, TUNNEL, HALLE, ORTE, RAMPEN, RAND, ort, vor } from './orte-daten.js';

// ---------- single rocks: unit models, placed many times (x, z, kind, size, height, turn) ----------
export const ARTEN = { tafel: { r: 30, h: 46 }, turm: { r: 13, h: 58 }, nadel: { r: 6, h: 44 }, block: { r: 9, h: 11 }, bogen: { r: 52, h: 70 } };
export const FELSEN = (() => {
    const w = wuerfel(4711), L = [], frei = (x, z, r) => { for (const o of ORTE) { if (len(x - o.x, z - o.z) < o.r * (o.id === 'duenen' ? .9 : 1.0) + r) { return false; } } for (const q of RAMPEN) { const [dx, dz] = vor(q.w), ax = x - q.x, az = z - q.z, t = ax * dx + az * dz, s = Math.abs(ax * dz - az * dx); if (t > -170 && t < 420 && s < 34 + r) { return false; } } if (Math.abs(x) < 60 + r && z > 500) { return false; } for (const f of L) { if (len(f.x - x, f.z - z) < f.r + r + 26) { return false; } } return zuLinie(x, z, SCHLUCHT_LANG)[0] > 130 + r; };
    // landmarks by hand
    const setz = (art, x, z, g, h, w0) => { const a = ARTEN[art]; L.push({ art, x, z, g, h, w: w0, r: a.r * g }); };
    setz('bogen', 215, -175, 1.0, 1.0, .35 + Math.PI / 2 * 0); setz('bogen', -760, 925, .92, .95, 1.42); setz('bogen', 120, 480, .8, .85, .2); setz('bogen', -30, -1700, 1.15, 1.1, .1);
    for (const [x, z, g, h] of [[-560, 1120, 1, 1], [-700, 1130, .8, 1.3], [-930, 1090, 1.2, 1.1], [-990, 780, 1, 1.2], [-600, 740, .9, .8], [-810, 700, .7, 1.3]]) { setz('tafel', x, z, g, h, x); }
    for (const [x, z, g, h] of [[-520, 830, 1, 1.0], [-745, 1030, .9, 1.1], [-880, 800, 1.1, .9], [-1010, 985, .9, 1.2]]) { setz('turm', x, z, g, h, z); }
    for (let i = 0; i < 3200 && L.length < 118; i++) {
        const a = w() * 6.283, d = Math.sqrt(w()) * (RAND - 60), x = Math.cos(a) * d, z = Math.sin(a) * d, q = noise(x * .0024 + 80, z * .0024 + 3), t = w(); if (q < .47) { continue; } const art = t < .20 ? 'tafel' : t < .44 ? 'turm' : t < .72 ? 'nadel' : 'block', g = art === 'tafel' ? w.von(.8, 1.9) : w.von(.7, 1.5), h = w.von(.75, 1.4);
        if (frei(x, z, ARTEN[art].r * g)) { setz(art, x, z, g, h, w() * 6.283); }
    }
    // silhouettes beyond the storm wall
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + w.von(-.08, .08), d = w.von(2080, 2500), g = w.von(3.2, 6.2); L.push({ art: 'tafel', x: Math.cos(a) * d, z: Math.sin(a) * d, g, h: w.von(2.2, 4.4), w: w() * 6.283, r: 30 * g, fern: true }); }
    // mining fields are cleared ground; filtered at the end so that all other rocks stay where they were
    return L.filter(f => f.fern || !FELDER.some(q => len(q.x - f.x, q.z - f.z) < q.r + f.r + 14));
})();
// plain distance of one unit rock (without surface), local coordinates scaled back
export function felsForm(art, x, y, z) {
    if (art === 'bogen') { let d = 1e9; const P = BOGEN; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; d = sMin(d, kapsel(x, y, z, a, b, a[3], b[3]), 6); } return d; }
    const A = ARTEN[art], v = clamp(y / A.h), l = len(x, z); if (art === 'tafel') { return Math.max(l - A.r * (1.02 - .24 * v + .10 * Math.pow(1 - v, 3)), y - A.h, -y - 14); }
    if (art === 'turm') { return Math.max(l - A.r * (1.0 - .42 * v + .16 * ss(.72, .92, v)), y - A.h, -y - 14); } if (art === 'nadel') { return Math.max(l - A.r * (1.0 - .66 * v), y - A.h, -y - 10); }
    return quader(x, y - 2, z, [0, 0, 0], [A.r * .82, 8, A.r * .66], 4);
}
const BOGEN = [[-44, -14, 5, 17], [-41, 12, 3, 13], [-33, 38, 1, 10.5], [-16, 55, 0, 9], [5, 59, 0, 8.6], [25, 52, 0, 9.4], [40, 28, -2, 12], [48, -14, -5, 18]];

// ---------- canyon: a long massif, a corridor through it, natural bridges over it ----------
export const BRUECKEN = [.16, .37, .60, .80];
const ecke = t => { let g = 0; const L = []; for (let i = 0; i < SCHLUCHT.length - 1; i++) { const l = len(SCHLUCHT[i + 1][0] - SCHLUCHT[i][0], SCHLUCHT[i + 1][1] - SCHLUCHT[i][1]); L.push(l); g += l; } let s = t * g; for (let i = 0; i < L.length; i++) { if (s <= L[i]) { const f = s / L[i], a = SCHLUCHT[i], b = SCHLUCHT[i + 1]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), (b[0] - a[0]) / L[i], (b[1] - a[1]) / L[i]]; } s -= L[i]; } return [...SCHLUCHT[SCHLUCHT.length - 1], 0, -1]; };
const BR = BRUECKEN.map(ecke);
export const schluchtPunkt = ecke;
export function schluchtForm(x, y, z) {
    const [d, t] = zuLinie(x, z, SCHLUCHT), wand = 58 + 26 * noise(x * .013, z * .013), aussen = d - (78 + 34 * noise(x * .018 + 5, z * .018)), ende = ss(0, .06, t) * ss(1, .94, t);
    let m = sMax(aussen, y - wand * (.45 + .55 * ende), 9); const b = SCHLUCHT_BREITE + 5 * (noise(x * .02, z * .02 + 9) - .5) * 2 + clamp(y - 8, 0, 60) * .10 + (1 - ende) * 12; m = sMax(m, b - zuLinie(x, z, SCHLUCHT_LANG)[0], 5);
    for (const [bx, bz, dx, dz] of BR) { const ax = x - bx, az = z - bz; if (ax * ax + az * az > 4900) { continue; } const l = ax * dx + az * dz, q = ax * -dz + az * dx; m = sMin(m, len(l * .85, y - (30 + 9 * Math.cos(q * .045))) - 6.5, 7); if (Math.abs(q) > 60) { break; } } return m;
}
// ---------- caves: a hollow massif standing on the sand, tunnels, a hall with openings in its roof ----------
export const SCHAECHTE = [[352, -716, 8], [384, -682, 6.5], [338, -668, 5]];
export function hoehlenHohl(x, y, z) {
    let d = 1e9; for (const t of TUNNEL) { for (let i = 0; i < t.p.length - 1; i++) { const a = t.p[i], b = t.p[i + 1], r = t.r + (t.eng ? 0 : 3.5 * (noise(x * .05, z * .05, 2) - .5) * 2), k = kapsel(x, y * 1.0, z, [a[0], 4, a[1]], [b[0], 4, b[1]], r); d = sMin(d, k, t.eng ? 2 : 7); } }
    d = sMin(d, len((x - HALLE.x) / HALLE.r, (y - 2) / HALLE.h, (z - HALLE.z) / HALLE.r) * HALLE.h - HALLE.h, 10); if (y > 18) { for (const [sx, sz, r] of SCHAECHTE) { d = sMin(d, len(x - sx, z - sz) - r - (y - 30) * .10, 4); } } return d;
}
export function hoehlenForm(x, y, z) {
    const a = (x - 350) / 218, b = (z + 702) / 190, n = noise(x * .012 + 3, z * .012) - .5, l = len(a, b) * (1 + n * .30); let m = (l - 1) * 150; const stufe = y < 34 ? 0 : 26; m = sMax(m + ss(8, 60, y) * 34 + stufe * ss(33, 38, y), y - (60 + 34 * noise(x * .016, z * .016 + 4)), 10); return sMax(m, -hoehlenHohl(x, y, z), 2.5);
}
// ---------- graveyard: rib arches of an ancient giant, rows with a gentle bend ----------
export const RIPPEN = Array.from({ length: 13 }, (_, i) => { const u = i / 12, g = 1.25 * Math.pow(Math.sin(.42 + u * 2.35), .8); return { x: -270 + 42 * Math.sin(u * 2.6 - 1.2), z: -1165 - i * 20, g, w: .34 * Math.cos(u * 2.6 - 1.2), bruch: i === 4 ? 1 : i === 9 ? -1 : 0 }; });
export const SCHAEDEL = { x: -318, z: -1462, w: .5 };
export function rippeForm(x, y, z) { const ax = Math.abs(x); let d = 1e9; const P = [[24, -9, 3], [27.5, 6, 1.2], [25, 21, -.6], [16, 32, -1.8], [4, 37, -2]]; for (let i = 0; i < 4; i++) { const t0 = 2.9 - i * .42, t1 = 2.9 - (i + 1) * .42; d = sMin(d, kapsel(ax, y, z, P[i], P[i + 1], t0, t1), 1.5); } return sMin(d, quader(x, y, z, [0, 37.6, -2], [4.6, 2.2, 6.2], 2), 2); }
// ---------- wreck: ribbed hull of a giant freighter, broken open at both ends; axis = local z ----------
export function wrackForm(x, y, z) {
    const v = clamp((z + 88) / 176), rx = 24 - 5 * v * v, ry = 21 - 4 * v * v, k = len(x / rx, (y - 11) / ry), aussen = (k - 1) * ry, innen = (len(x / (rx - 3), (y - 11) / (ry - 3)) - 1) * (ry - 3); let d = sMax(aussen, -innen, .6);
    d = Math.max(d, z - 88 + 9 * noise(x * .12, y * .12, 3), -z - 88 - 9 * noise(x * .1, y * .1, 7)); // torn plates: holes in the side and in the roof
    for (const [hx, hy, hz, r] of [[22, 20, -30, 13], [-20, 24, 34, 12], [3, 34, 4, 11], [-23, 12, -52, 9], [18, 30, 58, 9]]) { d = sMax(d, r + 2.5 * (noise(x * .3, y * .3, z * .3) - .5) * 2 - len(x - hx, y - hy, z - hz), .4); } return d;
}
