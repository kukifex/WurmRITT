// haende.js - gloved hands that close around the ropes, the coil the rope is thrown from, and the snap hooks at its ends.
import * as T from '../lib/three.module.js';
import { stoff, V } from './licht.js';
import { G } from './reiter-knochen.js';
function mische(L) { const p = [], n = [], ix = []; for (const g of L) { const o = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (const i of g.index.array) { ix.push(i + o); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; }
const Y = V(0, 1, 0), glied = (a, b, r) => { const d = V(...b).sub(V(...a)), l = d.length(), g = new T.CapsuleGeometry(r, l, 3, 7), q = new T.Quaternion().setFromUnitVectors(Y, d.normalize()); g.applyQuaternion(q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
// a fist: +z leads on from the forearm, the fingers bend down and back around a rope that runs along x = 0
function faust() {
    const L = [new T.SphereGeometry(1, 12, 9).scale(.052, .034, .058).translate(0, .012, .052), new T.CylinderGeometry(.052, .060, .10, 12, 1).rotateX(Math.PI / 2).translate(0, .004, -.035), new T.TorusGeometry(.059, .010, 5, 14).translate(0, .004, -.082)];
    for (let i = 0; i < 4; i++) { const x = -.038 + i * .0255, l = [1, 1.1, 1.05, .88][i]; L.push(glied([x, .020, .088], [x, .004, .088 + .034 * l], .0145), glied([x, .004, .088 + .034 * l], [x, -.036, .084 + .026 * l], .0138), glied([x, -.036, .084 + .026 * l], [x, -.042, .066], .0128)); }
    L.push(glied([-.046, .004, .035], [-.058, -.020, .072], .0165), glied([-.058, -.020, .072], [-.030, -.040, .094], .0145)); return mische(L);
}
let gF = null, gR = null, gK = null, mL = null, mS = null, mE = null; const m = new T.Matrix4(), a = V(), b = V(), c = V(), d = V(), q = new T.Quaternion();
export class Haende {
    constructor(szene, gruppe) {
        gF = gF || faust(); gR = gR || mische([0, 1, 2, 3, 4].map(i => new T.TorusGeometry(.150 + .012 * (i % 3), .0135, 5, 22).rotateY(.10 * (i - 2)).translate(0, -.155 - .006 * i, .014 * (i - 2)))); gK = gK || mische([new T.TorusGeometry(.095, .020, 6, 16).scale(.72, 1.25, 1), new T.CylinderGeometry(.034, .026, .09, 8).translate(0, -.155, 0)]);
        mL = mL || stoff(new T.MeshLambertMaterial({ color: 0x3a2417, side: T.DoubleSide }), { name: 'handschuh', defines: { GEL_SCHATTEN: '4.' }, farbe: 'diffuseColor.rgb*=.75+.55*rx4(vObj.xz*2.3+vObj.y).g;' }); mS = mS || stoff(new T.MeshLambertMaterial({ color: 0x9a7448, side: T.DoubleSide }), { name: 'rolle', defines: { GEL_SCHATTEN: '4.' } }); mE = mE || stoff(new T.MeshLambertMaterial({ color: 0x8d8272 }), { name: 'karabiner', defines: { GEL_SCHATTEN: '4.' } });
        this.f = new T.InstancedMesh(gF, mL, 2); this.r = new T.InstancedMesh(gR, mS, 2); this.k = new T.InstancedMesh(gK, mE, 2); for (const o of [this.f, this.r, this.k]) { o.frustumCulled = false; o.castShadow = true; } gruppe.add(this.f, this.r); szene.add(this.k); this.r.visible = false;
    }
    // K = bone matrices, wurf = undefined while riding, 0..1 while the rope is thrown; haken = ends of the ropes, gr = size of a person
    setze(K, wurf, haken, mat, gr) {
        const rolle = wurf !== undefined && wurf < .98; this.r.visible = rolle;
        for (let i = 0; i < 2; i++) {
            const h = i ? G.handR : G.handL, e = i ? G.ellR : G.ellL, B = K[i ? 7 : 5]; a.set(...h).applyMatrix4(B); b.set(...e).applyMatrix4(B); c.copy(a).sub(b).normalize(); d.set(i ? .25 : -.25, 1, 0); d.addScaledVector(c, -d.dot(c)).normalize(); b.crossVectors(d, c).multiplyScalar(i ? 1 : -1); m.makeBasis(b, d, c).scale(b.setScalar(1.18)).setPosition(a.addScaledVector(c, -.035)); this.f.setMatrixAt(i, m);
            if (rolle) { const s = i ? 1 - .92 * wurf : .72 * (1 - .92 * wurf); m.makeScale(s, s, s).setPosition(a.x, a.y - .02, a.z); this.r.setMatrixAt(i, m); }
            // snap hook: hangs in the ring, points back along the rope
            a.set(...h).applyMatrix4(B).applyMatrix4(mat); c.copy(haken[i]).sub(a).normalize(); q.setFromUnitVectors(Y, c); m.compose(haken[i], q, b.setScalar(gr * (wurf === undefined || wurf > .02 ? 1 : .001))); this.k.setMatrixAt(i, m);
        }
        this.f.instanceMatrix.needsUpdate = this.k.instanceMatrix.needsUpdate = true; if (rolle) { this.r.instanceMatrix.needsUpdate = true; }
    }
    zeige(an) { this.k.visible = an; }
}
