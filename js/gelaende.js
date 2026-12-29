// gelaende.js - the desert floor: height map (picture, physics, tracks), nested grids around the camera, sand shader, tracks in the sand.
import * as T from '../lib/three.module.js';
import { clamp, ss, len } from './mathe.js';
import { WELT, ort, FELDER } from './orte-daten.js';
import { U, stoff, malen, HOEHE, kristallLicht, kristallFarbe } from './licht.js';

const N = WELT / 2, HALB = WELT / 2; let H = null, OB = null;

export async function entpacken(url) {
    const r = await fetch(url); if (!r.ok) { throw new Error(url + ' ' + r.status); }
    return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
export async function ladeGelaende() {
    const b = await entpacken('modelle/hoehe.bin'), n = N * N, a = new Uint16Array(n); H = new Float32Array(n);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; let v = b[k] | b[n + k] << 8; v = (v >> 1) ^ -(v & 1); const l = i ? a[k - 1] : 0, o = j ? a[k - N] : 0; a[k] = v + (i && j ? l + o - a[k - N - 1] : l || o); H[k] = a[k] / 200 - 40; }
    try { OB = await entpacken('modelle/oben.bin'); } catch (e) { OB = new Uint8Array(1024 * 1024); }
}
const hR = (i, j) => H[(j < 0 ? 0 : j >= N ? N - 1 : j) * N + (i < 0 ? 0 : i >= N ? N - 1 : i)];
// the same smooth surface as in the vertex shader (cubic B-spline)
export function hoehe(x, z) {
    const u = (x + HALB) * .5, v = (z + HALB) * .5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = 1 - f, b = 1 - g;
    const w0 = a * a * a, w1 = 4 - 6 * f * f + 3 * f * f * f, w2 = 4 - 6 * a * a + 3 * a * a * a, w3 = f * f * f, v0 = b * b * b, v1 = 4 - 6 * g * g + 3 * g * g * g, v2 = 4 - 6 * b * b + 3 * b * b * b, v3 = g * g * g;
    return ((hR(i - 1, j - 1) * w0 + hR(i, j - 1) * w1 + hR(i + 1, j - 1) * w2 + hR(i + 2, j - 1) * w3) * v0 + (hR(i - 1, j) * w0 + hR(i, j) * w1 + hR(i + 1, j) * w2 + hR(i + 2, j) * w3) * v1
        + (hR(i - 1, j + 1) * w0 + hR(i, j + 1) * w1 + hR(i + 1, j + 1) * w2 + hR(i + 2, j + 1) * w3) * v2 + (hR(i - 1, j + 2) * w0 + hR(i, j + 2) * w1 + hR(i + 1, j + 2) * w2 + hR(i + 2, j + 2) * w3) * v3) / 36;
}
export const oben = (x, z) => { const i = clamp(Math.floor((x + HALB) / 4), 0, 1023), j = clamp(Math.floor((z + HALB) / 4), 0, 1023); return OB[j * 1024 + i] / 2 - 28; };
export const hoehenFeld = () => ({ H, OB, N });

// is this point in the sun? (rider, music) - same march as in the shader, coarse
export function imLicht(x, y, z, s) { let t = 3, m = 1; for (let i = 0; i < 12; i++) { const px = x + s.x * t, pz = z + s.z * t, u = clamp(Math.round((px + HALB) / 2), 0, N - 1), v = clamp(Math.round((pz + HALB) / 2), 0, N - 1); m = Math.min(m, .5 + (y + s.y * t - Math.max(H[v * N + u], oben(px, pz))) / (1.2 + t * .045)); t *= 1.45; } return ss(0, 1, m); }

