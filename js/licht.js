// licht.js - everything the shaders share: global uniforms, haze, noise textures painted on the GPU, dune shadows, material helper.
import * as T from '../lib/three.module.js';
import { WELT } from './orte-daten.js';

export const V = (x, y, z) => new T.Vector3(x, y, z);
export const ROHSTOFFE = {
    A: { name: 'Sonnenharz', c: [.46, .185, .030], d: [.085, .030, .012], g: [1.25, .70, .22], n: [.30, .085, .012] }, B: { name: 'Blitzglas', c: [.42, .45, .25], d: [.10, .10, .055], g: [1.10, 1.15, .80], n: [.05, .07, .035] },
    C: { name: 'Kupferbluete', c: [.33, .085, .030], d: [.045, .21, .185], g: [.75, .42, .28], n: [.05, .012, .005] }, D: { name: 'Goldstaub', c: [.62, .39, .085], d: [.16, .085, .030], g: [1.7, 1.15, .42], n: [.14, .075, .012] }
};
export const ROH = ROHSTOFFE[new URLSearchParams(location.search).get('roh')] || ROHSTOFFE.C;
// a lump of it, drawn on a square: broken facets, dark edge, light that shines through from behind
export const BROCKEN = `uniform vec3 uRoC,uRoD,uRoG,uRoN;
vec4 brocken(vec2 q,float s,float zeit,float nacht){float w=atan(q.y,q.x)+s*2.4,k=6.28319/7.,f=floor(w/k+.5),r=length(q)*cos(w-f*k)/.66;float a=smoothstep(1.,.93,r);float fa=fract(sin(f*12.9+s*78.2)*437.5),in_=step(r,.52),hl=mix(.45+.75*fa,.95+.35*sin(s*9.),in_)+.35*q.y;
  vec3 c=mix(uRoC*1.55*hl,uRoD*1.3,smoothstep(.80,.97,r)*.85);c+=uRoG*.16*(1.-r)*(1.-nacht);float bl=pow(max(0.,sin(zeit*1.7+s*31.)),40.);float st=max(0.,1.-abs(q.x-.1)*9.-abs(q.y-.14)*1.6)+max(0.,1.-abs(q.y-.14)*9.-abs(q.x-.1)*1.6);c*=mix(1.,.30,nacht);c+=uRoG*st*st*bl*1.3*(1.-nacht*.7)+uRoN*nacht*(.6+.4*sin(zeit*1.3+s*7.))*(1.-r*.6);return vec4(c,a);}`;
export const U = {
    uRoC: { value: new T.Vector3(...ROH.c) }, uRoD: { value: new T.Vector3(...ROH.d) }, uRoG: { value: new T.Vector3(...ROH.g) }, uRoN: { value: new T.Vector3(...ROH.n) },
    uZeit: { value: 0 }, uSonne: { value: V(.8, .3, -.52).normalize() }, uMond: { value: V(-.33, .37, -.92).normalize() }, uMond2: { value: V(-.12, .5, -.93).normalize() },
    uDunstA: { value: V(.5, .3, .25) }, uDunstB: { value: V(.8, .4, .17) }, uDunstG: { value: V(.65, .36, .13) }, uDichte: { value: 1 },
    uZenit: { value: V(.055, .12, .27) }, uMitte: { value: V(.26, .36, .52) }, uNacht: { value: 0 }, uSturm: { value: 0 }, uWolke: { value: V(.72, .4, .32) }, uWolkeS: { value: V(1.5, .86, .46) }, uBlitz: { value: 0 },
    tHoehe: { value: null }, tOben: { value: null }, tRausch: { value: null }, tSpur: { value: null }, uSpurM: { value: new T.Vector2() },
    uBeule: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 1)) }, uWelle: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, -99, 0)) }, uBoe: { value: 0 }, uTrichter: { value: new T.Vector4(0, 0, 0, 1) }, uWind: { value: new T.Vector2(.55, .83) }, uTempo: { value: 0 }
};

// glow of the ten brightest crystal groups in the caves (xyz, fall-off) and their colour
export const kristallLicht = { value: Array.from({ length: 10 }, () => new T.Vector4(0, -999, 0, 0)) }, kristallFarbe = { value: Array.from({ length: 10 }, () => new T.Vector3()) };

