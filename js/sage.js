// sage.js - our own legend: seven stone harps have fallen silent, each wakes to another way of riding. When all of them sing, the sky ray
// rises out of the crater, a being of sand and light; from then on it circles over the desert every night.
import * as T from '../lib/three.module.js';
import { U, DUNST, RAUSCH } from './licht.js';
import { M } from './modelle.js';
import { Haufen } from './haufen.js';
import { hoehe, oben } from './gelaende.js';
import { ort } from './orte-daten.js';
import { bauKoerper, abstand, rampeBei } from './welt-koerper.js';
import { len, ss, clamp, mix, TAU } from './mathe.js';
import { hoere, melde } from './ereignis.js';
import { D, sichere } from './stand.js';

// art = how it wants to be ridden; zeichen/hin = hint while close; spruch = one line when it wakes
export const HARFEN = [
    { name: 'Harfe des Aufbruchs', x: 170, z: 880, w: .2, art: 'durch', zeichen: 'lenk', hin: 'Reite durch die Saiten', spruch: 'Wer losreitet, weckt den ersten Ton.' },
    { name: 'Harfe der Tiefe', x: -540, z: 690, w: 1.1, art: 'tief', zeichen: 'tauch', hin: 'Tauche unter ihr hindurch', spruch: 'Unter dem Sand ist es nie ganz still.' },
    { name: 'Harfe des Himmels', x: 1010, z: 440, w: -.7, art: 'luft', zeichen: 'los', hin: 'Spring durch die Saiten', spruch: 'Für einen Atemzug gehört dir der Himmel.' },
    { name: 'Harfe der Rufe', x: 40, z: -330, w: .1, art: 'ruf', zeichen: 'ruf', hin: 'Ruf sie!', spruch: 'Sie hat nur auf eine Antwort gewartet.' },
    { name: 'Harfe des Flusses', x: -980, z: -400, w: .9, art: 'fluss', zeichen: 'schub', hin: 'Fülle den türkisen Bogen, dann hindurch', spruch: 'Nicht schneller. Leichter.' },
    { name: 'Harfe des Windes', x: 830, z: -650, w: -.5, art: 'gleit', zeichen: 'schub', hin: 'Gleite durch die Saiten', spruch: 'Der Wind trägt, wer sich tragen lässt.' },
    { name: 'Harfe der Wellen', x: -610, z: -1130, w: .4, art: 'delfin', zeichen: 'los', hin: 'Zwei Delfinsprünge, ganz nah', spruch: 'Auch Sand kann ein Meer sein.' }
];
const HO = 36, breite = h => 14 + 6 * Math.sin(clamp(h / HO) * Math.PI * .82), dick = h => 3.4 * (1 - .72 * clamp(h / HO)) + .25;

