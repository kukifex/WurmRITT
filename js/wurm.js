// wurm.js - worms of every size (8 to over 400 m): one geometry, bent in the vertex shader along the trail of the head.
// A group of worms is one draw call; every worm owns two rows of a data texture (way points, sideways vectors).
import * as T from '../lib/three.module.js';
import { U, stoff, malen, DUNST, RAUSCH } from './licht.js';
import { clamp, ss, mix, noise, fbm, hash, len, TAU } from './mathe.js';

export const RING = .46, PUNKTE = 132;                        // ring length in radii; way points per worm (two ahead of the head)

// ---------- skin: rg = relief, b = height, a = dark folds; 8 rings, once around ----------
const HAUT = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){return n3(p)*.5+n3(p*2.03+7.)*.25+n3(p*4.1+3.)*.125+n3(p*8.3+1.)*.0625;}
vec2 haut(vec2 uv){float a=uv.x*6.2831853,ca=cos(a),sa=sin(a);float st=uv.y*8.+.16*n3(vec3(ca*2.5+7.,sa*2.5,3.))+.08*(n3(vec3(ca*7.,sa*7.,9.))-.5);float k=mod(floor(st),8.),f=fract(st);
  float falz=smoothstep(0.,.17,f)*(1.-smoothstep(.88,1.,f));float ri=.5+.5*cos(a*26.+2.2*n3(vec3(k*3.1,ca*3.,sa*3.)));float z=min(f,1.-f)*2.;
  float gr=f3(vec3(ca*2.6+k*3.1,sa*2.6,f*1.2))-.47,fe=f3(vec3(ca*11.+k*5.,sa*11.,f*4.5))-.47,ko=f3(vec3(ca*34.,sa*34.,f*13.+k*7.))-.47;
  float h=falz*(1.05-.42*f)*.78+.42*gr*falz+falz*(.085*ri+.05*sin(f*24.)*.6)+fe*.26*falz+ko*.10;return vec2(h,(.13+.87*falz)*(.78+.22*ri)*(.92+.5*fe));}