// ---------- kind of ground: r = hollow (darker), g = salt, b = glimmer, a = firm ground (paving, rock) ----------
export function bodenArt(x, z) {
    const o = ort('oase'), g = ort('glimmer'), salz = 1 - ss(.66, .98, len((x - o.x) / 330, (z - o.z) / 270)); let gl = 1 - ss(.55, 1, len(x - g.x, z - g.z) / g.r), fest = 0; for (const q of FELDER) { if (q.nr && Math.abs(q.x - x) < q.r && Math.abs(q.z - z) < q.r) { gl = Math.max(gl, 1 - ss(.45, 1, len(x - q.x, z - q.z) / q.r)); } }
    for (const [id, r] of [['hafen', 165], ['fabrik', 150], ['stadt', 120], ['start', 60]]) { const q = ort(id); fest = Math.max(fest, 1 - ss(r, r + 45, len(x - q.x, z - q.z))); }
    return { salz, glimmer: gl, fest };
}
function maske() {
    const M = 1024, d = new Uint8Array(M * M * 4), s = N / M;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
        const x = i * 4 - HALB + 2, z = j * 4 - HALB + 2, k = (j * M + i) * 4, a = bodenArt(x, z), I = i * s, J = j * s, h = hR(I, J);
        const m = (hR(I - 7, J) + hR(I + 7, J) + hR(I, J - 7) + hR(I, J + 7)) / 4 - h; d[k] = clamp(.5 + m * .09) * 255; d[k + 1] = a.salz * 255; d[k + 2] = a.glimmer * 255; d[k + 3] = a.fest * 255;
    }
    const t = new T.DataTexture(d, M, M); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function neigungen() {
    const d = new Uint16Array(N * N * 2), f = T.DataUtils.toHalfFloat;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 2, a = hR(i - 1, j - 1), b = hR(i, j - 1), c = hR(i + 1, j - 1), e = hR(i - 1, j), g = hR(i + 1, j), l = hR(i - 1, j + 1), m = hR(i, j + 1), n = hR(i + 1, j + 1); d[k] = f((c - a + 4 * (g - e) + n - l) / 24); d[k + 1] = f((l - a + 4 * (m - b) + n - c) / 24); }
    const t = new T.DataTexture(d, N, N, T.RGFormat, T.HalfFloatType); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------- nested grids: every ring twice as coarse, its outer rim folds onto the next one ----------
