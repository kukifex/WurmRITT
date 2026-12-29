// reiter.js - the rider: bones posed by springs and two-bone IK, cloak as real cloth, ropes to the hooks in the worm's skin.
import * as T from '../lib/three.module.js';
import { stoff, V } from './licht.js';
import { M, FARBE } from './modelle.js';
import { G } from './reiter-knochen.js';
import { clamp, ss, mix, noise, TAU } from './mathe.js';
import { RING } from './wurm.js';
import { wahl } from './haufen.js';
import { aufsprung } from './aufsprung.js';
import { Haende } from './haende.js';

export const GROSS = 1.32;                                    // size of a person in the game world
export const FARBEN = [                                       // one per player: cloak, light lines, sign (for people who do not see colours)
    { name: 'Rot', umhang: [.62, .022, .012], glut: [1.9, .36, .03], css: '#e5372c', zeichen: '▲' }, { name: 'Blau', umhang: [.02, .10, .55], glut: [.10, .75, 2.2], css: '#3b82f6', zeichen: '●' },
    { name: 'Grün', umhang: [.03, .32, .07], glut: [.18, 1.7, .30], css: '#35b34a', zeichen: '■' }, { name: 'Gelb', umhang: [.80, .42, .02], glut: [2.0, 1.15, .06], css: '#f5b80b', zeichen: '★' },
    { name: 'Lila', umhang: [.26, .03, .46], glut: [1.1, .25, 2.1], css: '#9b51e0', zeichen: '◆' }, { name: 'Weiß', umhang: [.72, .68, .62], glut: [1.5, 1.4, 1.3], css: '#f1ede6', zeichen: '✚' }
];
const BIND = [[0, .93, .02], [0, 1.05, .02], [0, 1.25, .01], [0, 1.52, 0], G.schL, G.ellL, G.schR, G.ellR, G.hueL, G.knieL, G.fussL, G.hueR, G.knieR, G.fussR, [0, 1.03, .02]].map(a => V(...a));
const KN = `attribute vec4 kI,kW;uniform mat4 uKn[15];mat4 kno(){return uKn[int(kI.x)]*kW.x+uKn[int(kI.y)]*kW.y+uKn[int(kI.z)]*kW.z+uKn[int(kI.w)]*kW.w;}`;
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), m1 = new T.Matrix4(), EINS = V(1, 1, 1), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const NU = 12, NV = 19, FU = 25, FV = 49;                     // cloth nodes across / along; drawn grid