void main(){vec2 e=vec2(1./1024.,0.),g=vec2(0.,1./512.);vec2 h=haut(vUv);gl_FragColor=vec4(clamp(.5+(h.x-haut(vUv+e.xy).x)*2.6,0.,1.),clamp(.5+(h.x-haut(vUv+g).x)*2.6,0.,1.),clamp(h.x,0.,1.),clamp(h.y,0.,1.));}`;

// ---------- head: the skin rolls over a thick three-part lip straight into the throat; two states, open and closed ----------
const PO = [[.84, -.34], [1, 0], [1.05, .30], [1.06, .66], [1.02, 1.0], [.95, 1.24], [.85, 1.37], [.75, 1.36], [.67, 1.22], [.62, .98], [.57, .6], [.50, .15], [.41, -.35], [.28, -.85], [.02, -1.2]];
const PZ = [[.84, -.34], [1, 0], [1.045, .30], [1.03, .62], [.955, .94], [.80, 1.21], [.60, 1.40], [.41, 1.47], [.27, 1.40], [.20, 1.20], [.17, .85], [.16, .4], [.15, -.1], [.12, -.6], [.02, -1.2]];
function profil(P, v) { const u = clamp(v) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), f = u - i, q = k => P[clamp(k, 0, P.length - 1)], c = j => { const a = q(i - 1)[j], b = q(i)[j], d = q(i + 1)[j], e = q(i + 2)[j]; return .5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }; return [c(0), c(1)]; }
function kopfPunkt(v, a, offen) {
    const s0 = profil(offen ? PO : PZ, v), lp = Math.exp(-(((v - .44) / .20) ** 2)), naht = Math.abs(Math.cos(a * 1.5 + .8)), kerb = Math.pow(naht, offen ? 26 : 12) * ss(.05, .36, v) * ss(.80, .5, v), auss = ss(.47, .36, v); let ra = s0[0], zz = s0[1];
    const r1 = .5 + .5 * Math.cos(zz * 17 + 2.2 * noise(Math.cos(a) * 2 + 3, Math.sin(a) * 2)); ra += auss * (-.045 * Math.pow(r1, 5) + .05 * (fbm(Math.cos(a) * 3, Math.sin(a) * 3, zz * 2, 3) - .47) + .008 * Math.cos(a * 40));
    ra += lp * .013 * Math.cos(a * 58) - kerb * (offen ? .10 : .13) * auss; zz -= kerb * .30 * lp; zz += lp * .07 * Math.cos(a * 3 + 1.6 + Math.PI);
    if (!offen) { const k = ss(.40, .54, v); ra *= mix(1, .30 + 1.05 * Math.pow(naht, 7), k); }
    return [ra, zz, r1, kerb];
}
function geometrie({ ringe, um, phasen, kv, zr, zn }) {
    const p = [], po = [], n = [], no = [], d = [], ix = [];
    const setz = (a, b, c, e, t) => { p.push(...a); po.push(...b); n.push(...c); no.push(...e); d.push(...t); return p.length / 3 - 1; };
    const band = (o, z, m) => { for (let i = 0; i < z; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } };
    let zeilen = 0; for (let k = 0; k < ringe; k++) for (const f of phasen) { for (let j = 0; j <= um; j++) { const a = j / um * TAU, c = Math.cos(a), s = Math.sin(a); setz([c, s, k + f], [0, 0, 0], [c, s, 0], [c, s, 0], [0, j / um, 0, 1]); } zeilen++; } band(0, zeilen - 1, um); const rumpf = ix.splice(0, ix.length);
    // head grid with numeric normals for both states
    const o = p.length / 3, P = [[], []]; for (let s = 0; s < 2; s++) for (let i = 0; i <= kv; i++) for (let j = 0; j <= um; j++) { const a = j / um * TAU, [r, z] = kopfPunkt(i / kv, a, s); P[s].push([Math.cos(a) * r, Math.sin(a) * r, z]); }
    const nor = (s, i, j) => { const q = (a, b) => P[s][clamp(a, 0, kv) * (um + 1) + ((b % um) + um) % um], u = q(i, j + 1), v = q(i, j - 1), w = q(i + 1, j), x = q(i - 1, j), a = u.map((e, k) => e - v[k]), b = w.map((e, k) => e - x[k]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = len(...c) || 1; return c.map(e => e / l); };
    for (let i = 0; i <= kv; i++) for (let j = 0; j <= um; j++) { const v = i / kv, a = j / um * TAU, [, , r1, ke] = kopfPunkt(v, a, 1), inn = ss(.42, .54, v), tief = ss(.56, .92, v); setz(P[0][i * (um + 1) + j], P[1][i * (um + 1) + j], nor(0, i, j), nor(1, i, j), [1, j / um, inn + tief, (1 - .55 * Math.pow(r1, 5) * (1 - inn)) * (1 - .7 * ke)]); }
    for (let i = 0; i < kv; i++) for (let j = 0; j < um; j++) { const a = o + i * (um + 1) + j; ix.push(a, a + um + 1, a + 1, a + 1, a + um + 1, a + um + 2); }
    // a wreath of threads of light inside the lip, no teeth: this worm drinks light
    for (let e = 0; e < zr; e++) for (let i = 0; i < zn; i++) {
        const a = (i + (e % 2) * .5 + (hash(i, e, 5) - .5) * .35) / zn * TAU, ca = Math.cos(a), sa = Math.sin(a), v = .485 + e * .30 / zr, L = (.42 - e * .12 / zr) * (.6 + .6 * hash(i, e, 1)), st = [];
        for (const s of [0, 1]) { const [ra, zz] = kopfPunkt(v, a, s), y = s ? [-ca, -sa, .55 - e * .07] : [-ca * .5, -sa * .5, -1], yl = len(...y), Y = y.map(q => q / yl), X = [-sa, ca, 0], W = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], l = L * (s ? 1 : .45), b = .030 * l * 1.1; st.push({ B: [ca * (ra + .02), sa * (ra + .02), zz], X, Y, W, l, b }); }
        const pt = (s, t, w) => { const q = st[s], r = q.b * (1 - t * .96) * 1.5, c = Math.cos(w) * r, h = Math.sin(w) * r - t * t * .42 * q.l; return q.B.map((x, k) => x + q.Y[k] * q.l * t + q.X[k] * c + q.W[k] * h); }, nn = (s, w) => st[s].X.map((x, k) => x * Math.cos(w) + st[s].W[k] * Math.sin(w)), id = [];
        for (const t of [0, .5]) for (let k = 0; k < 4; k++) { const w = k / 4 * TAU; id.push(setz(pt(0, t, w), pt(1, t, w), nn(0, w), nn(1, w), [2, 0, t, 1])); } id.push(setz(pt(0, 1, 0), pt(1, 1, 0), st[0].Y, st[1].Y, [2, 0, 1, 1]));
        for (let k = 0; k < 4; k++) { const u = (k + 1) % 4; ix.push(id[k], id[u], id[4 + k], id[u], id[4 + u], id[4 + k], id[4 + k], id[4 + u], id[8]); }
    }
    const g = new T.InstancedBufferGeometry(); for (const [k, a, z] of [['position', p, 3], ['normal', n, 3], ['aOffen', po, 3], ['aNO', no, 3], ['aDat', d, 4]]) { g.setAttribute(k, new T.Float32BufferAttribute(a, z)); } const kopfN = ix.length; for (const i of rumpf) { ix.push(i); } g.userData = { kopf: kopfN, ring: um * 6 * phasen.length, alle: ringe };      // head first: only the rings a worm really has are drawn
    g.setIndex(p.length / 3 > 65535 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1)); return g;
}

const VPARS = `
attribute vec3 aOffen,aNO;attribute vec4 aDat,aW1,aW2,aW3;uniform sampler2D tWurm,tHaut;uniform float uWZeit;
varying vec4 vDat,vGlut;varying vec3 vAchse;varying vec2 vRing;varying float vHaut;
vec3 wp(float i){return texelFetch(tWurm,ivec2(int(clamp(i,0.,${PUNKTE - 1}.)),int(aW1.x)*2),0).xyz;} vec3 ws(float i){return texelFetch(tWurm,ivec2(int(clamp(i,0.,${PUNKTE - 1}.)),int(aW1.x)*2+1),0).xyz;}
void wurmPunkt(float s,out vec3 c,out vec3 t,out vec3 q,out vec3 h){float u=(s-aW3.x)/aW3.y+2.,i=floor(u),f=u-i;vec3 a=wp(i-1.),b=wp(i),d=wp(i+1.),e=wp(i+2.);
  c=.5*(2.*b+(d-a)*f+(2.*a-5.*b+4.*d-e)*f*f+(3.*b-a-3.*d+e)*f*f*f);t=-.5*((d-a)+2.*(2.*a-5.*b+4.*d-e)*f+3.*(3.*b-a-3.*d+e)*f*f);t=normalize(t+vec3(0.,1e-5,0.));q=mix(ws(i),ws(i+1.),f);q=normalize(q-t*dot(q,t));h=cross(q,t);}