function gitter(n, loch) {
    const h = n / 2, p = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { p.push(i - h, 0, j - h); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (loch && i >= h - loch && i < h + loch && j >= h - loch && j < h + loch) { continue; } const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
export const SPUR_M = 256, SPUR_N = 512, TIEF = 8;             // tracks: metres covered, texels, metres per full value

export class Gelaende {
    constructor(R, szene, { n = 96, ebenen = 8, fein = .5 } = {}) {
        this.R = R; this.n = n; this.ringe = []; this.uGlimmer = { value: 1 };
        const th = new T.DataTexture(H, N, N, T.RedFormat, T.FloatType); th.needsUpdate = true; U.tHoehe.value = th;
        const to = new T.DataTexture(OB, 1024, 1024, T.RedFormat, T.UnsignedByteType); to.minFilter = to.magFilter = T.LinearFilter; to.needsUpdate = true; U.tOben.value = to;
        const rh = `float hoe(vec2 p){float w=tf(p*3.,vec2(3.))*1.5;float a=p.y*13.+p.x*3.+w*1.7;float r=fract(a);float s=r<.62?pow(r/.62,1.3):pow((1.-r)/.38,1.2);float b=.55+.45*tn(p*6.,vec2(6.));return s*b*.8+tn(p*60.,vec2(60.))*.10;}`;
        this.tRippel = malen(R, 512, 512, rh + `void main(){vec2 e=vec2(1./512.,0.);float h=hoe(vUv);gl_FragColor=vec4(clamp(.5+(h-hoe(vUv+e.xy))*2.2,0.,1.),clamp(.5+(h-hoe(vUv+e.yx))*2.2,0.,1.),h,1.);}`, { aniso: 8 });
        this.spurBau(); const tn = neigungen(), tm = maske();
        // built-in materials do not refresh uniforms per mesh: one material per ring, same program
        for (let e = 0; e < ebenen; e++) {
            const g = e ? (this.gRing = this.gRing || gitter(n, n / 4 - 2)) : gitter(n, 0), m = this.stoff(tn, tm), r = new T.Mesh(g, m); r.uE = m.uE; r.frustumCulled = false; r.receiveShadow = true; r.matrixAutoUpdate = false; r.zelle = fein * 2 ** e; r.renderOrder = 5;
            szene.add(r); this.ringe.push(r);
        }
    }
    stoff(tNeig, tMaske) {
        const uE = { value: new T.Vector4(1, 0, 0, this.n / 2) }, eigene = { uE, tNeig: { value: tNeig }, tMaske: { value: tMaske }, tRippel: { value: this.tRippel }, uGlimmer: this.uGlimmer, uKL: kristallLicht, uKF: kristallFarbe };
        const mat = stoff(new T.MeshLambertMaterial({ color: 0xffffff }), {
            name: 'sand', uniforms: eigene, defines: { SAND: 1 },
            vpars: `uniform vec4 uE;uniform sampler2D tSpur;uniform vec2 uSpurM;uniform vec4 uBeule[8],uWelle[4],uTrichter;uniform vec3 uSonne;varying vec2 vNeig;varying float vWell;varying float vSchatt;varying vec3 vWe;\n${HOEHE}`,
            normalV: `vec3 objectNormal=vec3(0.,1.,0.);`,
            vert: `vec2 gi=position.xz;float mo=smoothstep(.58,.82,max(abs(gi.x),abs(gi.y))/uE.w);gi-=(gi-2.*floor(gi*.5))*mo;vec2 xz=gi*uE.x+uE.yz;
                float hh=uE.x<20.?hFein(xz):hLin(xz);vSchatt=gelSchatten(vec3(xz.x,hh+.25,xz.y),uSonne,2.2);
                vec2 sd=abs(xz-uSpurM);float sw=1.-smoothstep(108.,124.,max(sd.x,sd.y));vec4 sp=textureLod(tSpur,xz/${SPUR_M}.,0.)*sw;hh+=(sp.g*(1.-sp.r)-sp.r)*${TIEF}.;
                vNeig=vec2(0.);for(int i=0;i<8;i++){vec4 b=uBeule[i];vec2 d=xz-b.xy;float q=dot(d,d)/(b.w*b.w);if(q<9.){float v=b.z*exp(-q);hh+=v;vNeig+=v*-2.*d/(b.w*b.w);}}
                // rings that run through the sand after an impact
                vWell=0.;for(int i=0;i<4;i++){vec4 w=uWelle[i];if(w.w>.01){vec2 d=xz-w.xy;float l=length(d)+.01,br=2.2+w.z*.07,e=(l-w.z)/br;if(abs(e)<3.){float v=w.w*exp(-e*e);hh+=v;vNeig+=d/l*(-2.*e*v/br);vWell+=v;}}}
                // funnel of a sand whirl
                if(uTrichter.z>.01){vec2 d=xz-uTrichter.xy;float a=uTrichter.w*uTrichter.w*.30,v=uTrichter.z*exp(-dot(d,d)/a);hh-=v;vNeig+=v*2.*d/a;}
                vec3 transformed=vec3(xz.x,hh,xz.y);`,
            pars: `uniform sampler2D tNeig,tMaske,tRippel,tSpur,tOben;uniform vec4 uKL[10];uniform vec3 uKF[10];uniform vec2 uSpurM,uWind;uniform vec3 uRoC,uRoD,uRoG,uRoN;uniform vec4 uTrichter;uniform float uSturm,uGlimmer,uNacht,uTempo,uBoe;varying float vWell;float frisch;uniform vec3 uMitte;varying vec2 vNeig;varying float vSchatt;
                vec4 mk;float ent,glanzS;vec3 nW;`,
            farbe: `ent=length(vWelt-cameraPosition);vec2 xz=vWelt.xz;vec2 uvW=(xz+${HALB + 1}.)/${WELT}.;mk=texture2D(tMaske,uvW);vec2 ne=texture2D(tNeig,uvW).rg+vNeig;
                vec2 sd=abs(xz-uSpurM);float sw=1.-smoothstep(108.,124.,max(sd.x,sd.y));vec2 su=xz/${SPUR_M}.;const float se=1./${SPUR_N}.;vec4 s0=texture2D(tSpur,su),s1=texture2D(tSpur,su+vec2(se,0.)),s2=texture2D(tSpur,su+vec2(0.,se));
                float d0=s0.g*(1.-s0.r)-s0.r;ne+=vec2(s1.g*(1.-s1.r)-s1.r-d0,s2.g*(1.-s2.r)-s2.r-d0)*${TIEF * 2}.*sw;float spur=max(s0.r,s0.g)*sw;frisch=s0.b*sw;
                float steil=length(ne);float nah=exp(-ent*.012),mittel=exp(-ent*.0035);vec4 g1=rx4(xz*.0021),g2=rx4(xz*.017);float gr=g1.r*.62+g2.g*.38;
                // ripples in two sizes, turned with the terrain; they fade on steep slopes, on salt and in fresh tracks
                float rs=(1.-smoothstep(.34,.6,steil))*(1.-mk.g)*(1.-.85*smoothstep(.02,.12,spur))*(1.-.8*mk.a);vec2 ru=vec2(xz.x*.8+xz.y*.6,-xz.x*.6+xz.y*.8);
                vec3 q1=texture2D(tRippel,ru*.105+g2.rg*.12).rgb-.5,q2=texture2D(tRippel,ru*.0247+g1.rg*.35).rgb-.5;vec2 st=(q1.xy*1.25*nah+q2.xy*1.15*mittel)*rs;
                st+=(rx4(xz*.21).ba-.5)*(.13+.21*smoothstep(.12,.42,uSonne.y))*nah*(1.-mk.g*.7)*(1.+spur*2.);
                nW=normalize(vec3(-ne.x+st.x,1.,-ne.y+st.y));
                diffuseColor.rgb=mix(vec3(.60,.255,.080),vec3(.88,.465,.18),clamp(gr*1.35-.12,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.24,.075),smoothstep(.5,.72,g1.g)*.55);
                diffuseColor.rgb*=.93+.14*rx4(xz*.33).b*nah+.07;diffuseColor.rgb*=1.+q1.z*.22*nah*rs+q2.z*.16*mittel*rs;diffuseColor.rgb*=.76+.48*(1.-mk.r);
                diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.215,.072),smoothstep(0.,.05,s0.r*sw)*.45);
                // firm ground: worn slabs half under the sand
                {vec2 pf=xz*.145+g2.rg*.22;vec2 pz=floor(pf),pq=abs(fract(pf+vec2(0.,mod(pz.x,2.)*.5))-.5);float fu=smoothstep(.40,.49,max(pq.x,pq.y));float da=mk.a*smoothstep(.45,.62,g2.r+mk.a*.22)*(1.-smoothstep(.01,.06,spur));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.28,.17)*(.8+.5*rx(xz*.09))*(1.-.55*fu),da*.75);nW=normalize(nW+vec3(0.,da*.6,0.));}
                // salt: pale crust with cracks, shines
                {vec2 zf=xz*.11;float a=rx4(zf*.23).a,b=rx4(zf*.23+.31).g;float ri=smoothstep(.028,.0,abs(a-b))*.55+smoothstep(.016,0.,abs(rx(xz*.09)-.5))*.35;float sa=smoothstep(.35,.7,mk.g+(g2.r-.45)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.575,.455)*(1.-ri*.6*exp(-ent*.004)),sa);glanzS=sa*(1.-ri);nW=normalize(mix(nW,vec3(0.,1.,0.)+vec3(st.x,0.,st.y)*.12,sa*.9));}
                if(uTrichter.z>.01){vec2 d=xz-uTrichter.xy;float r=length(d)/uTrichter.w,k=smoothstep(1.15,.55,r)*min(1.,uTrichter.z*.25);float ar=sin(atan(d.y,d.x)*3.+log(r+.03)*7.-uZeit*5.);diffuseColor.rgb*=1.+k*(.52*ar*smoothstep(.02,.2,r)-.45*smoothstep(.5,.0,r));}
                // crest of a wave: fresh, paler sand
                diffuseColor.rgb*=1.+.30*clamp(vWell,0.,1.6);
                // sheets of blown sand running with the wind
                {vec2 wq=vec2(dot(xz,uWind),dot(xz,vec2(-uWind.y,uWind.x)));float wf=smoothstep(.50,.72,rx(vec2(wq.x*.0062-uZeit*.085,wq.y*.031)))*smoothstep(.38,.62,rx(vec2(wq.x*.021-uZeit*.31,wq.y*.11)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.62,.31),wf*(.20+.5*uSturm+.42*uBoe)*(1.-mk.g*.4));}`,
            normal: `normal=normalize((viewMatrix*vec4(nW,0.)).xyz);`,
            ende: `{float dach=texture2D(tOben,(vWelt.xz+${HALB}.)/${WELT}.).r*128.-28.5;float zu=smoothstep(6.,16.,dach-vWelt.y);vec2 hz=vWelt.xz-vec2(350.,-702.);vec2 he=hz/vec2(205.,178.);zu=max(zu,step(dot(he,he),.82));if(zu>.01){vec3 kl=vec3(0.);if(dot(hz,hz)<67600.){float tuer=min(min(length(vWelt.xz-vec2(330.,-500.)),length(vWelt.xz-vec2(285.,-905.))),min(length(vWelt.xz-vec2(585.,-675.)),length(vWelt.xz-vec2(130.,-690.))));zu*=smoothstep(8.,60.,tuer);for(int i=0;i<10;i++){vec3 d=uKL[i].xyz-vWelt;float e=dot(d,d);kl+=uKF[i]*(.35+.65*max(dot(normalize(d),nW),0.))/(1.+e*uKL[i].w);}outgoingLight=outgoingLight*(1.-.88*zu)+diffuseColor.rgb*kl*.34*zu;float sl=smoothstep(12.,4.,length(vWelt.xz-vec2(352.,-716.)))+smoothstep(10.,3.,length(vWelt.xz-vec2(384.,-682.)))+smoothstep(8.,2.,length(vWelt.xz-vec2(338.,-668.)));outgoingLight+=diffuseColor.rgb*mix(vec3(2.1,1.45,.85),vec3(.35,.45,.8),uNacht)*sl*(1.-uSturm*.7);}else outgoingLight*=1.-.35*zu;}}
                {vec3 bl=normalize(vWelt-cameraPosition);
                // glitter of single grains and a soft sheen against the sun
                float hs=dot(nW,normalize(uSonne-bl));vec2 kz=floor(vWelt.xz*26.);float zu=fract(sin(dot(mod(kz,vec2(913.,751.)),vec2(12.9898,78.233)))*43758.5453);float fl=step(.9955,zu)*smoothstep(.80,.985,hs+zu*.04-.02)*exp(-ent*.045);
                float re=pow(max(dot(reflect(bl,nW),uSonne),0.),9.)*.16;vec3 sf=directionalLights[0].color*vSchatt;outgoingLight+=sf*(fl*.8*(1.-mk.g)+re*vec3(1.,.72,.45)*(1.-mk.g));
                if(glanzS>.01){vec3 rf=reflect(bl,nW);float fr=pow(1.-max(dot(-bl,nW),0.),4.);outgoingLight=mix(outgoingLight,mix(dunst(normalize(vec3(rf.x,0.,rf.z))),uMitte,smoothstep(0.,.4,rf.y)),glanzS*(.10+.62*fr));outgoingLight+=sf*pow(max(dot(rf,uSonne),0.),90.)*glanzS*.9;}
                // at night freshly stirred sand glows for a while, like the sea
                if(uNacht>.02&&frisch+vWell>.004){float ko=.35+.9*rx4(vWelt.xz*.13+uZeit*.004).b*rx(vWelt.xz*.05);float fu=step(.93,zu)*2.2*exp(-ent*.03);outgoingLight+=vec3(.03,.62,.95)*(frisch*frisch*(ko*ko*1.1+fu)*.42+min(vWell,1.)*.20)*uNacht;}
                // veins of the raw material: a dark crust, a grainy core that takes the light like the sand, glints in the sun, a trace of ember at night
                if(mk.b>.01){vec2 kr=(rx4(vWelt.xz*.11).rg-.5)*.012;float a=rx4(vWelt.xz*.0105).r+kr.x,b=rx4(vWelt.xz*.0105+.43).g+kr.y;float ab=abs(a-b)+(1.-mk.b)*.03,gn=rx4(vWelt.xz*.47).b,g3=rx4(vWelt.xz*1.9).g;float kern=smoothstep(.026,.012,ab+(gn-.47)*.030)*smoothstep(.0,.25,mk.b),rand=smoothstep(.050,.022,ab+(gn-.47)*.040)*smoothstep(.0,.25,mk.b);float br=smoothstep(.60,.66,gn*.6+zu*.12+.30*mk.b*(1.-smoothstep(.03,.16,ab)))*mk.b;kern=max(kern,br*.9);rand=max(rand,br);
                  vec3 li=outgoingLight/max(diffuseColor.rgb,vec3(.03));outgoingLight=mix(outgoingLight,li*uRoD*(.7+.6*g3),rand*.72);outgoingLight=mix(outgoingLight,li*uRoC*(.45+1.15*g3),kern*.90*uGlimmer);outgoingLight+=sf*uRoG*kern*(step(.93,zu)*smoothstep(.45,.95,hs+zu*.1)*1.1*exp(-ent*.03)+.05*pow(max(dot(bl,uSonne),0.),4.));outgoingLight+=uRoN*kern*uNacht*(.35+.65*smoothstep(.35,.7,rx(vWelt.xz*.02+uZeit*.006)));}
            }`
        }); mat.uE = uE; return mat;
    }
    setze(kam) {
        for (const r of this.ringe) { const s = r.zelle * 2; r.uE.value.set(r.zelle, Math.round(kam.x / s) * s, Math.round(kam.z / s) * s, this.n / 2); }
        const t = SPUR_M / SPUR_N, x = Math.round(kam.x / t), z = Math.round(kam.z / t); this.spurRuecken(x, z);
    }
    // ---------- tracks: a map that travels with the player; worms and machines press capsules into it ----------
    spurBau() {
        this.ziel = new T.WebGLRenderTarget(SPUR_N, SPUR_N, { type: T.UnsignedByteType, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); U.tSpur.value = this.ziel.texture;
        const g = new T.InstancedBufferGeometry(), M = 96; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
        this.sA = new T.InstancedBufferAttribute(new Float32Array(M * 4), 4); this.sB = new T.InstancedBufferAttribute(new Float32Array(M * 4), 4); this.sA.setUsage(T.DynamicDrawUsage); this.sB.setUsage(T.DynamicDrawUsage); g.setAttribute('aS', this.sA); g.setAttribute('aW', this.sB);
        const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { tRausch: U.tRausch },
            vertexShader: `attribute vec4 aS,aW;varying vec2 p;varying vec4 s,w;void main(){vec2 a=min(aS.xy,aS.zw)-aW.x*2.1,b=max(aS.xy,aS.zw)+aW.x*2.1;p=mix(a,b,position.xy*.5+.5);s=aS;w=aW;vec2 o=floor((a+b)*.5/${SPUR_M}.)*${SPUR_M}.+vec2(aW.w>1.5?1.:0.,mod(aW.w,2.)>.5?1.:0.)*0.;vec2 q=(p-o)/${SPUR_M}.;q+=vec2(aW.w>1.5?((a+b).x*.5-o.x>${SPUR_M / 2}.?-1.:1.):0.,mod(aW.w,2.)>.5?((a+b).y*.5-o.y>${SPUR_M / 2}.?-1.:1.):0.);gl_Position=vec4(q*2.-1.,0.,1.);}`,
            fragmentShader: `uniform sampler2D tRausch;varying vec2 p;varying vec4 s,w;void main(){vec2 d=s.zw-s.xy;float h=clamp(dot(p-s.xy,d)/max(dot(d,d),1e-4),0.,1.);float e=length(p-s.xy-d*h)/w.x;float n=texture2D(tRausch,p*.031,2.5).r-.47;e+=n*.5;float t=1.-smoothstep(.25,.95,e);float b=exp(-pow((e-1.12)/.30,2.))*(1.+n*1.1);gl_FragColor=vec4(t*w.y,b*w.z,min(1.,max(t,b)),1.);}` });
        this.sMesh = new T.Mesh(g, m); this.sMesh.frustumCulled = false; this.sN = 0; this.sG = g; g.instanceCount = 0; this.sS = new T.Scene(); this.sS.add(this.sMesh);
        this.wK = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.wS = new T.Scene(); this.wM = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: T.CustomBlending, blendEquation: T.ReverseSubtractEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1./255.,1./255.,7./255.,0.);}' })); this.wM.frustumCulled = false; this.wS.add(this.wM);
        this.sx = null; this.weh = 0; const R = this.R, a = R.getRenderTarget(); R.setRenderTarget(this.ziel); R.setClearColor(0, 0); R.clear(); R.setRenderTarget(a);
    }
    spurRuecken(x, z) {
        const M = SPUR_N, h = M / 2; U.uSpurM.value.set(x * SPUR_M / M, z * SPUR_M / M); this.leer = this.leer || [];
        if (this.sx === null || Math.abs(x - this.sx) >= M || Math.abs(z - this.sz) >= M) { this.leer.length = 0; this.leer.push([0, 0, M, M]); }
        else {
            const st = (a, b, quer) => { for (let i = a; i < b;) { const m = ((i % M) + M) % M, n = Math.min(b - i, M - m); this.leer.push(quer ? [0, m, M, n] : [m, 0, n, M]); i += n; } };
            if (x > this.sx) { st(this.sx + h, x + h, 0); } else if (x < this.sx) { st(x - h, this.sx - h, 0); } if (z > this.sz) { st(this.sz + h, z + h, 1); } else if (z < this.sz) { st(z - h, this.sz - h, 1); }
        } this.sx = x; this.sz = z;
    }
    // press a line from a to b: radius of the trough, depth and height of the walls in metres
    druck(ax, az, bx, bz, r, tief, wall) {
        if (Math.abs(bx - this.sx * .5) > 122 || Math.abs(bz - this.sz * .5) > 122) { return; }
        for (let k = 0; k < 4; k++) { if (this.sN >= 96) { return; } const i = this.sN++ * 4; this.sA.array[i] = ax; this.sA.array[i + 1] = az; this.sA.array[i + 2] = bx; this.sA.array[i + 3] = bz; this.sB.array[i] = r; this.sB.array[i + 1] = tief / TIEF; this.sB.array[i + 2] = wall / TIEF; this.sB.array[i + 3] = k; }
    }
    zeichneSpuren(dt) {
        this.weh += dt * (1 + 3 * U.uSturm.value); const w = this.weh > .22; if (!this.sN && !w && !this.leer.length) { return; } const R = this.R, a = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false; R.setRenderTarget(this.ziel);
        if (this.leer.length) { R.setClearColor(0, 0); this.ziel.scissorTest = true; for (const [x, y, b, h] of this.leer) { this.ziel.scissor.set(x, y, b, h); R.setRenderTarget(this.ziel); R.clear(true, false, false); } this.ziel.scissorTest = false; this.ziel.scissor.set(0, 0, SPUR_N, SPUR_N); R.setRenderTarget(this.ziel); this.leer.length = 0; }
        if (w) { this.weh = 0; R.render(this.wS, this.wK); }
        if (this.sN) { this.sG.instanceCount = this.sN; this.sA.clearUpdateRanges(); this.sA.addUpdateRange(0, this.sN * 4); this.sB.clearUpdateRanges(); this.sB.addUpdateRange(0, this.sN * 4); this.sA.needsUpdate = this.sB.needsUpdate = true; R.render(this.sS, this.wK); this.sN = 0; }
        R.setRenderTarget(a); R.autoClear = ac;
    }
}