// ---------- shared shader text ----------
export const RAUSCH = `
uniform sampler2D tRausch;
float rx(vec2 p){return texture2D(tRausch,p).r;} vec4 rx4(vec2 p){return texture2D(tRausch,p);}
float r3(vec3 p){return texture2D(tRausch,p.xz+p.y*vec2(.37,.71)).r;}
// noise for a surface in space without stretching: three projections
vec4 rTri(vec3 p,vec3 n){vec3 w=abs(n);w=w*w*w;w/=w.x+w.y+w.z;return texture2D(tRausch,p.zy)*w.x+texture2D(tRausch,p.xz)*w.y+texture2D(tRausch,p.xy)*w.z;}`;
export const DUNST = `
uniform vec3 uSonne,uDunstA,uDunstB,uDunstG;uniform float uDichte,uBlitz;
vec3 dunst(vec3 d){float s=max(dot(d,uSonne),0.);return mix(uDunstA,uDunstB,smoothstep(-.2,.8,s))+uDunstG*pow(s,7.)+uBlitz*vec3(.22,.20,.26);}
float dunstMenge(vec3 dv,float y){float e=length(dv),hh=exp(-max(y,0.)*.011);return clamp(1.-exp(-pow(e*.0021*uDichte,1.25)*(.35+.85*hh)),0.,.985);}`;
export const HOEHE = `
uniform sampler2D tHoehe,tOben;
float hRoh(ivec2 i){return texelFetch(tHoehe,clamp(i,ivec2(0),ivec2(${WELT / 2 - 1})),0).r;}
float hLin(vec2 p){vec2 q=(p+${WELT / 2}.)*.5,f=fract(q);ivec2 i=ivec2(floor(q));return mix(mix(hRoh(i),hRoh(i+ivec2(1,0)),f.x),mix(hRoh(i+ivec2(0,1)),hRoh(i+ivec2(1,1)),f.x),f.y);}
float hFein(vec2 p){vec2 q=(p+${WELT / 2}.)*.5,f=fract(q);ivec2 i=ivec2(floor(q));vec2 a=1.-f;vec4 wx=vec4(a.x*a.x*a.x,4.-6.*f.x*f.x+3.*f.x*f.x*f.x,4.-6.*a.x*a.x+3.*a.x*a.x*a.x,f.x*f.x*f.x)/6.,wy=vec4(a.y*a.y*a.y,4.-6.*f.y*f.y+3.*f.y*f.y*f.y,4.-6.*a.y*a.y+3.*a.y*a.y*a.y,f.y*f.y*f.y)/6.;
  float s=0.;for(int k=0;k<4;k++){float z=0.;for(int j=0;j<4;j++)z+=hRoh(i+ivec2(j-1,k-1))*wx[j];s+=z*wy[k];}return s;}
// shadow of dunes and of the big rocks: march over the height map towards the sun, soft edge grows with distance
float gelSchatten(vec3 p,vec3 l,float start){float s=1.,t=start;for(int i=0;i<13;i++){vec3 q=p+l*t;float h=max(
#ifdef SAND
hLin(q.xz)
#else
hRoh(ivec2((q.xz+${WELT / 2 + 1}.)*.5))
#endif
,texture2D(tOben,(q.xz+${WELT / 2}.)/${WELT}.).r*128.-28.5);s=min(s,.5+(q.y-h)/(1.2+t*.045));t*=1.42;}return smoothstep(0.,1.,s);}`;