// two horns of layered stone, twisted a little, with grooves where the strings are tied
function hornGeo(ni, nj) {
    const p = [], n = [], c = [], ix = []; for (const s of [-1, 1]) { const o = p.length / 3; for (let j = 0; j <= nj; j++) { const h = j / nj * HO, y = h - 3, x = s * breite(h), r = dick(h) * (1 + .10 * Math.sin(h * 2.1) + .05 * Math.sin(h * 5.3)); for (let i = 0; i <= ni; i++) { const a = i / ni * TAU + h * .045 * s, k = 1 + .13 * Math.cos(a * 5), cx = Math.cos(a), cz = Math.sin(a); p.push(x + cx * r * k, y, cz * r * k * 1.25); n.push(cx, .12, cz); const f = .56 + .16 * Math.sin(h * 1.7) + .12 * Math.cos(a * 5); c.push(f, f * .95, f * .9, 1); } }
        for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = o + j * (ni + 1) + i, b = a + ni + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
export const wach = () => Object.keys(D.sage).filter(k => k !== 'fertig').length;

// ---------- where the sky ray is: a pure function of world time ----------
const KR = ort('krater'); const bahn = (t, aus) => { const a = t * .021; aus[0] = Math.sin(a) * 980 + Math.sin(a * 2.3) * 260; aus[1] = 175 + 45 * Math.sin(t * .09); aus[2] = Math.cos(a) * 980 + Math.cos(a * 1.7) * 220; return aus; };
const aufstieg = (t, aus) => { const u = ss(3, 26, t), a = t * .27, r = 8 + 105 * ss(3, 12, t); aus[0] = KR.x + Math.sin(a) * r; aus[1] = -45 + 78 * ss(2.5, 8, t) + 110 * u * u; aus[2] = KR.z + Math.cos(a) * r; return aus; };

export function baue(S) {
    const s = S.szene, B = S.bild, m4 = new T.Matrix4(), q = new T.Quaternion(), YA = new T.Vector3(0, 1, 0), v = new T.Vector3(), g3 = new T.Vector3(1, 1, 1); let fin = null, nr = -1;
    // free sand near the wanted place
    for (const h of HARFEN) { const x0 = h.x, z0 = h.z; for (let i = 0; i < 90; i++) { const a = i * 2.4, r = Math.sqrt(i) * 13, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, y = hoehe(x, z); if (abstand(x, y + 5, z) > 42 && oben(x, z) < y + 3 && !rampeBei(x, z) && Math.abs(hoehe(x + 16, z) - hoehe(x - 16, z)) < 7) { h.x = x; h.z = z; break; } } h.y = Math.min(hoehe(h.x + Math.cos(h.w) * 15, h.z - Math.sin(h.w) * 15), hoehe(h.x - Math.cos(h.w) * 15, h.z + Math.sin(h.w) * 15)); h.zupf = -99; h.alt = null; }
    M.harfe = [hornGeo(20, 40), hornGeo(12, 20), hornGeo(7, 9)]; new Haufen(s, 'harfe', S.stoffe.fels, HARFEN.map(h => ({ x: h.x, y: h.y, z: h.z, ry: h.w })), { r: 24, nah: 5, mittel: 14 });
    for (const h of HARFEN) { const c = Math.cos(h.w), si = Math.sin(h.w); bauKoerper({ x: h.x, z: h.z, r: 26, d: (x, y, z) => { const dx = x - h.x, dz = z - h.z, l = dx * c - dz * si, t = dx * si + dz * c, u = clamp(y - h.y + 3, 0, HO), e = y - h.y + 3 - u; return Math.hypot(Math.abs(l) - breite(u), t, e) - dick(u) * 1.1; } }); }
    // ---------- strings of light: seven per harp, plucked when somebody rides through ----------
    const NS = 7, n = HARFEN.length * NS, g = new T.InstancedBufferGeometry(), p = [], ix = [], a1 = new Float32Array(n * 4), a2 = new Float32Array(n * 4); for (let i = 0; i <= 28; i++) { p.push(i / 14 - 1, -1, 0, i / 14 - 1, 1, 0); if (i < 28) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } HARFEN.forEach((h, i) => { for (let k = 0; k < NS; k++) { a1.set([h.x, h.y + 4.5 + k * 3.9, h.z, h.w], (i * NS + k) * 4); a2.set([breite(7.5 + k * 3.9), k, 0, -99], (i * NS + k) * 4); } }); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.setAttribute('aA', new T.InstancedBufferAttribute(a1, 4)); const aB = new T.InstancedBufferAttribute(a2, 4); aB.setUsage(T.DynamicDrawUsage); g.setAttribute('aB', aB); g.instanceCount = n;
    const sa = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { ...U }, vertexShader: `attribute vec4 aA,aB;uniform float uZeit;varying vec2 q;varying vec3 c;varying float a;void main(){float t=max(uZeit-aB.w,0.),x=position.x,am=aB.z*.10+2.3*exp(-t*.75);float y=-(1.-x*x)*.9+am*sin((x*.5+.5)*3.14159*(1.+mod(aB.y,3.)))*sin(uZeit*(9.+aB.y*2.3));
            vec3 w=vec3(aA.x+cos(aA.w)*x*aB.x,aA.y+y,aA.z-sin(aA.w)*x*aB.x);vec4 m=viewMatrix*vec4(w,1.);float d=-m.z;m.y+=position.y*(.16+.12*exp(-t))*(1.+d*.007);q=position.xy;c=mix(vec3(.30,.42,.60)*.35,mix(vec3(1.7,.85,.30),vec3(.45,1.2,1.7),aB.y/6.),aB.z)*(1.+1.6*exp(-t*1.2));a=smoothstep(1300.,700.,d)*smoothstep(3.,16.,d);gl_Position=projectionMatrix*m;}`,
        fragmentShader: 'varying vec2 q;varying vec3 c;varying float a;uniform float uZeit;void main(){float b=1.-abs(q.y);b=b*b*.6+smoothstep(.72,.95,b);gl_FragColor=vec4(c*b*a*(.75+.25*sin(q.x*9.-uZeit*3.)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); sa.frustumCulled = false; sa.renderOrder = 15; s.add(sa);
    const zeige = () => { HARFEN.forEach((h, i) => { for (let k = 0; k < NS; k++) { const o = (i * NS + k) * 4; a2[o + 2] = D.sage[i] ? 1 : 0; a2[o + 3] = h.zupf + k * .07; } }); aB.needsUpdate = true; }; zeige(); let stand0 = '';
    // ---------- the sky ray: one sheet, everything else is done in the shader ----------
    const NX = 64, NZ = 40, rp = [], rx = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { rp.push(i / NX * 2 - 1, j / NZ, 0); if (i < NX && j < NZ) { const a = j * (NX + 1) + i; rx.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2); } } const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setIndex(rx); const uR = { uAn: { value: 0 }, uM: { value: new T.Matrix4() } };
    const ray = new T.Mesh(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, ...uR }, vertexShader: `uniform mat4 uM;uniform float uZeit;varying vec3 vW,vN;varying vec2 q;varying float vD;
            vec3 form(vec2 u){float x=u.x,ax=abs(x),v=u.y;float vo=-34.*pow(1.-ax,.7)*(1.-.35*exp(-ax*ax*90.))+26.*ax*ax,hi=20.+30.*pow(1.-ax,2.2)-14.*ax;float z=mix(vo,hi,v);z+=130.*exp(-ax*ax*900.)*smoothstep(.80,1.,v);float sw=sin(uZeit*.95-ax*2.1-v*.8);float y=sw*pow(ax,1.35)*38.+ax*ax*10.+7.*exp(-ax*ax*26.)*sin(v*3.14159)+3.*sin(uZeit*1.6-z*.05)*smoothstep(.6,1.,v);return vec3(x*118.*(1.-.10*abs(sw)*ax),y,z);}
            void main(){vec2 u=position.xy;vec3 a=form(u),b=form(u+vec2(.015,0.))-a,c=form(u+vec2(0.,.02))-a;vN=normalize(mat3(uM)*cross(c,b));vec4 w=uM*vec4(a,1.);vW=w.xyz;q=u;vD=length(vW-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `uniform float uAn,uNacht,uZeit;varying vec3 vW,vN;varying vec2 q;varying float vD;${RAUSCH}${DUNST}
            void main(){vec3 bl=normalize(vW-cameraPosition),n=normalize(vN);float ax=abs(q.x),fr=pow(1.-abs(dot(bl,n)),2.);vec2 p=vec2(ax*3.2,q.y*1.9);float a=rx(p*.23+.1),b=rx4(p*.61+.3).g;float ader=smoothstep(.055,.0,abs(a-b)),rippe=pow(.5+.5*cos(q.y*52.-ax*20.),14.)*smoothstep(1.,.3,ax);vec2 z=floor(vec2(ax*26.,q.y*15.)),f=fract(vec2(ax*26.,q.y*15.))-.5;float h=fract(sin(dot(z,vec2(12.9,78.2)))*43758.5);float st=smoothstep(.30*h,.0,length(f))*step(.72,h)*(.5+.5*sin(uZeit*2.+h*40.));
              float lauf=.35+.65*pow(.5+.5*sin(uZeit*1.5-ax*6.-q.y*2.),2.);float ko=rx4(p*1.7+uZeit*.03).b;float rand=smoothstep(0.,.05,min(q.y,1.-q.y))*smoothstep(1.,.93,ax);
              vec3 li=mix(vec3(.25,1.05,1.5),vec3(1.6,.70,.25),smoothstep(.15,.9,ax));vec3 c=mix(vec3(.07,.06,.12),vec3(.46,.29,.18),1.-uNacht)*(.45+.8*ko);c+=li*(ader*2.3+rippe*.9+fr*.9)*lauf+vec3(1.3,1.25,1.1)*st*1.4;float al=clamp(.72+.25*fr+.2*ader,0.,1.)*rand*uAn;c=mix(c,dunst(bl),clamp(1.-exp(-vD*.00055),0.,.75));gl_FragColor=vec4(c,1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
              gl_FragColor=vec4(gl_FragColor.rgb*al,al*.86);}` })); ray.frustumCulled = false; ray.renderOrder = 13; ray.visible = false; s.add(ray); const O = [0, 0, 0], O2 = [0, 0, 0], e1 = new T.Euler(0, 0, 0, 'YXZ'); S.rochen = { an: 0, x: 0, y: 0, z: 0 };

    // ---------- waking ----------
    const wecke = i => {
        const h = HARFEN[i], f = S.ich.f; if (D.sage[i] || !S.laeuft) { return; } D.sage[i] = 1; h.zupf = S.zeit; stand0 = ''; B.welle(h.x, h.z, 2.6, 34); for (let k = 0; k < 7; k++) { B.glanz(h.x + Math.cos(h.w) * (k - 3) * 4, h.y + 6 + k * 3, h.z - Math.sin(h.w) * (k - 3) * 4, ...(k % 2 ? [1.8, .9, .3] : [.4, 1.4, 1.9]), 14, 1.6); }
        f.plus(.3); f.schub = 1; S.gibGlimmer(25, h.x, h.y + 10, h.z); melde('stimme', { nr: i, name: h.name, spruch: h.spruch, zahl: wach(), x: h.x, y: h.y + 14, z: h.z }); sichere();
    };
    const zupf = h => { if (S.zeit - h.zupf > 1.5) { h.zupf = S.zeit; stand0 = ''; melde('saite', { nr: HARFEN.indexOf(h), x: h.x, y: h.y + 12, z: h.z }); } };
    hoere('ruf', d => { if (d.wer !== S.ich.f) { return; } HARFEN.forEach((h, i) => { if (len(h.x - d.x, h.z - d.z) < 75) { zupf(h); if (h.art === 'ruf') { wecke(i); } } }); });
    hoere('landung', d => { if (d.wer !== S.ich.f || !(d.delfin >= 2)) { return; } HARFEN.forEach((h, i) => { if (h.art === 'delfin' && len(h.x - d.x, h.z - d.z) < 130) { wecke(i); } }); });
    // rider in front, the giant behind him
    const za = new T.Vector3(), zb = new T.Vector3(); let zn = 0; const schau = (k, dt) => { const f = S.ich.f, r = S.ich.r.pos, o = S.rochen, y0 = hoehe(KR.x, KR.z), ox = fin && fin.t > 4 ? o.x : KR.x, oy = fin && fin.t > 4 ? o.y : y0 + 6, oz = fin && fin.t > 4 ? o.z : KR.z, l = len(ox - r.x, oz - r.z) || 1, w = 12 + f.m.R * 4.6, x = r.x - (ox - r.x) / l * w + (oz - r.z) / l * 5, z = r.z - (oz - r.z) / l * w - (ox - r.x) / l * 5, u = fin && fin.t < 2.7 ? 1 : 1 - Math.exp(-3 * dt); za.set(x, Math.max(hoehe(x, z) + 2.2, r.y + 1.2 + f.m.R * .3), z); zb.set(mix(r.x, ox, .45), mix(r.y + 2, oy, .52), mix(r.z, oz, .45)); if (S.zeit - zn > .5) { k.position.copy(za); schau.z = zb.clone(); } zn = S.zeit; k.position.lerp(za, u); { const K6 = [0, 0, 0, 0, 0, 0], R = f.m.R; let hy = hoehe(k.position.x, k.position.z) + 1.6; for (let l2 = 0; l2 < f.k.L; l2 += R) { f.k.ort(l2, K6); const e = len(k.position.x - K6[0], k.position.z - K6[2]); if (e < R * 3.4) { hy = Math.max(hy, K6[1] + R * 1.9 * ss(R * 3.4, R * 1.6, e) + 1.2); } } k.position.y = Math.max(k.position.y, mix(k.position.y, hy, .35), hoehe(k.position.x, k.position.z) + 1.6); if (k.position.y < hy) { k.position.y += (hy - k.position.y) * Math.min(1, dt * 8); } } schau.z.lerp(zb, u); k.up.set(0, 1, 0); k.fov = 66; k.lookAt(schau.z); k.updateProjectionMatrix(); k.updateMatrixWorld(); };
    S.sage = { wach, wecke, finale: () => { fin = { t: 0, da: false }; }, get lauf() { return fin; } };
    S.teile.push({ schritt(dt) {
        if (!S.laeuft) { return; } const f = S.ich.f, R = f.m.R; S.sageHin = null;
        HARFEN.forEach((h, i) => {
            const dx = f.x - h.x, dz = f.z - h.z, d = len(dx, dz); if (d > 230) { h.alt = null; return; } const c = Math.cos(h.w), si = Math.sin(h.w), l = dx * c - dz * si, t = dx * si + dz * c; if (!D.sage[i] && d < 190) { S.sageHin = h; }
            if (h.alt !== null && h.alt < 0 !== t < 0 && Math.abs(l) < 15 && Math.abs(t) < 12) { zupf(h); const luft = f.modus === 'luft' && f.y > hoehe(f.x, f.z) + 3; if (h.art === 'durch' || h.art === 'tief' && f.modus === 'boden' && f.tief > R * .9 || h.art === 'luft' && luft || h.art === 'fluss' && f.fluss > .5 || h.art === 'gleit' && luft && f.gleit > .4) { wecke(i); } } h.alt = t;
        });
        // all awake: the crater calls
        if (!fin && wach() === 7 && !D.sage.fertig && len(KR.x - f.x, KR.z - f.z) < 95) { S.sage.finale(); melde('finale', { phase: 'beginn', x: KR.x, z: KR.z }); }
        if (fin) { fin.t += dt; if (fin.t < 7) { S.kam.stoss = Math.max(S.kam.stoss, .45 * ss(0, 2, fin.t) * ss(7, 5, fin.t)); } if (fin.t > 3.6 && !fin.da) { fin.da = true; B.krone(KR.x, hoehe(KR.x, KR.z), KR.z, 26, 1.3); B.welle(KR.x, KR.z, 4.5, 46); melde('finale', { phase: 'steigt', x: KR.x, y: 20, z: KR.z }); } S.himmel.finster = .92 * ss(0, 3.5, fin.t) * ss(30, 25, fin.t); if (fin.t > 2.6 && fin.t < 16 && !S.kameraFrei && !fin.kam) { fin.kam = true; S.kameraFrei = schau; } if (fin.t >= 16 && S.kameraFrei === schau) { S.kameraFrei = null; S.kam.erst = true; } if (fin.t > 30) { D.sage.fertig = 1; fin = null; S.himmel.finster = 0; S.gibGlimmer(150, f.x, f.y, f.z); melde('finale', { phase: 'ende' }); sichere(); } }
    }, bild(dt, zeit, kam) {
        const j = Object.keys(D.sage).join() + HARFEN.map(h => h.zupf).join(); if (j !== stand0) { stand0 = j; zeige(); }
        // the ray: finale, later every night
        const an = fin ? ss(3, 5, fin.t) * ss(30, 27, fin.t) : D.sage.fertig ? U.uNacht.value * (1 - U.uSturm.value) : 0; ray.visible = an > .01; S.rochen.an = an; if (!ray.visible) { return; }
        const F = fin ? aufstieg : bahn, t = fin ? fin.t : zeit; F(t, O); F(t + .6, O2); const dx = O2[0] - O[0], dy = O2[1] - O[1], dz = O2[2] - O[2], w = Math.atan2(-dx, -dz), kl = Math.atan2(dy, len(dx, dz)); e1.set(clamp(kl, -.6, .6), w, fin ? .38 : .12 * Math.sin(t * .13)); const gr = fin ? mix(.45, 1, ss(3, 12, t)) : 1.15; uR.uAn.value = an; uR.uM.value.copy(m4.compose(v.set(O[0], O[1] + (fin ? hoehe(KR.x, KR.z) : 0), O[2]), q.setFromEuler(e1), g3.setScalar(gr))); if (fin) { const u = 1 - Math.exp(-.5 * dt); fin.ox = (fin.ox || 0) + ((S.ich.f.x - KR.x) * ss(6, 12, t) - (fin.ox || 0)) * u; fin.oz = (fin.oz || 0) + ((S.ich.f.z - KR.z) * ss(6, 12, t) - (fin.oz || 0)) * u; v.x += fin.ox; v.z += fin.oz; uR.uM.value.setPosition(v.x, v.y, v.z); } Object.assign(S.rochen, { x: v.x, y: v.y, z: v.z });
        // sand trickles off the wings
        if (len(v.x - kam.position.x, v.z - kam.position.z) < 520) { let k = dt * S.teilchen.menge * (fin ? 90 : 26); k = (k | 0) + (Math.random() < k % 1 ? 1 : 0); while (k-- > 0) { const l = (Math.random() * 2 - 1) * 105 * gr, x = v.x + Math.cos(w) * l, z = v.z - Math.sin(w) * l; if (Math.random() < .5) { S.teilchen.sand(x, v.y - 3, z, dx * .5, -3, dz * .5, 1.2, 6, 2.6, .8, .20); } else { B.glanz(x, v.y - 4, z, .4, 1.2, 1.7, 1, 1.4); } } } void YA; void nr;
    } });
}