void wurmForm(out vec3 P,out vec3 No){vec3 c,t,q,h;float R=aW1.y,L=aW1.z;
  if(aDat.x<.5){float s=min(position.z*${RING}*R,L),e=s/R;wurmPunkt(s,c,t,q,h);c+=q*sin(e*.42-uWZeit*(2.2+aW3.z*2.))*R*.42*smoothstep(.24,.85,s/L);float g=1.+.09*(1.-smoothstep(0.,1.6,e))-.07*smoothstep(.8,2.2,e)*(1.-smoothstep(4.,9.,e));g*=pow(clamp((L-s)/(L*.42),0.,1.),.62)*mix(.84,1.,smoothstep(.02,.16,position.z));
    g*=1.+.022*sin(position.z*.85+uWZeit*(1.4+aW3.z*3.))+.012*sin(uWZeit*1.1+aW1.x);vRing=vec2(aDat.y,position.z);float re=textureLod(tHaut,vec2(aDat.y,position.z/8.),0.).b;float r=R*g*(.905+.125*re);P=c+(q*position.x+h*position.y)*r;No=normalize(q*normal.x+h*normal.y);vAchse=t;}
  else{wurmPunkt(0.,c,t,q,h);vec3 p=mix(position,aOffen,aW1.w)*R*1.05,n=mix(normal,aNO,aW1.w);P=c+q*p.x+h*p.y+t*p.z;No=normalize(q*n.x+h*n.y+t*n.z);vAchse=t;vRing=vec2(aDat.y,-p.z/(R*${RING}));}
  vHaut=aW3.w;vDat=aDat;vGlut=vec4(aW2.rgb,aW2.a-(aDat.x<.5?position.z*${RING}*R/L:0.)*1.15);}`;

// ---------- sails along the flanks, a fan at the tail and two feelers: the silhouette of our worm ----------
function segelGeo(paare, nu, nv) {
    const p = [], f = [], ix = []; const flaeche = (art, ort, gr, ph, se, a, b) => { const o = p.length / 3; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { p.push(i / a, j / b, se); f.push(art, ort, gr, ph); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = o + j * (a + 1) + i; ix.push(q, q + 1, q + a + 1, q + 1, q + a + 2, q + a + 1); } };
    for (const se of [-1, 1]) { for (let k = 0; k < paare; k++) { const u = k / (paare - 1); flaeche(0, .30 + .56 * u, .75 + .55 * Math.sin(u * Math.PI) , k * .8, se, nu, nv); } flaeche(0, .955, 1.7, 9, se, nu, nv); flaeche(1, 0, 1, 0, se, 18, 1); flaeche(2, 0, 1, 0, se, 18, 1); }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(f, 4)); g.setIndex(ix); return g;
}
const SEGEL_V = VPARS.replace('attribute vec3 aOffen,aNO;attribute vec4 aDat,aW1', 'attribute vec4 aF,aW1').replace(/varying vec4 vDat[^\n]*\n/, '\n').replace(/void wurmForm[\s\S]*$/, '') + `varying vec4 vS;varying vec3 vW,vG,vN;varying float vA;
void main(){float R=aW1.y,L=aW1.z,u=position.x,v=position.y,se=position.z,rg=aW3.z;vec3 c,t,q,h,P;if(aF.x<.5){float s=min(aF.y*L+(u-.5)*2.9*R*min(aF.z,1.2)+v*v*1.9*R*aF.z,L*1.03),e=s/R;wurmPunkt(min(s,L),c,t,q,h);c-=t*max(0.,s-L);c+=q*sin(e*.42-uWZeit*(2.2+rg*2.))*R*.42*smoothstep(.24,.85,s/L);
    float g=pow(clamp((L-min(s,L))/(L*.42),0.,1.),.62);float w=.36+(.16+.20*rg)*sin(uWZeit*(1.5+rg*2.6)-aF.w-u*1.4)*(.3+v)+.18*v;vec3 di=q*se*cos(w)+h*sin(w);float ho=R*1.75*aF.z*pow(sin(3.14159*clamp(u*.86+.10,0.,1.)),.55)*(1.-.16*pow(abs(cos(u*12.57)),3.)*v);P=c+di*(R*g*.90+ho*v);vN=normalize(h*cos(w)-q*se*sin(w));vA=1.;}
  else{wurmPunkt(0.,c,t,q,h);float b=.075*R*(1.-.72*u)*(v*2.-1.),sc=.18*sin(uWZeit*(1.8+rg*3.)-u*3.+se)*u;vec3 x=q*se*(.50+1.25*u+.35*u*u+sc)+h*(.62+1.75*sin(u*1.9)-.35*rg*u)+t*(1.05+1.55*u-(1.0+1.5*rg)*u*u);vec3 br=aF.x<1.5?normalize(h*.6-q*se*.8):t;P=c+x*R+br*b;vN=h;vA=2.;}
  vS=vec4(u,v,aF.w,aF.z);vW=P;vG=aW2.rgb*(.45+.55*aW2.a);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const SEGEL_F = `uniform vec3 uHell;uniform float uNacht,uWZeit;varying vec4 vS;varying vec3 vW,vG,vN;varying float vA;${RAUSCH}${DUNST}
void main(){vec3 dv=vW-cameraPosition,bl=normalize(dv);float u=vS.x,v=vS.y;vec3 c;float a;float so=pow(max(dot(bl,uSonne),0.),3.);
  if(vA<1.5){float ri=pow(.5+.5*cos(u*37.7),6.)*smoothstep(1.,.2,v*.8),ra=smoothstep(.80,.97,v)+smoothstep(.06,.0,u)+smoothstep(.94,1.,u)*.6,n=rx(vec2(u*.7+vS.z,v*.5));a=(.62+.3*ri+.25*n)*smoothstep(1.,.985,v);vec3 g=vG/max(max(vG.r,vG.g),max(vG.b,.3));c=mix(vec3(.20,.10,.07),g*.55+vec3(.10,.05,.04),smoothstep(.05,.9,v)*.75)*(.55+.7*n)*(1.-.45*ri);float li=.45+.55*abs(dot(normalize(vN),uSonne))+1.1*so;c*=uHell*li;c+=vG*(ra*.42+ri*.10+.05)*(.55+.45*sin(uWZeit*2.2-vS.z*1.3-v*3.))*(.6+uNacht*.9);}
  else{a=smoothstep(0.,.35,v)*smoothstep(1.,.65,v);float sp=smoothstep(.80,1.,u);c=vec3(.16,.09,.06)*uHell+vG*(.10+1.7*sp)*(.8+.2*sin(uWZeit*3.));a=max(a*.95,0.);}
  a*=smoothstep(3.,15.,length(dv));if(a<.02)discard;c=mix(c,dunst(bl),dunstMenge(dv,vW.y));gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const wurmLicht = { value: new T.Vector3(1, 1, 1) };

let tHaut = null;
export class WurmGruppe {
    constructor(R, szene, { fein = 'mittel', max = 6, schatten = true } = {}) {
        tHaut = tHaut || malen(R, 1024, 512, HAUT, { aniso: 8 });
        const g = geometrie(fein === 'gut' ? { ringe: 78, um: 32, phasen: [.02, .11, .22, .74, .91], kv: 46, zr: 5, zn: 34 } : fein === 'fein' ? { ringe: 78, um: 40, phasen: [.02, .10, .20, .46, .74, .91], kv: 56, zr: 6, zn: 40 } : fein === 'mittel' ? { ringe: 78, um: 22, phasen: [.03, .20, .80], kv: 30, zr: 4, zn: 26 } : { ringe: 50, um: 16, phasen: [.04, .26, .78], kv: 18, zr: 2, zn: 16 });
        this.max = max; this.daten = new Float32Array(PUNKTE * 2 * max * 4); this.tex = new T.DataTexture(this.daten, PUNKTE, max * 2, T.RGBAFormat, T.FloatType); this.tex.needsUpdate = true;
        this.w = [1, 2, 3].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aW' + k, a); return a; }); g.instanceCount = 0; this.g = g;
        const un = { tWurm: { value: this.tex }, tHaut: { value: tHaut }, uWZeit: U.uZeit };
        const m = stoff(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .80 }), {
            name: 'wurm', uniforms: un, defines: { GEL_SCHATTEN: '3.' }, vpars: VPARS, normalV: 'vec3 wP,wN;wurmForm(wP,wN);vec3 objectNormal=wN;', vert: 'vec3 transformed=wP;',
            pars: `uniform sampler2D tHaut;uniform float uNacht;varying vec4 vDat,vGlut;varying vec3 vAchse;varying vec2 vRing;varying float vHaut;vec4 hk4;float glut;vec3 nWe;`,
            farbe: `hk4=texture2D(tHaut,vec2(vRing.x,vRing.y/8.));nWe=inverseTransformDirection(normalize(vNormal),viewMatrix);vec4 g=rTri(vWelt*.021,nWe),g2=rTri(vWelt*.16,nWe);float dk=vDat.x<.5?hk4.a:mix(hk4.a*.5+.5,1.,step(.02,vDat.z))*vDat.w;
              vec3 aussen=mix(vec3(.150,.080,.055),vec3(.300,.168,.105),g.r*.8+g2.g*.5-.1)*dk;if(vHaut>.5){float mu=g.r*.8+g2.g*.5-.1;if(vHaut<1.5)aussen=mix(vec3(.36,.25,.16),vec3(.68,.53,.36),mu)*dk;else if(vHaut<2.5){float ti=smoothstep(.42,.58,fract(vRing.y*.5+.22*sin(vRing.x*25.)+g.g*.5));aussen=mix(vec3(.62,.27,.055),vec3(.035,.022,.018),ti)*(.6+.8*mu)*dk;}else if(vHaut<3.5)aussen=mix(vec3(.018,.020,.028),vec3(.085,.085,.11),mu)*dk;else if(vHaut<4.5)aussen=mix(vec3(.03,.12,.20),vec3(.14,.42,.55),mu)*dk;else if(vHaut>5.5){vec2 pl=vec2(vRing.x*14.+floor(vRing.y)*.5,fract(vRing.y));float ni=smoothstep(.13,.06,length((fract(pl)-vec2(.5,.16))*vec2(.45,1.)));float fu=smoothstep(.46,.5,abs(fract(pl.x)-.5));aussen=mix(vec3(.17,.18,.20),vec3(.52,.53,.55),mu)*dk*(1.-.6*fu)+ni*.22;aussen=mix(aussen,vec3(.30,.12,.05),smoothstep(.55,.75,g.g)*.6);}else aussen=mix(vec3(.42,.22,.035),vec3(.95,.62,.16),mu)*dk;}
              float sd=smoothstep(.30,1.15,nWe.y+(g.g-.47)*1.1+(g2.r-.47)*.9);aussen=mix(aussen,vec3(.50,.25,.105)*(.75+.35*g2.b),sd*(vHaut>1.5?.22:.58)*smoothstep(.12,.5,dk));aussen=mix(aussen,vec3(.36,.215,.125)*dk,smoothstep(.0,-.75,nWe.y)*.55);
              vec3 innen_=mix(vec3(.26,.080,.055),vec3(.035,.006,.005),clamp(vDat.z-1.,0.,1.))*(.72+.28*cos(vRing.x*6.2831853*58.))*vDat.w;
              diffuseColor.rgb=vDat.x>1.5?vec3(.05,.035,.03):mix(aussen,innen_,clamp(vDat.z,0.,1.));
              float ph=fract(vRing.y),win=vRing.x*6.2831853,wa=min(abs(win-.52),abs(win-2.62));glut=vDat.x<.5?smoothstep(.030,.012,wa)*smoothstep(.24,.29,ph)*smoothstep(.62,.57,ph)*(1.-step(floor(vRing.y),1.)):0.;diffuseColor.rgb*=1.-glut*.7;`,
            normal: `{vec3 ax=normalize(vAchse-nWe*dot(vAchse,nWe)),um=cross(ax,nWe);float st=vDat.x>1.5?0.:(vDat.x>.5?.75*(1.-clamp(vDat.z*1.4,0.,1.)):1.);float nah=exp(-length(vWelt-cameraPosition)*.03);vec2 q=(hk4.rg-.5)*st;vec4 fe=rTri(vWelt*.42,nWe)-.5;
              nWe=normalize(nWe*.55-um*q.x*1.9+ax*-q.y*1.9+(fe.xyz+vec3(fe.a,fe.r,fe.b)*.5)*.30*nah*st);normal=normalize((viewMatrix*vec4(nWe,0.)).xyz)*faceDirection;}`,
            ende: `{float an=clamp(vGlut.a*6.,0.,1.);if(vHaut>3.5&&vHaut<5.5&&vDat.x<.5){float fa=(1.-hk4.a);outgoingLight+=(vHaut<4.5?vec3(.05,.65,.95):vec3(.9,.45,.05))*fa*fa*(.25+.2*sin(uZeit*2.-vRing.y*.6));}outgoingLight+=vGlut.rgb*glut*(.14+.95*an)*(1.+uNacht*.35);if(vDat.x>1.5)outgoingLight+=(vGlut.rgb*.45+.12)*vDat.z*(.7+.3*sin(uZeit*3.+vRing.x*40.));}`
        });
        const dm = new T.MeshDepthMaterial(); dm.onBeforeCompile = q => { Object.assign(q.uniforms, un); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS).replace('#include <begin_vertex>', 'vec3 wP,wN;wurmForm(wP,wN);vec3 transformed=wP;'); }; dm.customProgramCacheKey = () => 'wurmtiefe';
        this.mesh = new T.Mesh(g, m); this.mesh.customDepthMaterial = dm; this.mesh.frustumCulled = false; this.mesh.castShadow = schatten; this.mesh.receiveShadow = true; szene.add(this.mesh); this.liste = [];
        const sg = this.sg = fein === 'klein' ? segelGeo(4, 6, 3) : fein === 'mittel' ? segelGeo(6, 8, 4) : segelGeo(8, 14, 6); [1, 2, 3].forEach((k, i) => sg.setAttribute('aW' + k, this.w[i])); sg.instanceCount = 0; this.segel = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { ...U, tWurm: un.tWurm, uWZeit: U.uZeit, uHell: wurmLicht }, vertexShader: SEGEL_V, fragmentShader: SEGEL_F })); this.segel.frustumCulled = false; this.segel.renderOrder = 12; szene.add(this.segel);
    }
    neu(o) { const w = new Koerper(this, o); this.liste.push(w); return w; }
    // only visible worms are written; dead rows cost nothing
    hochladen() {
        let n = 0, ri = 1; for (const w of this.liste) { if (!w.sichtbar || n >= this.max) { continue; } w.schreibe(n); const i = n * 4, [a, b, c] = this.w; a.array[i] = n; a.array[i + 1] = w.R; a.array[i + 2] = w.L; a.array[i + 3] = w.auf; b.array[i] = w.farbe[0]; b.array[i + 1] = w.farbe[1]; b.array[i + 2] = w.farbe[2]; b.array[i + 3] = w.glut; c.array[i] = w.rest; c.array[i + 1] = w.ds; c.array[i + 2] = w.regung; c.array[i + 3] = w.haut || 0; ri = Math.max(ri, w.L / (w.R * RING) + 2); n++; }
        const u = this.g.userData; this.g.setDrawRange(0, u.kopf + Math.min(u.alle, Math.ceil(ri)) * u.ring); this.g.instanceCount = n; this.mesh.visible = this.segel.visible = n > 0; this.sg.instanceCount = n; if (n) { for (const a of this.w) { a.needsUpdate = true; } this.tex.needsUpdate = true; } return n;
    }
}

// one body: way points at a fixed distance behind the head
const M = PUNKTE;
export class Koerper {
    constructor(gruppe, { R = 1.3, L = 25, farbe = [1.9, .36, .03] } = {}) { Object.assign(this, { gruppe, R, L, farbe, auf: 0, glut: .3, regung: 0, sichtbar: true, rest: 0, a: 0, heben: 0, hebL: 1, schwing: 0 }); this.p = new Float32Array(M * 6); this.kopf = [0, 0, 0, 1, 0, 0]; this.ds = L / (M - 6); }
    masse(R, L) { if (L === this.L && R === this.R) { return; } const alt = []; const n = M - 2, dn = L / (M - 6); for (let i = 0; i < n; i++) { alt.push(this.roh(Math.min(i * dn, this.L * 1.02), [0, 0, 0, 0, 0, 0])); } this.R = R; this.L = L; this.ds = dn; this.a = 0; this.rest = 0; for (let i = 0; i < n; i++) { this.p.set(alt[i], ((M - i) % M) * 6); } }
    // lay the whole body straight behind a point
    lege(x, y, z, dx, dz, boden) { this.a = 0; this.rest = 0; const n = M; for (let i = 0; i < n; i++) { const o = ((M - i) % M) * 6, s = i * this.ds, px = x - dx * s, pz = z - dz * s; this.p[o] = px; this.p[o + 1] = i && boden ? boden(px, pz) : y; this.p[o + 2] = pz; this.p[o + 3] = -dz; this.p[o + 4] = 0; this.p[o + 5] = dx; } this.kopf = [x, y, z, -dz, 0, dx]; }
    // the head moved: x y z and sideways vector
    schritt(x, y, z, sx, sy, sz) {
        const k = this.kopf, p = this.p; k[0] = x; k[1] = y; k[2] = z; k[3] = sx; k[4] = sy; k[5] = sz; let o = this.a * 6, d = len(x - p[o], y - p[o + 1], z - p[o + 2]), n = 0;
        while (d >= this.ds && n++ < M) { const f = this.ds / d; this.a = (this.a + 1) % M; const q = this.a * 6; for (let i = 0; i < 6; i++) { p[q + i] = p[o + i] + (k[i] - p[o + i]) * f; } o = q; d = len(x - p[o], y - p[o + 1], z - p[o + 2]); } this.rest = d;
    }
    // raised head: lift falls to zero along hebL metres behind the head
    lift(s) { const u = clamp(1 - s / this.hebL); return this.heben * u * u * (3 - 2 * u); }
    roh(s, aus) { const u = (s - this.rest) / this.ds, p = this.p; if (u < 0) { const f = this.rest > 1e-6 ? s / this.rest : 0, o = this.a * 6; for (let i = 0; i < 6; i++) { aus[i] = this.kopf[i] + (p[o + i] - this.kopf[i]) * f; } return aus; } const i = Math.min(M - 2, Math.floor(u)), f = Math.min(1, u - i), a = ((this.a - i + M * 2) % M) * 6, b = ((this.a - i - 1 + M * 2) % M) * 6; for (let k = 0; k < 6; k++) { aus[k] = p[a + k] + (p[b + k] - p[a + k]) * f; } return aus; }
    ort(s, aus) { this.roh(s, aus); aus[1] += this.lift(s); return aus; }
    schreibe(zeile) {
        const d = this.gruppe.daten, o0 = zeile * 2 * M * 4, o1 = o0 + M * 4, k = this.kopf, p = this.p, ds = this.ds, q = this.a * 6; let dx = k[0] - p[q], dy = k[1] - p[q + 1], dz = k[2] - p[q + 2], l = len(dx, dy, dz);
        if (l < ds * .3) { const b = ((this.a - 1 + M) % M) * 6; dx = p[q] - p[b]; dy = p[q + 1] - p[b + 1]; dz = p[q + 2] - p[b + 2]; l = len(dx, dy, dz) || 1; } dx /= l; dy /= l; dz /= l;
        for (let i = 0; i < 2; i++) { const s = this.rest - ds * (2 - i), v = -s, o = i * 4; d[o0 + o] = k[0] + dx * v; d[o0 + o + 1] = k[1] + dy * v + this.lift(0) + (this.lift(0) - this.lift(ds)) * Math.min(1, v / ds); d[o0 + o + 2] = k[2] + dz * v; d[o1 + o] = k[3]; d[o1 + o + 1] = k[4]; d[o1 + o + 2] = k[5]; }
        for (let i = 2; i < M; i++) { const a = ((this.a - i + 2 + M * 2) % M) * 6, o = i * 4, s = this.rest + (i - 2) * ds; d[o0 + o] = p[a]; d[o0 + o + 1] = p[a + 1] + this.lift(s); d[o0 + o + 2] = p[a + 2]; d[o1 + o] = p[a + 3]; d[o1 + o + 1] = p[a + 4]; d[o1 + o + 2] = p[a + 5]; }
    }
    // for worms whose way is a formula: fn(s, out) gives the point s metres behind the head
    ausFormel(fn) { this.a = M - 1; this.rest = 0; for (let i = 0; i < M; i++) { fn(i * this.ds, T6); const o = (M - 1 - i) * 6; for (let k = 0; k < 6; k++) { this.p[o + k] = T6[k]; } if (!i) { for (let k = 0; k < 6; k++) { this.kopf[k] = T6[k]; } } } }
}
const T6 = [0, 0, 0, 0, 0, 0];