// ---------- replaced chunks: haze instead of fog, dune shadow in the light ----------
const C = T.ShaderChunk;
C.fog_pars_vertex = `#ifdef USE_FOG
varying vec3 vWelt;varying vec3 vObj;
#endif
#if defined(GEL_SCHATTEN)||defined(FUSS)
${HOEHE}
#endif
#ifdef GEL_SCHATTEN
varying float vSchatt;uniform vec3 uSonne;
#endif
#ifdef FUSS
varying float vFuss;
#endif`;
C.fog_vertex = `#ifdef USE_FOG
 vObj=transformed;
 #ifdef USE_INSTANCING
 vWelt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 vWelt=(modelMatrix*vec4(transformed,1.)).xyz;
 #endif
 #ifdef GEL_SCHATTEN
 vSchatt=gelSchatten(vWelt,uSonne,GEL_SCHATTEN);
 #endif
 #ifdef FUSS
 vFuss=vWelt.y-hLin(vWelt.xz);
 #ifdef GEL_SCHATTEN
 {float fk=1.-smoothstep(.2,2.6,vFuss);if(fk>0.){
 #ifdef USE_INSTANCING
 vec3 na=mat3(modelMatrix*instanceMatrix)*objectNormal;
 #else
 vec3 na=mat3(modelMatrix)*objectNormal;
 #endif
 na.y=0.;na=normalize(na+vec3(1e-4,0.,0.));vec3 p2=vWelt+na*5.;p2.y=hLin(p2.xz)+.4;vSchatt=mix(vSchatt,gelSchatten(p2,uSonne,2.2),fk);}}
 #endif
 #endif
#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vWelt;varying vec3 vObj;uniform float uZeit;
${RAUSCH}
${DUNST}
#endif
#ifdef GEL_SCHATTEN
varying float vSchatt;
#endif
#ifdef FUSS
varying float vFuss;
#endif`;
C.fog_fragment = '';
// the haze is mixed in before tone mapping, so that far things melt into exactly the colour of the sky
C.tonemapping_fragment = `#if defined(USE_FOG)&&!defined(OHNE_DUNST)
{vec3 dv=vWelt-cameraPosition;gl_FragColor.rgb=mix(gl_FragColor.rgb,dunst(normalize(dv)),dunstMenge(dv,vWelt.y));}
#endif
`+C.tonemapping_fragment;
C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
#ifdef GEL_SCHATTEN
 directLight.color*=vSchatt;
#endif
#ifdef INNEN
 directLight.color*=innen;
#endif`);
export const nebel = new T.Fog(0, 1, 2);

// give a three.js material our uniforms and own shader parts
let nr = 0;
export function stoff(mat, { pars = '', vpars = '', vert = '', normalV = '', farbe = '', normal = '', ende = '', uniforms = {}, defines = {}, name = 'm' + nr++ } = {}) {
    mat.fog = true; mat.defines = { ...(mat.defines || {}), ...defines };
    mat.onBeforeCompile = q => {
        Object.assign(q.uniforms, U, uniforms);
        q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\n' + vpars);
        if (vert) { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', vert); }
        if (normalV) { q.vertexShader = q.vertexShader.replace('#include <beginnormal_vertex>', normalV); }
        q.fragmentShader = q.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + pars);
        if (farbe) { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + farbe); }
        if (normal) { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_maps>', normal); }
        if (ende) { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', ende + '\n#include <opaque_fragment>'); }
    };
    mat.customProgramCacheKey = () => name; return mat;
}

// ---------- textures painted once at the start ----------
const VOLL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const KACHEL = `
float hk(vec2 p){p=fract(p*vec2(.1031,.1030)+.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*31.7);}
float tn(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hk(mod(i,n)),hk(mod(i+vec2(1,0),n)),f.x),mix(hk(mod(i+vec2(0,1),n)),hk(mod(i+vec2(1,1),n)),f.x),f.y);}
float tf(vec2 p,vec2 n){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*tn(p,n);p*=2.;n*=2.;a*=.5;}return s;}`;
export function malen(R, b, h, frag, { uniforms = {}, typ = T.UnsignedByteType, mip = true, aniso = 4 } = {}) {
    const z = new T.WebGLRenderTarget(b, h, { type: typ, generateMipmaps: mip, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, anisotropy: aniso });
    const m = new T.ShaderMaterial({ vertexShader: VOLL, fragmentShader: 'varying vec2 vUv;' + KACHEL + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false;
    const s = new T.Scene(); s.add(q); const alt = R.getRenderTarget(); R.setRenderTarget(z); R.render(s, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); R.setRenderTarget(alt); m.dispose(); q.geometry.dispose(); return z.texture;
}
export function grundTexturen(R) {
    U.tRausch.value = malen(R, 512, 512, 'void main(){vec2 p=vUv;gl_FragColor=vec4(tf(p*8.,vec2(8.)),tf(p*8.+vec2(3.,5.)*8.+.37,vec2(8.)),tn(p*96.,vec2(96.))*.6+tn(p*192.+.5,vec2(192.))*.4,tf(p*24.+.21,vec2(24.)));}');
}