export class Reiter {
    constructor(szene, { farbe = 0, fein = true } = {}) {
        this.P = Array.from({ length: 15 }, () => V()); this.Q = Array.from({ length: 15 }, () => new T.Quaternion()); this.K = Array.from({ length: 15 }, () => new T.Matrix4()); this.uK = { value: this.K };
        this.uF = { value: V() }; this.uMu = { value: 0 }; this.gruppe = new T.Group(); this.gruppe.matrixAutoUpdate = false; szene.add(this.gruppe); this.sz = szene;
        const m = stoff(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), {
            name: 'reiter', uniforms: { uKn: this.uK, uFa: this.uF }, defines: { GEL_SCHATTEN: '4.' }, vpars: 'varying vec3 vBi;' + KN, normalV: 'mat4 kM=kno();vec3 objectNormal=mat3(kM)*normal;', vert: 'vec3 transformed=(kM*vec4(position,1.)).xyz;vBi=position;',
            pars: 'uniform vec3 uFa;varying vec3 vBi;', farbe: `${FARBE}if(vColor.a<.5)diffuseColor.rgb*=uFa*1.9;{float g=rTri(vBi*3.1,vec3(.58)).b,w=rTri(vBi*.9,vec3(.58)).r;diffuseColor.rgb*=.82+.22*g+.22*w;}`,
            normal: '{vec4 a=rTri(vBi*2.6,vec3(.58))-.5;vec3 st=vec3(a.b,a.a,a.g)*.35*exp(-length(vWelt-cameraPosition)*.06);normal=normalize(normal+st);}'
        });
        this.koerper = new T.Mesh(M.reiter[fein ? 0 : 1], m); const dm = new T.MeshDepthMaterial(); dm.onBeforeCompile = q => { q.uniforms.uKn = this.uK; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\n' + KN).replace('#include <begin_vertex>', 'vec3 transformed=(kno()*vec4(position,1.)).xyz;'); }; dm.customProgramCacheKey = () => 'reitertiefe'; this.koerper.customDepthMaterial = dm;
        // cloak
        const g = this.gU = new T.BufferGeometry(), n = FU * FV; this.aP = new T.BufferAttribute(new Float32Array(n * 3), 3); this.aN = new T.BufferAttribute(new Float32Array(n * 3), 3); this.aP.setUsage(T.DynamicDrawUsage); this.aN.setUsage(T.DynamicDrawUsage); const uv = [], ix = []; for (let j = 0; j < FV; j++) for (let i = 0; i < FU; i++) { uv.push(i / (FU - 1), j / (FV - 1)); if (i < FU - 1 && j < FV - 1) { const a = j * FU + i; ix.push(a, a + 1, a + FU, a + 1, a + FU + 1, a + FU); } }
        g.setAttribute('position', this.aP); g.setAttribute('normal', this.aN); g.setAttribute('uv2', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
        const mu = stoff(new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .78 }), {
            name: 'umhang', uniforms: { uFa: this.uF, uMu: this.uMu }, defines: { GEL_SCHATTEN: '4.' }, vpars: 'attribute vec2 uv2;varying vec2 vU;', vert: 'vec3 transformed=position;vU=uv2;',
            pars: 'uniform vec3 uFa;uniform float uMu;varying vec2 vU;', farbe: `float rd=1.-.13*rx(vec2(vU.x*.55,.3))*smoothstep(.75,1.,vU.y);if(vU.y>rd+.02)discard;float fa=cos((vU.x-.5)*26.+2.*rx(vec2(vU.x*.3,vU.y*.4)))*(1.-.45*vU.y);vec3 cu=uFa;
              float sm=min(vU.x,1.-vU.x);if(uMu>.5&&uMu<1.5){float b=max(smoothstep(.052,.046,abs(vU.y-.86)),smoothstep(.030,.024,abs(sm-.05)));cu=mix(cu,vec3(.95,.55,.14),b);}
              else if(uMu>1.5&&uMu<2.5){cu=mix(cu,cu*.18+vec3(.02),smoothstep(.45,.55,abs(fract(vU.y*6.+abs(vU.x-.5)*2.4)-.5)*2.));}
              else if(uMu>2.5&&uMu<3.5){vec2 g=vU*vec2(5.,10.);g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g)-.5;float w=atan(f.x,f.y);float r=.23+.10*cos(w*5.);cu=mix(cu,vec3(1.,.88,.55),smoothstep(r+.03,r-.02,length(f))*step(.10,vU.y));}
              else if(uMu>3.5&&uMu<4.5){float h=vU.y+.22*(rx(vec2(vU.x*.8,vU.y*.5+.2))-.45);cu=mix(cu,mix(vec3(1.,.42,.03),vec3(1.,.85,.25),smoothstep(.75,1.,h)),smoothstep(.45,.75,h));}
              else if(uMu>5.5){vec2 g=vU*vec2(3.,6.);g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g)-.5;float w=atan(f.x,f.y),r=length(f);float z=smoothstep(.30,.28,r-.045*step(0.,sin(w*8.)))*smoothstep(.11,.13,r);cu=mix(cu,vec3(.62,.55,.46),z*step(.08,vU.y));}
              else if(uMu>4.5){float s=rx4(vU*vec2(1.2,2.2)).b;cu=mix(vec3(.012,.016,.07),vec3(.10,.03,.22),rx(vU*.7));cu+=vec3(1.4,1.3,1.6)*smoothstep(.72,.80,s);}
              diffuseColor.rgb=cu*(.70+.16*fa);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.24,.11),smoothstep(.66,1.,vU.y)*rx(vU*vec2(1.7,2.9))*.55);`,
            normal: `{float w=(vU.x-.5)*26.+2.*rx(vec2(vU.x*.3,vU.y*.4));vec3 q=normalize(dFdx(vWelt)*dFdy(vU.y)-dFdy(vWelt)*dFdx(vU.y)+1e-6);normal=normalize(normal*faceDirection+(viewMatrix*vec4(q,0.)).xyz*sin(w)*.17*(1.-.5*vU.y));vec4 a=rx4(vU*vec2(9.,30.))-.5;normal=normalize(normal+vec3(a.b,a.a,0.)*.10);}`,
            ende: 'outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vSchatt*.05*max(dot(normalize(vWelt-cameraPosition),uSonne),0.);'
        }); this.umhang = new T.Mesh(g, mu); this.umhang.frustumCulled = false; this.tiefe2 = new T.MeshDepthMaterial({ side: T.DoubleSide }); this.umhang.customDepthMaterial = this.tiefe2;
        for (const o of [this.koerper, this.umhang]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.gruppe.add(o); }
        // ropes and hooks (world space)
        const SG = this.sg = 12, gs = new T.BufferGeometry(); this.aS = new T.BufferAttribute(new Float32Array(2 * (SG + 1) * 5 * 3), 3); this.aS.setUsage(T.DynamicDrawUsage); const is = []; for (let k = 0; k < 2; k++) for (let i = 0; i < SG; i++) for (let j = 0; j < 5; j++) { const o = k * (SG + 1) * 5, a = o + i * 5 + j, b = o + i * 5 + (j + 1) % 5; is.push(a, b, a + 5, b, b + 5, a + 5); } gs.setAttribute('position', this.aS); gs.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.aS.array.length), 3)); gs.setIndex(is);
        this.seil = new T.Mesh(gs, stoff(new T.MeshLambertMaterial({ color: 0x9a7448, side: T.DoubleSide }), { name: 'seil', defines: { GEL_SCHATTEN: '4.' } })); this.seil.frustumCulled = false; this.seil.castShadow = true; szene.add(this.seil);
        // harness: two broad belts around the worm with a row of rings, the ropes are tied to the front one
        const gb = new T.TorusGeometry(1, .055, 6, 44).scale(1, 1, 4.2), gr2 = new T.TorusGeometry(.10, .024, 6, 12), pb = [], nb = [], ib = []; const dazu = (q, w0) => { const o = pb.length / 3, a = q.attributes.position, b = q.attributes.normal, c0 = Math.cos(w0 || 0), s0 = Math.sin(w0 || 0); for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i) + (w0 === undefined ? 0 : 1.09); pb.push(x * c0 + y * s0, y * c0 - x * s0, a.getZ(i)); nb.push(b.getX(i) * c0 + b.getY(i) * s0, b.getY(i) * c0 - b.getX(i) * s0, b.getZ(i)); } for (const i of q.index.array) { ib.push(i + o); } }; dazu(gb); for (let i = -3; i <= 3; i++) { dazu(gr2, i * .38); }
        const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pb, 3)); gg.setAttribute('normal', new T.Float32BufferAttribute(nb, 3)); gg.setIndex(ib); this.gurt = new T.InstancedMesh(gg, stoff(new T.MeshLambertMaterial({ color: 0x6b3f22, side: T.DoubleSide }), { name: 'gurt', defines: { GEL_SCHATTEN: '4.' }, farbe: '{float r=length(vObj.xy),na=step(1.075,r);diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.6*rx4(vWelt.xz*.6).g),vec3(.85,.55,.20),na);}' }), 2); this.gurt.frustumCulled = false; this.gurt.castShadow = true; szene.add(this.gurt);
        this.hd = new Haende(szene, this.gruppe);
        // cloth state
        this.c = new Float32Array(NU * NV * 3); this.cv = new Float32Array(NU * NV * 3); this.kalt = true; Object.assign(this, { hock: .1, hockV: 0, seit: 0, vor: 0, t: Math.random() * 50, mat: new T.Matrix4(), rot: new T.Quaternion(), pos: V(), erst: true, haken: [V(), V()], vAlt: 0 }); this.setzeFarbe(farbe);
    }
    setzeFarbe(f, muster = 0) { this.farbe = f; this.uF.value.set(...FARBEN[f].umhang); this.uMu.value = muster; }
    zeige(an) { this.gruppe.visible = this.seil.visible = this.gurt.visible = an; this.hd.zeige(an); }
    // where the rider stands: a fixed fold of the worm's back
    basis(f, dt) {
        const k = f.k, r = RING * k.R, s = (Math.round(f.sitz / r) + .45) * r, a = k.ort(s, A6), px = a[0], py = a[1], pz = a[2], qx = a[3], qy = a[4], qz = a[5], b = k.ort(s - .8, B6), bx = b[0], by = b[1], bz = b[2], c = k.ort(s + .8, B6); v1.set(bx - c[0], by - c[1], bz - c[2]).normalize(); v2.set(qx, qy, qz); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); v3.crossVectors(v2, v1);
        m1.makeBasis(v2, v3, v4.copy(v1).negate()); q1.setFromRotationMatrix(m1); if (this.erst) { this.rot.copy(q1); this.erst = false; } else { this.rot.slerp(q1, 1 - Math.exp(-22 * dt)); } 
        // the neck is a little slimmer than the body (wurm.js)
        this.pos.set(px, py, pz).addScaledVector(v3, k.R * (1 - .07 * ss(.8, 2.2, s / k.R) * (1 - ss(4, 9, s / k.R))) * .985 - .05); this.s = s;
        // jumping on: from the sand in an arc to the saddle
        if (this.einstieg) { aufsprung(this, this.einstieg, A0.set(px, py, pz), A1.copy(v1), A2.copy(v2), A3.copy(v3), k.R); }
    }
    setze(f, dt) {
        if (dt > .1) { dt = .1; } this.t += dt; const t = this.t, vn = clamp(f.v / 75), luft = f.modus === 'luft', still = ss(5, 0, f.v), p = this.P, Q = this.Q; this.basis(f, dt);
        // knees: pushed down by landings and climbs, stretched in the air
        const ziel = luft ? (f.vy > 0 ? .05 : .16) : mix(.05, .20, vn) + (f.schubt ? .07 : 0) + clamp(f.steig || 0, -.3, .4) * .12, kraft = (ziel - this.hock) * 130 - this.hockV * 13 + f.stoss * 46 * (f.stoss > .1 ? 1 : 0) + Math.sin(t * 23) * vn * (luft ? 0 : 1.6); this.hockV += kraft * dt; this.hock = clamp(this.hock + this.hockV * dt, -.02, .46); const po = this.einstieg && this.einstieg.P; if (po) { this.hock = mix(this.hock, po.hock, po.w); this.hockV *= 1 - po.w; } const c = this.hock;
        this.seit += ((f.lenk * (.25 + .75 * ss(3, 28, f.v))) - this.seit) * Math.min(1, dt * 7); this.vor += ((.10 + .48 * vn + (f.schubt ? .16 : 0) - (luft ? .15 : 0)) - this.vor) * Math.min(1, dt * 5); if (po) { this.vor = mix(this.vor, po.vor, po.w); this.seit *= 1 - po.w; } const l = this.seit, vo = this.vor, at = Math.sin(t * 1.7) * .012 * (1 + still);
        // tricks: spin on the spot, or flying behind the ropes like a flag
        let sprung = 0, fahne = 0, dreh = 0; if (f.trick) { const u = f.trick.t; if (f.trick.art === 'wirbel') { dreh = ss(0, 1, u) * TAU; sprung = Math.sin(u * Math.PI) * .55; } else { fahne = ss(0, .22, u) * ss(1, .74, u); } }
        q2.setFromAxisAngle(Y, dreh); q1.setFromAxisAngle(X, -fahne * 1.35); q2.multiply(q1); const wx = v5.set(0, sprung + fahne * .55, fahne * .30);
        p[0].set(l * .16, .93 - c * .92 + at + (po ? po.hub * po.w : 0), .02 + c * .22); Q[0].setFromEuler(E.set(-vo * .25 - c * .35, l * .12, -l * .16)); 
        const kette = (i, von, e) => { Q[i].copy(Q[von]).multiply(q1.setFromEuler(e)); p[i].copy(BIND[i]).sub(BIND[von]).applyQuaternion(Q[von]).add(p[von]); };
        kette(1, 0, E.set(-vo * .35 - c * .35, 0, -l * .14)); kette(2, 1, E.set(-vo * .30 - c * .20 + at, -l * .10, -l * .14)); kette(3, 2, E.set(vo * .62 + c * .62 + still * .1 * Math.sin(t * .6), -l * .35 + still * .5 * Math.sin(t * .43), l * .26));
        kette(14, 0, E.set(-(.10 + .60 * vn + (luft ? clamp(-f.vy / 30, -.3, .5) : 0)) + .07 * Math.sin(t * (6 + vn * 14)) * (.3 + vn), .04 * Math.sin(t * 5.1), l * .20 + .05 * Math.sin(t * (5 + vn * 11) + 1)));
        const ruf = ss(0, .3, f.ruf - .3) * (f.ruf > .3 ? 1 : 0);
        for (const [o, u, ha, s] of [[4, 5, G.handL, -1], [6, 7, G.handR, 1]]) {
            p[o].copy(BIND[o]).sub(BIND[2]).applyQuaternion(Q[2]).add(p[2]); v1.set(ha[0] * (1 - .25 * vn) + l * .10, ha[1] - c * .72 - vo * .10 + .05 * s * l + .015 * Math.sin(t * 11 + s) * vn, ha[2] - vo * .16 + c * .06); if (s > 0 && ruf) { v1.lerp(v2.set(.34, 1.98 - c * .8, -.10), ruf); }
            if (po) { v1.lerp(po.hand[s < 0 ? 0 : 1], po.w); }
            this.glied(o, u, BIND[u], ha, v1, po ? v2.set(s * mix(.75, .22, po.w * po.arm), -.62, mix(.30, .95, po.w * po.arm)) : v2.set(s * .75, -.62, .30), Q[2]);
        }
        for (const [o, u, fu, kn, fb] of [[8, 9, 10, G.knieL, G.fussL], [11, 12, 13, G.knieR, G.fussR]]) {
            p[o].copy(BIND[o]).sub(BIND[0]).applyQuaternion(Q[0]).add(p[0]); v1.set(fb[0], fb[1], fb[2]); if (fahne) { v1.x *= 1 - fahne * .7; v1.y += fahne * (.05 + .10 * Math.sin(t * 9 + o)); v1.z += fahne * .1; } if (sprung) { v1.y += sprung * .35; v1.x *= .7; } if (po) { v1.lerp(po.fuss[o === 8 ? 0 : 1], po.w); } this.glied(o, u, BIND[u], fb, v1, v2.set(kn[0] * 2.2, 0, -.9), Q[0]); p[fu].copy(v1); Q[fu].identity(); if (po) { Q[fu].setFromAxisAngle(X, -po.kipp[o === 8 ? 0 : 1] * po.w); } if (fahne) { Q[fu].setFromAxisAngle(X, fahne * .9); }
        }
        for (let i = 0; i < 15; i++) { if (dreh || fahne) { v1.copy(p[i]).sub(v2.set(0, .9, 0)).applyQuaternion(q3.setFromAxisAngle(Y, dreh).multiply(q2.setFromAxisAngle(X, -fahne * 1.35))).add(v2); p[i].copy(v1).add(wx); Q[i].premultiply(q3); } this.K[i].compose(p[i], Q[i], EINS).multiply(m1.makeTranslation(-BIND[i].x, -BIND[i].y, -BIND[i].z)); }
        this.stoffSchritt(po ? Object.assign(Object.create(f), { v: mix(f.v, po.v, po.w), lenk: 0 }) : f, dt, po ? vn * (1 - po.w) : vn); this.mat.compose(this.pos, this.rot, v1.setScalar(this.gr = GROSS + .055 * (f.m.R - 1.4))); this.gruppe.matrix.copy(this.mat); this.gruppe.matrixWorldNeedsUpdate = true; this.seile(f);
    }
    // two-bone IK: joint o and u, end moved to ziel (clamped to reach), pol = where the middle joint points
    glied(o, u, bu, be, ziel, pol, Qe) {
        const p = this.P, a = p[o], ba = BIND[o], l1 = ba.distanceTo(bu), bx = v4.set(...be), l2 = bu.distanceTo(bx); let d = ziel.distanceTo(a); const mx = (l1 + l2) * .995; if (d > mx) { ziel.sub(a).multiplyScalar(mx / d).add(a); d = mx; } const n = v3.copy(ziel).sub(a).divideScalar(d || 1), x = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); pol.addScaledVector(n, -pol.dot(n)).normalize(); p[u].copy(a).addScaledVector(n, x).addScaledVector(pol, h);
        w1.copy(bu).sub(ba).normalize().applyQuaternion(Qe); w2.copy(p[u]).sub(a).normalize(); this.Q[o].setFromUnitVectors(w1, w2).multiply(Qe); w1.copy(bx).sub(bu).normalize().applyQuaternion(this.Q[o]); w2.copy(ziel).sub(p[u]).normalize(); this.Q[u].setFromUnitVectors(w1, w2).multiply(this.Q[o]);
    }
    // cloth in the rider's own frame: gravity and head wind are turned into it, so any speed stays stable
    stoffSchritt(f, dt, vn) {
        const c = this.c, w = this.cv, P2 = this.P[2], Q2 = this.Q[2], n = Math.max(1, Math.min(3, Math.round(dt * 60))), h = Math.min(1 / 45, dt / n), L = 1.78 / (NV - 1); q1.copy(this.rot).invert(); const gr = v1.set(0, -9.5, 0).applyQuaternion(q1), gx = gr.x, gy = gr.y, gz = gr.z, luft = f.modus === 'luft'; const wv = v2.set(-f.lenk * f.v * .10, luft ? -f.vy * .55 : 0, 0).applyQuaternion(q1), v = 1.1 + Math.min(12.5, f.v * .27), wx = clamp(-f.lenk * f.v * .22, -7, 7), wy = 1.5 * vn + clamp(luft ? -f.vy * .5 : 0, -9, 12) + wv.y * 0, k = 3.6, gl = f.gleit || 0, bo0 = f.boe || 0, wq = v1.clone().set((f.wx || 0) * bo0 * 9, 0, (f.wz || 0) * bo0 * 9).applyQuaternion(q1);
        for (let it = 0; it < n; it++) {
            const t = this.t + it * h; for (let i = 0; i < NU; i++) { const u = i / (NU - 1) * 2 - 1; v3.set(.205 * u, 1.505 - .035 * u * u, .085 + .070 * (1 - u * u)).sub(BIND[2]).applyQuaternion(Q2).add(P2); const o = i * 3; c[o] = v3.x; c[o + 1] = v3.y; c[o + 2] = v3.z; if (this.kalt) { for (let j = 1; j < NV; j++) { const q = (j * NU + i) * 3; c[q] = v3.x * (1 + j * .06); c[q + 1] = v3.y - j * L * .5; c[q + 2] = v3.z + j * L * .85; } } } this.kalt = false;
            for (let j = 1; j < NV; j++) for (let i = 0; i < NU; i++) {
                const o = (j * NU + i) * 3, s = j / NV, ph = t * (5 + v * .75) - j * .72, bo = (2.5 + v * 4.6) * s, tw = (i / (NU - 1) - .5) * vn * 46 * ss(.05, .6, s) * (1 + .5 * Math.sin(t * 1.3)), bx = Math.sin(ph + i * .22) * bo * .40 - Math.abs(tw) * .25 + (noise(t * 3 + i * .3, j * .3, 5) - .5) * v * 1.5, by = Math.cos(ph * .83 + i * .30) * bo + tw + (noise(t * 2.6 + 9, j * .25 + i * .2, 1) - .5) * v * 1.4;
                const sp = gl * (i / (NU - 1) * 2 - 1) * ss(0, .5, s); w[o] = (w[o] + (gx + (wx + wq.x - w[o]) * k + bx * (1 - .5 * gl) + sp * 95) * h) * .985; w[o + 1] = (w[o + 1] + (gy * (1 - .7 * gl) + (wy + gl * 2.5 - w[o + 1]) * k + by * (1 - .6 * gl)) * h) * .985; w[o + 2] = (w[o + 2] + (gz + (v + wq.z - w[o + 2]) * k) * h) * .985; X3[o] = c[o]; X3[o + 1] = c[o + 1]; X3[o + 2] = c[o + 2]; c[o] += w[o] * h; c[o + 1] += w[o + 1] * h; c[o + 2] += w[o + 2] * h;
            }
            for (let r = 0; r < wahl.tuch; r++) {
                for (let j = 1; j < NV; j++) for (let i = 0; i < NU; i++) { const o = (j * NU + i) * 3, q = .052 + (.036 + .055 * gl) * ss(0, .5, j / NV); this.zug(o, o - NU * 3, L, j === 1); if (i) { this.zug(o, o - 3, q, false); this.zug(o, o - NU * 3 - 3, Math.hypot(L, q), j === 1); } if (j > 1) { this.zug(o, o - NU * 6, L * 1.93, j === 2, .25); } }
                // keep it off the back, the legs and the worm
                for (let j = 1; j < NV; j++) for (let i = 0; i < NU; i++) { const o = (j * NU + i) * 3, y = c[o + 1]; if (y < 1.6 && y > .1) { const a = clamp((y - .5) / .95), mx = mix(0, P2.x, a), mz = mix(.06, P2.z + .01, a), rr = y > .98 ? .205 : mix(.33, .22, clamp(y - .3)), dx = c[o] - mx, dz = c[o + 2] - mz, d = Math.hypot(dx, dz * 1.12); if (d < rr && d > .001) { c[o] = mx + dx / d * rr; c[o + 2] = mz + dz / d * rr; } } if (c[o + 1] < .05) { c[o + 1] = .05; } }
            }
            const g = 1 / h; for (let o = NU * 3; o < c.length; o++) { w[o] = clamp((c[o] - X3[o]) * g, -30, 30); }
        }
        // smooth drawing grid (Catmull-Rom both ways) and normals
        const p = this.aP.array, N = this.aN.array, z = ZW; for (let j = 0; j < NV; j++) for (let i = 0; i < FU; i++) { const u = i / (FU - 1) * (NU - 1), a = Math.min(NU - 2, u | 0); CR(u - a); const o = (j * FU + i) * 3; for (let k = 0; k < 3; k++) { z[o + k] = c[(j * NU + Math.max(0, a - 1)) * 3 + k] * W[0] + c[(j * NU + a) * 3 + k] * W[1] + c[(j * NU + a + 1) * 3 + k] * W[2] + c[(j * NU + Math.min(NU - 1, a + 2)) * 3 + k] * W[3]; } }
        for (let j = 0; j < FV; j++) { const u = j / (FV - 1) * (NV - 1), a = Math.min(NV - 2, u | 0); CR(u - a); const a0 = Math.max(0, a - 1) * FU, a1 = a * FU, a2 = (a + 1) * FU, a3 = Math.min(NV - 1, a + 2) * FU; for (let i = 0; i < FU; i++) { const o = (j * FU + i) * 3; for (let k = 0; k < 3; k++) { p[o + k] = z[(a0 + i) * 3 + k] * W[0] + z[(a1 + i) * 3 + k] * W[1] + z[(a2 + i) * 3 + k] * W[2] + z[(a3 + i) * 3 + k] * W[3]; } } }
        for (let j = 0; j < FV; j++) for (let i = 0; i < FU; i++) { const o = (j * FU + i) * 3, a = i ? o - 3 : o, b = i < FU - 1 ? o + 3 : o, d = j ? o - FU * 3 : o, e = j < FV - 1 ? o + FU * 3 : o, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[e] - p[d], by = p[e + 1] - p[d + 1], bz = p[e + 2] - p[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, q = ax * by - ay * bx, l = Math.hypot(x, y, q) || 1; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = q / l; }
        this.aP.needsUpdate = this.aN.needsUpdate = true;
    }
    zug(a, b, l, fest, st = .5) { const c = this.c, x = c[a] - c[b], y = c[a + 1] - c[b + 1], z = c[a + 2] - c[b + 2], d = Math.hypot(x, y, z) || 1e-5, s = (d - l) / d * (st < .5 && d > l ? 0 : st); if (fest) { const q = s * 2; c[a] -= x * q; c[a + 1] -= y * q; c[a + 2] -= z * q; } else { c[a] -= x * s; c[a + 1] -= y * s; c[a + 2] -= z * s; c[b] += x * s; c[b + 1] += y * s; c[b + 2] += z * s; } }
    seile(f) {
        for (let i = 0; i < 2; i++) { const k0 = f.k, sg = i ? this.s + 1.5 + k0.R * .5 : Math.max(.2, this.s - 3.2 - k0.R * 1.3); k0.ort(Math.max(0, sg - .4), A6); k0.ort(sg + .4, B6); v1.set(A6[0] - B6[0], A6[1] - B6[1], A6[2] - B6[2]).normalize(); v2.set(A6[3], A6[4], A6[5]).addScaledVector(v1, -v2.dot(v1)).normalize(); v3.crossVectors(v2, v1); m1.makeBasis(v2, v3, v4.copy(v1).negate()).scale(v5.setScalar(k0.R * 1.05)).setPosition((A6[0] + B6[0]) / 2, (A6[1] + B6[1]) / 2, (A6[2] + B6[2]) / 2); this.gurt.setMatrixAt(i, m1); } this.gurt.instanceMatrix.needsUpdate = true;
        const k = f.k, a = this.aS.array, N = this.seil.geometry.attributes.normal.array; let o = 0; const s = Math.max(.2, this.s - 3.2 - k.R * 1.3);
        for (let h = 0; h < 2; h++) {
            const sg = h ? 1 : -1; k.ort(s, A6); k.ort(s + .5, B6); v1.set(A6[0] - B6[0], A6[1] - B6[1], A6[2] - B6[2]).normalize(); v2.set(A6[3], A6[4], A6[5]); v3.crossVectors(v2, v1); const w = .38 * sg, e = this.haken[h].set(A6[0], A6[1], A6[2]).addScaledVector(v2, Math.sin(w) * k.R * 1.17).addScaledVector(v3, Math.cos(w) * k.R * 1.17);
            if (this.einstieg) { const H0 = w2.copy(w1.set(...(h ? G.handR : G.handL)).applyMatrix4(this.K[h ? 7 : 5])).applyMatrix4(this.mat); e.lerpVectors(H0, e, this.einstieg.wurf); e.y += Math.sin(this.einstieg.wurf * Math.PI) * 2.2; } const i = h ? 7 : 5, H = v4.copy(h ? w1.set(...G.handR) : w1.set(...G.handL)).applyMatrix4(this.K[i]).applyMatrix4(this.mat), l = H.distanceTo(e), dh = Math.max(0, .22 - f.v * .004) * l * .35; v5.copy(e).sub(H).normalize(); w1.crossVectors(v5, Y).normalize(); w2.crossVectors(w1, v5);
            for (let j = 0; j <= this.sg; j++) { const u = j / this.sg, y = -4 * u * (1 - u) * dh + Math.sin(this.t * 31 + u * 9) * .010 * clamp(f.v / 40) * Math.sin(u * 3.14), r = j === this.sg ? .055 : .021 * GROSS; for (let q = 0; q < 5; q++) { const c = Math.cos(q / 5 * TAU), d = Math.sin(q / 5 * TAU); N[o] = w1.x * c + w2.x * d; N[o + 1] = w1.y * c + w2.y * d; N[o + 2] = w1.z * c + w2.z * d; a[o] = H.x + (e.x - H.x) * u + N[o] * r; a[o + 1] = H.y + (e.y - H.y) * u + y + N[o + 1] * r; a[o + 2] = H.z + (e.z - H.z) * u + N[o + 2] * r; o += 3; } }
        } this.hd.setze(this.K, this.einstieg ? this.einstieg.wurf : undefined, this.haken, this.mat, this.gr); this.aS.needsUpdate = true; this.seil.geometry.attributes.normal.needsUpdate = true;
    }
}
const A0 = V(), A1 = V(), A2 = V(), A3 = V(), A6 = [0, 0, 0, 0, 0, 0], B6 = [0, 0, 0, 0, 0, 0], E = new T.Euler(0, 0, 0, 'YXZ'), q3 = new T.Quaternion(), w1 = V(), w2 = V(), X3 = new Float32Array(NU * NV * 3), ZW = new Float32Array(FU * NV * 3), W = [0, 0, 0, 0];
function CR(f) { const g = f * f, h = g * f; W[0] = .5 * (-h + 2 * g - f); W[1] = .5 * (3 * h - 5 * g + 2); W[2] = .5 * (-3 * h + 4 * g + f); W[3] = .5 * (h - g); }
