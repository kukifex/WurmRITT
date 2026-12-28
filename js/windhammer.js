// windhammer.js - our own knocking: a wind wheel lifts a heavy hammer that falls on a huge earth drum. Beats by world time, heard from afar.
import * as T from '../lib/three.module.js';
import { M } from './modelle.js';
import { prismen, drehen } from './eigenbau.js';
import { Haufen } from './haufen.js';
import { hoehe } from './gelaende.js';
import { melde } from './ereignis.js';
import { ss, len, TAU } from './mathe.js';
export const TAKT = 2.6; const HO = [.40, .25, .14], BR = [.72, .50, .22], FE = [.86, .74, .55], RO = [.66, .20, .10];
export function baueWindhammer() {
    const trommel = n => drehen([[[[1.75, 0, ...HO, 1], [1.95, .35, ...RO, 1], [2.05, .75, ...RO, 1], [1.95, 1.1, ...HO, 1], [2.02, 1.18, ...BR, 1], [1.9, 1.28, ...BR, 1], [1.7, 1.24, ...FE, 1], [.05, 1.2, ...FE, 1]], { streif: 12 }]], n);
    const gestell = prismen([-1, 1].flatMap(s => [[[[2.0, 0], [2.35, 0], [2.75, 5.4], [2.45, 5.4]], s * 2.5 - .16, s * 2.5 + .16, HO], [[[4.2, 0], [4.5, 0], [2.85, 5.0], [2.6, 5.0]], s * 2.5 - .13, s * 2.5 + .13, HO]]).concat([[[[2.45, 4.9], [2.75, 4.9], [2.75, 5.2], [2.45, 5.2]], -3.3, 3.3, BR], [[[2.35, 2.5], [2.6, 2.5], [2.6, 2.75], [2.35, 2.75]], -2.7, 2.7, BR]]));
    const zus = (a, b) => { const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const x = a.attributes[k], y = b.attributes[k], f = new Float32Array(x.array.length + y.array.length); f.set(x.array); f.set(y.array, x.array.length); g.setAttribute(k, new T.BufferAttribute(f, x.itemSize)); } g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + a.attributes.position.count)]); g.computeBoundingSphere(); return g; };
    M.windhammer = [zus(trommel(28), gestell), zus(trommel(12), gestell)];
    // hammer: turns around its axle at 0,0,0; the head lies at -z
    M.hammer = [prismen([[[[-2.6, -.13], [.7, -.13], [.7, .13], [-2.6, .13]], -.13, .13, HO], [[[-3.05, -.95], [-2.15, -.95], [-2.05, .25], [-3.15, .25]], -.5, .5, HO], [[[-3.12, -.8], [-2.08, -.8], [-2.08, -.62], [-3.12, -.62]], -.55, .55, BR]])];
    // wheel: eight sails of cloth around the x axis
    M.windrad = [prismen([...Array(8).keys()].flatMap(i => { const a = i * TAU / 8, c = Math.cos(a), q = Math.sin(a), d = (z, y) => [z * c - y * q, z * q + y * c]; return [[[d(-.05, .1), d(.05, .1), d(.05, 2.7), d(-.05, 2.7)], 0, .09, HO], [[d(.05, .9), d(.85, 1.1), d(.95, 2.45), d(.05, 2.6)], .02, .07, i % 2 ? RO : FE]]; }))];
}
export function baue(S) {
    const s = S.szene, st = S.stoffe.zeug, kl = S.klopfer, G = 2.1, h = new Haufen(s, 'hammer', st, [], { r: 3.2, max: 5, bewegt: true, nah: 40, mittel: 80, fern: 600 }), r = new Haufen(s, 'windrad', st, [], { r: 2.8, max: 5, bewegt: true, nah: 40, mittel: 80, fern: 700 }), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), g = new T.Vector3(G, G, G), nr = kl.map(() => null);
    S.teile.push({ bild(dt, zeit) { const f = S.ich.f; kl.forEach(([x, z], i) => {
        const d = len(x - f.x, z - f.z); if (d > 760) { h.an[i] = r.an[i] = 0; return; } const y = hoehe(x, z), t = zeit + i * .7, n = Math.floor(t / TAKT), u = t / TAKT - n, w = u < .12 ? .10 * Math.sin(u / .12 * Math.PI) : u < .86 ? .95 * ss(.12, .86, u) : .95 * (1 - ((u - .86) / .14) ** 2);
        m.compose(v.set(x, y + 2.62 * G, z + 2.48 * G), q.setFromEuler(e.set(w * -1 + .06, 0, 0)), g); h.an[i] = 1; h.matrix(i, m, G); m.compose(v.set(x + 3.05 * G, y + 5.05 * G, z + 2.6 * G), q.setFromEuler(e.set(-t * (.9 + 1.4 * (f.boe || 0) * 0), 0, 0)), g); r.an[i] = 1; r.matrix(i, m, G);
        if (nr[i] !== null && n !== nr[i]) { melde('klopf', { x, y: y + 3, z }); if (d < 260) { for (let k = 0; k < 14 * S.teilchen.menge; k++) { const a = Math.random() * TAU; S.teilchen.sand(x + Math.cos(a) * 4.6, y + .4, z + Math.sin(a) * 4.6, Math.cos(a) * 7, 1 + Math.random() * 1.5, Math.sin(a) * 7, .5, 2.6, 1.1, .8, .28); } if (d < 150) { S.bild.welle(x, z, .28, 17); } } } nr[i] = n;
    }); } });
}
