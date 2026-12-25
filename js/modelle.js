// modelle.js - reads the compact model files (tools\bau) and turns them into three.js geometries.
import * as T from '../lib/three.module.js';
import { entpacken } from './gelaende.js';

export const M = {};                                          // name -> [geometry per level]
export async function ladeModelle(gruppen, fertig) {
    await Promise.all(gruppen.map(async g => {
        const b = await entpacken('modelle/' + g + '.bin'), n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = b.byteOffset + 4 + n + (4 - n % 4) % 4;
        for (const m of kopf) {
            M[m.name] = m.stufen.map(s => {
                const g = new T.BufferGeometry(), p = new Uint16Array(b.buffer, o + s.p, s.n * 4), f = new Float32Array(s.n * 3); for (let i = 0; i < s.n; i++) { for (let k = 0; k < 3; k++) { f[i * 3 + k] = s.lo[k] + p[i * 4 + k] / 65535 * s.sk[k]; } }
                g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b.buffer, o + s.nn, s.n * 4), 4, true)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(b.buffer, o + s.c, s.n * 4), 4, true));
                g.setIndex(new T.BufferAttribute(s.n > 65535 ? new Uint32Array(b.buffer, o + s.i, s.ni) : new Uint16Array(b.buffer, o + s.i, s.ni), 1)); if (s.si !== undefined) { g.setAttribute('kI', new T.BufferAttribute(new Uint8Array(b.buffer, o + s.si, s.n * 4), 4)); g.setAttribute('kW', new T.BufferAttribute(new Uint8Array(b.buffer, o + s.sw, s.n * 4), 4, true)); }
                g.computeBoundingSphere(); return g;
            });
        } if (fertig) { fertig(g); }
    }));
}
// vertex colours are stored as square roots (finer darks), scaled by 1.6
export const FARBE = 'diffuseColor.rgb*=vColor.rgb*1.6;';
