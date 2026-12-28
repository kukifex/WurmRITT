// krone.js - closed sheets of sand: the crown that shoots up where a worm breaks through the ground, sand on the glass, glare of the sun.
import * as T from '../lib/three.module.js';
import { U, DUNST, HOEHE, RAUSCH, V } from './licht.js';
import { imLicht } from './gelaende.js';
import { ss, folge } from './mathe.js';

const NU = 72, NV = 10, G = 11;
export class Kronen {
    constructor(szene, licht, max = 8) {
        this.max = max; this.i = 0; const p = [], ix = [], g = this.g = new T.InstancedBufferGeometry(); for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { p.push(i / NU, j / NV, 0); }
        for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i; ix.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix);
        this.a = ['aA', 'aB', 'aC'].map(n => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }); for (let i = 0; i < max; i++) { this.a[0].array[i * 4 + 3] = -1e6; } g.instanceCount = max;
        // every point of the sheet flies its own arc; fingers come from the noise around the ring, holes open while it falls
        const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, uLs: licht.uLs, uLh: licht.uLh, uJetzt: { value: 0 } },
            vertexShader: `attribute vec4 aA,aB,aC;uniform float uJetzt;uniform sampler2D tRausch;varying vec4 vK;varying vec3 vW,vC,vN;varying float vH;${HOEHE}
              void main(){float t=uJetzt-aA.w,R=aB.x,k=aB.y,v=position.y;if(t<0.||t>2.9){gl_Position=vec4(2.,2.,2.,1.);return;}float w=position.x*6.28319;vec2 c=vec2(cos(w),sin(w));float vo=dot(c,aB.zw),sa=aA.w*.37;
                float n1=textureLod(tRausch,c*.10+sa,0.).r,n2=textureLod(tRausch,c*.21+sa*1.7,0.).g,g=1.+R*.17;float fi=clamp(1.+(n1-.5)*1.3+(n2-.5)*1.7,.6,1.5);
                float vy=(8.+9.*k)*g*.66*fi*(.85+.25*vo)*v,va=(3.+4.5*k)*g*(.7+.7*n2)*(1.+.55*vo)*v;vec3 p=aA.xyz;p.xz+=c*(R*(.95+.25*v)+va*t)+aB.zw*aC.w*.20*t*v;p.y+=vy*t-${(G / 2).toFixed(1)}*t*t*smoothstep(0.,.25,v)-.3;
                float bo=hLin(p.xz);vH=p.y-bo;if(v<.05)p.y=min(p.y,bo+.1);vK=vec4(position.x,v,t,sa);vC=aC.rgb;vN=normalize(vec3(c.x,.35,c.y));vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
            fragmentShader: `uniform vec3 uLs,uLh;uniform float uNacht;varying vec4 vK;varying vec3 vW,vC,vN;varying float vH;${RAUSCH}${DUNST}
              void main(){float u=vK.x,v=vK.y,t=vK.z,s=vK.w;float n=rx(vec2(u*2.,v*.30-t*.11+s))*.5+rx4(vec2(u*5.,v*.9-t*.26+s)).g*.5,ko=rx4(vec2(u*17.,v*4.-t*.9+s)).b;
                float er=mix(.12,.74,smoothstep(.15,2.4,t))+v*.16*smoothstep(0.,.6,t);float kr=fract(sin(dot(floor(vec2(u*900.,v*150.-t*30.)),vec2(12.9898,78.233)))*43758.5453);float a=smoothstep(er,er+.24,n+.05+(ko-.5)*.34);a*=mix(1.,smoothstep(.25,.75,kr+a*.55),smoothstep(.15,.8,v+t*.35));a*=smoothstep(.0,1.1,vH+.35)*smoothstep(1.,.45,v+(n-.5)*.9+(ko-.5)*.5)*smoothstep(0.,.05,t);
                vec3 dv=vW-cameraPosition,bl=normalize(dv);a*=smoothstep(5.,20.,length(dv))*.94;if(a<.01)discard;float so=max(dot(bl,uSonne),0.),li=clamp(.40+.42*dot(vN*(gl_FrontFacing?1.:-1.),uSonne)+(n-.5)*2.4+(ko-.5)*1.1+v*.25,.0,1.5);
                vec3 c=vC*(uLh*1.02+uLs*(li+.55*pow(so,4.)*(1.-a*.5)));c+=vec3(.03,.50,.78)*uNacht*(1.-v)*ko*ko*exp(-t*1.4)*1.2;c=mix(c,dunst(bl),dunstMenge(dv,vW.y));gl_FragColor=vec4(c,1.);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                gl_FragColor=vec4(gl_FragColor.rgb*a,a);}` });
        this.u = m.uniforms.uJetzt; this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 19.5; szene.add(this.mesh); this.bis = -9;
    }
    neu(zeit, x, y, z, R, k, dx, dz, v, r, g, b) { const i = this.i++ % this.max * 4, [A, B, C] = this.a; A.array.set([x, y, z, zeit], i); B.array.set([R, k, dx, dz], i); C.array.set([r, g, b, v], i); A.needsUpdate = B.needsUpdate = C.needsUpdate = true; this.bis = zeit + 3; }
    setze(zeit) { this.u.value = zeit; this.mesh.visible = zeit < this.bis; }
}

// sand thrown against the glass: sticks, slides, falls off. And the glare when the sun stands free in the picture.
export class Linse {
    constructor(szene, licht) {
        const q = new T.PlaneGeometry(2, 2); this.k = 0; this.s = 0; this.uA = { value: 0 }; this.uS = { value: 0 }; this.uV = { value: 1 };
        this.sand = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, uLs: licht.uLs, uLh: licht.uLh, uA: this.uA, uSa: this.uS, uV: this.uV }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
            fragmentShader: `uniform vec3 uLs,uLh;uniform float uA,uSa,uV;varying vec2 q;${RAUSCH}
              void main(){vec2 p=vec2(q.x*uV,q.y);float t=1.-uA,r=length(q*vec2(.80,.92));p.y+=t*t*.55*(.5+rx(vec2(p.x*.8,uSa)));float n=rx(p*.23+uSa)*.42+rx4(p*.71+uSa*1.7).g*.33+rx4(p*1.9+uSa).b*.25;
                float th=mix(.80,.47,pow(uA,.8))-smoothstep(.45,1.35,r)*.17+smoothstep(.95,.15,r)*.20;float a=smoothstep(th,th+.055,n),d=smoothstep(th,th+.16,n);float ko=fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453);vec3 c=vec3(.80,.50,.27)*(uLh*.8+uLs*.34)*(.66+.22*ko+.30*d);a*=(.45+.42*d);a=max(a,uA*uA*.26*smoothstep(.2,1.1,r));gl_FragColor=vec4(c,a);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
              }` })); this.sand.frustumCulled = false; this.sand.renderOrder = 40; this.sand.visible = false; szene.add(this.sand);
        this.uTi = { value: 0 }; this.tief = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, uTi: this.uTi, uV: this.uV, uLs: licht.uLs }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
            fragmentShader: `uniform float uTi,uV,uTempo,uZeit;uniform vec3 uLs;varying vec2 q;${RAUSCH}
              // rushing through the sand: grains stream out of the middle, veins of glimmer flare up, a little daylight from above
              void main(){vec2 p=vec2(q.x*uV,q.y+.05);float r=length(p)+.02,w=atan(p.y,p.x)/6.28319,l=log(r);float t=uZeit*(.25+uTempo*1.1);float a=rx(vec2(w*2.,l*.22-t*.5))*.6+rx4(vec2(w*6.,l*.5-t*1.1)).g*.4,k=rx4(vec2(w*31.,l*1.3-t*2.2)).b;vec3 c=mix(vec3(.035,.014,.006),vec3(.42,.19,.07),smoothstep(.30,.72,a)*smoothstep(.0,1.1,r))*(.7+.6*k);c+=vec3(.9,.5,.2)*smoothstep(.66,.80,k)*.30*smoothstep(.1,.8,r);
                float ad=smoothstep(.022,.0,abs(rx(vec2(w*2.+.2,l*.16-t*.4))-rx4(vec2(w*2.+.6,l*.16-t*.4)).g));c+=vec3(1.2,.16,.8)*ad*.55*smoothstep(.05,.5,r);c+=uLs*vec3(.10,.05,.02)*smoothstep(-.1,1.3,q.y);c*=smoothstep(1.9,.5,r);gl_FragColor=vec4(c,uTi);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
              }` })); this.tief.frustumCulled = false; this.tief.renderOrder = 38; this.tief.visible = false; szene.add(this.tief);
        this.uO = { value: new T.Vector4(0, 0, 1, 0) }; this.glanz = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, uLs: licht.uLs, uO: this.uO }, vertexShader: 'varying vec2 q;uniform vec4 uO;void main(){q=position.xy;gl_Position=vec4(uO.xy+position.xy*vec2(1.5*uO.z,1.5),0.,1.);}',
            fragmentShader: `uniform vec3 uLs;uniform vec4 uO;varying vec2 q;void main(){float d=length(q),w=atan(q.y,q.x);float a=pow(max(0.,1.-d),3.)*.30+pow(max(0.,1.-d*2.6),3.)*.30+pow(max(0.,1.-abs(q.y)*26.),2.)*pow(max(0.,1.-abs(q.x)),2.5)*.22+pow(max(0.,1.-d),4.)*pow(.5+.5*sin(w*7.+.6),6.)*.22;gl_FragColor=vec4(uLs*vec3(1.,.80,.56)*a*uO.w*.46,1.);
            #include <colorspace_fragment>
            }` })); this.glanz.frustumCulled = false; this.glanz.renderOrder = 39; this.glanz.visible = false; szene.add(this.glanz); this.o = V();
    }
    wirf(k) { if (k > this.k) { this.k = Math.min(1, k); this.uS.value = Math.random() * 7; } }
    setze(dt, kam, tief = 0) {
        this.uTi.value = tief; this.tief.visible = tief > .01;
        this.k = Math.max(0, this.k - dt * (.55 + .75 * this.k)); this.uA.value = this.k; this.uV.value = kam.aspect; this.sand.visible = this.k > .01;
        const s = U.uSonne.value, c = kam.position; this.o.copy(s).multiplyScalar(900).add(c).project(kam); const x = this.o.x, y = this.o.y, da = this.o.z < 1 && Math.abs(x) < 1.3 && Math.abs(y) < 1.3 && U.uNacht.value < .5, ziel = da ? imLicht(c.x, c.y, c.z, s) * ss(1.3, .7, Math.max(Math.abs(x), Math.abs(y))) * (1 - U.uSturm.value) * (1 - U.uNacht.value * 2) : 0; this.s = folge(this.s, ziel, 7, dt); this.uO.value.set(x, y, 1 / kam.aspect, this.s); this.glanz.visible = da && this.s > .01;
    }
}
