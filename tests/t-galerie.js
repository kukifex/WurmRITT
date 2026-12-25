// contact sheet of models: ?test=galerie&m=turm,tafel - three views each (front, side/back, near)
import * as T from '../lib/three.module.js'; import { M, ladeModelle } from '../js/modelle.js'; import * as St from '../js/stoffe.js'; import { hoehe } from '../js/gelaende.js'; import { uhr, zeitFuer } from '../js/uhr.js';
export async function lauf(W) {
    const { S, PA } = W, art = PA.get('g') || 'fels'; if (!M[Object.keys(M)[1]] || !(await 0)) { await ladeModelle(['fels', 'maschine', 'bauten', 'wrack', 'hoehle', 'schlucht', 'figur'].filter(g => g === art)); }
    const mat = { fels: St.mFels, metall: St.mMetall, stein: St.mStein, statue: St.mStatue, knochen: St.mKnochen, tuch: () => St.mTuch({ beide: true }), hoehle: St.mHoehle, rampe: St.mRampe }[PA.get('s') || 'fels'](), bg = new W.Bogen(+(PA.get('sp') || 6), 320, 240); uhr.zeit = zeitFuer(+(PA.get('zeit') || 16.9)); S.ich.r.zeige(false); S.ich.f.k.sichtbar = false; const X = 1130, Z = 830, y0 = hoehe(X, Z);
    for (const n of PA.get('m').split(',')) {
        const st = +(PA.get('l') || 0), g = M[n][st], b = g.boundingSphere, R = b.radius, m = new T.InstancedMesh(g, mat, 1); m.castShadow = m.receiveShadow = true; const s = PA.get('y') || '0'; m.setMatrixAt(0, new T.Matrix4().makeTranslation(X - b.center.x, y0 + (+s), Z - b.center.z)); m.frustumCulled = false; S.szene.add(m); S.schattenMitte = new T.Vector3(X, y0 + b.center.y, Z);
        for (const [w, e, d] of [[.35, .18, 2.2], [1.9, .12, 2.2], [3.5, .30, 2.2], [-.9, .10, 1.15]]) { S.kameraFrei = k => { k.position.set(X + Math.sin(w + Math.PI) * R * d, y0 + b.center.y + +s + R * e * d, Z + Math.cos(w + Math.PI) * R * d); k.position.y = Math.max(k.position.y, y0 + .4); k.fov = 48; k.up.set(0, 1, 0); k.lookAt(X, y0 + b.center.y + +s, Z); k.updateProjectionMatrix(); k.updateMatrixWorld(); }; W.bild(.016); W.zeichne(.016); bg.add(W.feld, n + ' ' + g.index.count / 3); } S.szene.remove(m);
    } await bg.sende(PA.get('name') || 'galerie'); return {};
}
