// eigenbau.js - models turned on the lathe at start: lantern balloons, tank harvesters. Own shapes of this desert, no files needed.
import * as T from '../lib/three.module.js';
import { M } from './modelle.js';
import { TAU } from './mathe.js';
import { baueWindhammer } from './windhammer.js';

// parts: [profile [[r, y, r g b, a]...], {x, y, z, sx, sz}] -> one geometry; alpha 0 = this spot glows
export function drehen(teile, n) {
    const p = [], no = [], c = [], ix = []; for (const [pr, o = {}] of teile) { const s = p.length / 3, m = pr.length; for (let j = 0; j < m; j++) { const a = pr[Math.max(0, j - 1)], b = pr[Math.min(m - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; for (let i = 0; i <= n; i++) { const w = i / n * TAU, k = 1 + (o.rippe || 0) * Math.abs(Math.cos(w * (o.zahl || 6))), cx = Math.cos(w), cz = Math.sin(w), q = pr[j]; p.push((o.x || 0) + cx * q[0] * k * (o.sx || 1), (o.y || 0) + q[1], (o.z || 0) + cz * q[0] * k * (o.sz || 1)); no.push(cx * dy / l, -dr / l, cz * dy / l); const st = o.streif && Math.floor(i / n * o.streif) % 2 ? .55 : 1; c.push(q[2] * st, q[3] * st, q[4] * st, q[5]); } }
        for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = s + j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
export function baueModelle() {
    const T1 = [.80, .42, .20], T2 = [.62, .24, .12], H = [.34, .22, .14], BR = [.72, .50, .22], G = [1, .74, .32];
    const huelle = [[.9, .6, ...G, 0], [1.6, 1.5, ...G, .25], [3.0, 3.4, ...T1, .8], [4.3, 6.2, ...T1, 1], [4.7, 8.6, ...T2, 1], [4.2, 11, ...T1, 1], [2.6, 13.2, ...T2, 1], [.5, 14.6, ...BR, 1], [.1, 16.4, ...BR, 1]], korb = [[.1, -4.6, ...H, 1], [1.5, -4.2, ...H, 1], [1.9, -2.6, ...H, 1], [2.0, -2.3, ...BR, 1], [1.8, -2.3, ...H, 1]], glut = [[.1, -.9, ...G, 0], [.7, -.5, ...G, 0], [.5, .2, ...G, 0]], lat = [[.05, -1.1, ...G, 0], [.42, -.6, ...G, 0], [.42, .3, ...G, 0], [.05, .7, ...BR, 1]], seil = [[.06, -2.4, ...H, 1], [.06, 1.2, ...H, 1]];
    const ballon = n => drehen([[huelle, { rippe: .05, zahl: 5, streif: 10 }], [korb], [glut], ...[0, 1, 2, 3].flatMap(i => { const a = i * TAU / 4 + .78, x = Math.cos(a), z = Math.sin(a); return [[seil, { x: x * 1.7, z: z * 1.7 }], [lat, { x: x * 3.6, y: 2.2, z: z * 3.6 }]]; })], n); M.flieger = [ballon(30), ballon(14), ballon(8)];
    // the harvester: a gigantic tank on four tracks with a turret and a digging drum in front (looks to -z)
    const GR = [.50, .46, .36], DU = [.20, .18, .16], OC = [.74, .47, .16], LI = [1, .80, .42], kette = (z0, x) => { const p = []; for (let i = 0; i <= 6; i++) { const a2 = -Math.PI / 2 + i * Math.PI / 6; p.push([z0 + 8 + Math.cos(a2) * 4.2, 4.2 + Math.sin(a2) * 4.2]); } for (let i = 0; i <= 6; i++) { const a2 = Math.PI / 2 + i * Math.PI / 6; p.push([z0 - 8 + Math.cos(a2) * 4.2, 4.2 + Math.sin(a2) * 4.2]); } return [p, x - 3.3, x + 3.3, DU]; };
    const teile = [kette(-12.5, -12.6), kette(-12.5, 12.6), kette(12.5, -12.6), kette(12.5, 12.6), ...[-12.6, 12.6].flatMap(x => [-12.5, 12.5].map(z => [[[z - 11, 8.6], [z + 11, 8.6], [z + 9, 10.4], [z - 9, 10.4]], x - 3.8, x + 3.8, OC]))];
    teile.push([[[-24, 7], [-20, 3.4], [21, 3.4], [25, 8], [23, 13.5], [-15, 14.6]], -9, 9, GR], [[[-15, 14.2], [22, 13.4], [19, 18], [-9, 18.4]], -7.6, 7.6, GR], [[[3, 18], [18, 18], [17, 23.5], [6, 23.5]], -6, 6, OC], [[[8, 23.5], [14, 23.5], [14, 26], [8, 26]], -3.2, 3.2, GR]);
    for (const x of [-6.2, 6.2]) { teile.push([[[15, 18], [18, 18], [18, 28], [15, 28]], x - 1.3, x + 1.3, DU]); } for (let i = 0; i < 5; i++) { teile.push([[[-21.4 + i * .01, 9.6], [-17.2, 12.9], [-17.6, 13.3], [-21.8, 10]], -7 + i * 3.1, -5 + i * 3.1, LI, 0]); } for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { teile.push([[[-10 + i * 5, 9.4], [-7.4 + i * 5, 9.4], [-7.4 + i * 5, 10.8], [-10 + i * 5, 10.8]], s * 9.05 - .1, s * 9.05 + .1, LI, 0]); } }
    { const p = []; for (let i = 0; i < 24; i++) { const a2 = i / 24 * TAU, r = i % 2 ? 4.9 : 3.7; p.push([-27.5 + Math.cos(a2) * r, 4.7 + Math.sin(a2) * r]); } teile.push([p, -10, 10, OC]); for (const x of [-10.6, 10.6]) { teile.push([[[-28.5, 3.6], [-20, 7], [-20, 9.6], [-28.5, 6]], x - .6, x + .6, GR]); } } M.ernter = [prismen(teile)];
    // turret: turns by itself towards the rider
    M.turmkopf = [prismen([[[[-5.5, 0], [5, 0], [4, 3.6], [-3.4, 3.9]], -4.6, 4.6, OC], [[[-3.2, 3.8], [2.6, 3.6], [2, 5], [-1.6, 5]], -2, 2, GR], ...[-1.9, 1.9].flatMap(x => [[[[-17, 1.35], [-5, 1.2], [-5, 2.7], [-17, 2.55]], x - .62, x + .62, DU], [[[-19.4, .9], [-16.8, 1.1], [-16.8, 2.8], [-19.4, 3]], x - 1.05, x + 1.05, OC], [[[-19.55, 1.3], [-19.4, 1.3], [-19.4, 2.6], [-19.55, 2.6]], x - .7, x + .7, LI, 0]])])];
    { const um = ([l, a, b, f, al]) => [l.map(([z, y]) => [z - 4, y + 18.2]), a, b, f, al], kopf = [[[[-5.5, 0], [5, 0], [4, 3.6], [-3.4, 3.9]], -4.6, 4.6, OC], [[[-19, 1.2], [-5, 1.2], [-5, 2.7], [-19, 2.7]], -.8, .8, DU]]; M.panzer = [prismen([...teile.slice(0, 10), ...kopf.map(um)])]; }
    baueWindhammer();
}

// parts: [outline [[z, y]...], x0, x1, colour, alpha] pushed along x, flat faces -> one geometry; the outline may be bent inwards a little
export function prismen(teile) {
    const p = [], no = [], c = [], ix = []; for (const [l, x0, x1, f, al = 1] of teile) {
        const n = l.length; let fl = 0, mz = 0, my = 0; for (let i = 0; i < n; i++) { const a = l[i], b = l[(i + 1) % n]; fl += a[0] * b[1] - b[0] * a[1]; mz += a[0] / n; my += a[1] / n; } const L2 = fl > 0 ? l : [...l].reverse(), ecke = (x, z, y, nx, nz, ny) => { p.push(x, y, z); no.push(nx, ny, nz); c.push(...f, al); return p.length / 3 - 1; };
        for (let i = 0; i < n; i++) { const a = L2[i], b = L2[(i + 1) % n], dz = b[0] - a[0], dy = b[1] - a[1], e = Math.hypot(dz, dy) || 1, nz = dy / e, ny = -dz / e, q = [ecke(x0, ...a, 0, nz, ny), ecke(x1, ...a, 0, nz, ny), ecke(x1, ...b, 0, nz, ny), ecke(x0, ...b, 0, nz, ny)]; ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
        for (const [x, s] of [[x0, -1], [x1, 1]]) { const m = ecke(x, mz, my, s, 0, 0), o = L2.map(a => ecke(x, ...a, s, 0, 0)); for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; ix.push(...(s > 0 ? [m, b, a] : [m, a, b])); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
