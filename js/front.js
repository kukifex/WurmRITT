// front.js - the sandstorm comes as a wall: seen from afar, rolls over the rider, and has a silent eye. All by world time.
import * as T from '../lib/three.module.js';
import { U, DUNST, RAUSCH } from './licht.js';
import { TAG, sturm } from './uhr.js';
import { ss, clamp } from './mathe.js';
import { hoehe } from './gelaende.js';
import { melde } from './ereignis.js';
import { D } from './stand.js';
export const FRONT = [548, 602], AUGE = [626, 640];
export function baue(S) {
    const g = new T.PlaneGeometry(2, 1, 90, 14); g.translate(0, .5, 0); const u = { uW: { value: new T.Vector4() }, uAn: { value: 0 } };
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, ...u }, vertexShader: `uniform vec4 uW;uniform vec2 uWind;uniform float uZeit;uniform sampler2D tRausch;varying vec3 w;varying vec2 q;void main(){q=position.xy;vec2 v=normalize(uWind),s=vec2(-v.y,v.x);float l=q.x*2600.;float n=textureLod(tRausch,vec2(q.x*2.3,q.y*.5+uZeit*.004),1.).r-.47;float bu=n*120.*smoothstep(0.,.3,q.y)+q.y*q.y*150.;vec2 p=uW.xy+s*l+v*(bu-l*l*.00006);w=vec3(p.x,uW.z-30.+q.y*(430.+n*420.),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: `uniform float uAn,uZeit;varying vec3 w;varying vec2 q;${RAUSCH}${DUNST}void main(){vec3 dv=w-cameraPosition;float d=length(dv);vec2 p=vec2(q.x*5.2,w.y/500.);vec2 zi=vec2(uZeit*.002,-uZeit*.010);p+=(rx4(p*.6+zi).rg-.5)*.07;float n=rx(p*.62+zi)*.52+rx4(p*1.5+zi*2.).g*.31+rx4(p*3.1+zi*3.).b*.12+.02;vec2 o=vec2(.03,.075);float n2=rx((p+o)*.62+zi)*.52+rx4((p+o)*1.5+zi*2.).g*.31+rx4((p+o)*3.1+zi*3.).b*.12+.02;float a=smoothstep(1.,.62,q.y+(n-.47)*.8)*smoothstep(1.,.8,abs(q.x))*smoothstep(8.,130.,d)*uAn;if(a<.01)discard;vec3 bl=normalize(dv),du=dunst(bl);float li=clamp(.30+(n-n2)*2.6+q.y*.42+(n-.48)*.8,.05,1.1);vec3 c=mix(du*vec3(.34,.21,.13),du*vec3(1.12,.84,.60),li);c=mix(c,du,clamp(1.-exp(-d*.00012),0.,.35));gl_FragColor=vec4(c,a*.97);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            }` })); m.frustumCulled = false; m.renderOrder = 11; m.visible = false; S.szene.add(m); let auge = false, warn = -1;
    S.teile.push({ schritt() {
        if (!S.laeuft) { return; } const t = S.zeit % TAG, tag = Math.floor(S.zeit / TAG), q = !(S.himmel.zwang > 0); if (q && t > FRONT[0] + 3 && t < FRONT[1] - 10 && warn !== tag) { warn = tag; melde('sturmfront', {}); } const da = t > AUGE[0] + 2 && t < AUGE[1] - 2 && sturm(S.zeit) < .4; if (da && !auge) { melde('auge', { x: S.ich.f.x, z: S.ich.f.z }); } auge = da; S.auge = da;
    }, bild() {
        const t = S.zeit % TAG, an = t > FRONT[0] && t < FRONT[1] + 6; m.visible = an; S.frontNah = 0; if (!an) { return; } const k = S.kam.k.position, w = U.uWind.value, l = Math.hypot(w.x, w.y), p = clamp((t - FRONT[0]) / (FRONT[1] - FRONT[0])), e = 2300 * (1 - p) - 160 * ss(.9, 1, p); u.uW.value.set(k.x - w.x / l * e, k.z - w.y / l * e, hoehe(k.x, k.z), 0); u.uAn.value = ss(0, 6, t - FRONT[0]) * ss(FRONT[1] + 6, FRONT[1], t); S.frontNah = ss(.25, 1, p) * u.uAn.value;
    } }); void D;
}
