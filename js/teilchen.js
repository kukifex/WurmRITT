// teilchen.js - all dust, spray, sparks and smoke in one draw call. The shader moves them; a slot is written only when it is born.
import * as T from '../lib/three.module.js';
import { U, malen, DUNST, HOEHE } from './licht.js';
import { wurmLicht } from './wurm.js';

export const STAUB = 0, GLUT = 1, RAUCH = 2, FUNKE = 3, KRISTALL = 4;
export class Teilchen {
    constructor(R, szene, max = 900) {
        this.max = max; this.i = 0; this.menge = 1; this.zeit = 0; this.a = this.b = 0; const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = max;
        this.t = ['aP', 'aV', 'aG', 'aF'].map(n => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }); for (let i = 0; i < max; i++) { this.t[0].array[i * 4 + 3] = -1e6; }
        const tex = malen(R, 512, 512, `float wn(vec2 p,float k){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*tn(p+k*7.3,vec2(97.));p=p*2.03+3.1;a*=.5;}return s;}
            void main(){vec2 z=floor(vUv*2.),p=fract(vUv*2.)*2.-1.;float k=z.x+z.y*2.+1.,d=length(p);float n=wn(p*2.2+4.,k),n2=wn(p*4.2+9.,k+5.);float a=smoothstep(1.,.12,d+(n-.47)*1.55)*(.30+.95*n2)*smoothstep(1.,.86,d);float h=wn(p*2.2+4.+vec2(-.16,.22),k);gl_FragColor=vec4(clamp(.5+(n-h)*3.2,0.,1.),n2,0.,a);}`);
        this.u = { uT: { value: 0 }, tPuff: { value: tex }, uLs: { value: new T.Vector3(1, 1, 1) }, uLh: { value: new T.Vector3(1, 1, 1) } };
        const m = new T.ShaderMaterial({
            transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, ...this.u },
            vertexShader: `attribute vec4 aP,aV,aG,aF;uniform float uT;uniform vec2 uWind;uniform float uSturm;varying vec2 vU,vA;varying vec4 vF;varying vec3 vW;varying float vK,vB,vR;${HOEHE}
              void main(){float t=uT-aP.w,l=aV.w,u=t/l;if(u<0.||u>1.){gl_Position=vec4(2.,2.,2.,1.);return;}float k=floor(aG.z),zf=fract(aG.z);bool fu=k>2.5&&k<3.5;
                float zug=k<.5?1.9:k<1.5?.4:k<2.5?.35:.5;vec3 p=aP.xyz+aV.xyz*(1.-exp(-zug*t))/zug;p.y+=(k<.5?-1.6:k<2.5?.0:-7.5)*t*t*.5*(k<.5?exp(-t*.6):1.);p.xz+=uWind*t*(k<.5?1.3:k>1.5&&k<2.5?3.2:0.)*(1.+uSturm*4.);
                float g=mix(aG.x,aG.y,1.-(1.-u)*(1.-u));vec4 m=viewMatrix*vec4(p,1.);float w=aG.w+t*(zf-.5)*.7,c=cos(w),s=sin(w);vec2 q=position.xy;vec2 e=mat2(c,s,-s,c)*q;
                if(fu){vec3 vv=mat3(viewMatrix)*(aV.xyz*exp(-zug*t)+vec3(0.,-7.5*t,0.));vec2 r=normalize(vv.xy+1e-4);e=r*q.x*(1.+length(vv.xy)*.10)+vec2(-r.y,r.x)*q.y;}
                m.xy+=e*g;vec4 wp=vec4(0.);vW=(vec4(m.xyz-viewMatrix[3].xyz,0.)*viewMatrix).xyz;float nah=smoothstep(1.2,4.+g*.8,-m.z);float ein=smoothstep(0.,k<.5?.10:.05,u);vF=aF;vF.a*=ein*pow(1.-u,k<.5?1.15:1.)*nah;vK=k;vR=g;
                vU=(position.xy*.5+.5)*.5+vec2(zf<.5?0.:.5,fract(zf*2.)<.5?0.:.5);vA=position.xy;vB=(k<.5||(k>1.5&&k<2.5))?vW.y-hLin(vW.xz):99.;gl_Position=projectionMatrix*m;}`,
            fragmentShader: `uniform sampler2D tPuff;uniform vec3 uLs,uLh;varying vec2 vU,vA;varying vec4 vF;varying vec3 vW;varying float vK,vB,vR;${DUNST}
              void main(){vec3 dv=vW-cameraPosition,bl=normalize(dv);float dk=-1.;float nb=dunstMenge(dv,vW.y);
                if(vK<.5||(vK>1.5&&vK<2.5)){vec4 x=texture2D(tPuff,vU);float a=x.a*vF.a*smoothstep(-.05,.5+vR*.28,vB);if(a<.004)discard;float so=max(dot(bl,uSonne),0.);float li=clamp(.40+.62*(x.r-.5)+vA.y*.16,0.,1.);vec3 c=vF.rgb*(uLh*(.95+.2*x.g)+uLs*(li+.45*pow(so,5.)));c=mix(c,dunst(bl),nb);gl_FragColor=vec4(c,1.);dk=a;}
                else{float d=length(vA);float a=vK>2.5&&vK<3.5?smoothstep(1.,.2,d):vK>3.5?smoothstep(1.,.0,abs(vA.x)*2.2+abs(vA.y)):pow(max(0.,1.-d),2.4);gl_FragColor=vec4(vF.rgb*a*vF.a*(1.-nb),0.);}
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                if(dk>=0.)gl_FragColor=vec4(gl_FragColor.rgb*dk,dk);     // multiply by the cover only after the colour conversion
              }` });
        this.fertig = () => { this.a = this.i; this.b = 0; }; this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; szene.add(this.mesh);
    }
    neu(k, x, y, z, vx, vy, vz, g0, g1, leben, r, gr, b, a) {
        const i = this.i * 4, [p, v, g, f] = this.t; this.i = (this.i + 1) % this.max; this.b++; p.array[i] = x; p.array[i + 1] = y; p.array[i + 2] = z; p.array[i + 3] = this.zeit; v.array[i] = vx; v.array[i + 1] = vy; v.array[i + 2] = vz; v.array[i + 3] = leben; g.array[i] = g0; g.array[i + 1] = g1; g.array[i + 2] = k + Math.random() * .98; g.array[i + 3] = Math.random() * 6.28; f.array[i] = r; f.array[i + 1] = gr; f.array[i + 2] = b; f.array[i + 3] = a;
    }
    // sand: hell 0..1 = from red-brown to pale; tint of the player's colour is mixed in by the caller
    sand(x, y, z, vx, vy, vz, g0, g1, leben, hell, a) { this.neu(STAUB, x, y, z, vx, vy, vz, g0, g1, leben, .60 + .24 * hell, .385 + .20 * hell, .225 + .165 * hell, a); }
    setze(zeit, himmel) {
        this.zeit = zeit; this.u.uT.value = zeit; const s = himmel.sonne, h = himmel.halb; this.u.uLs.value.set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.intensity * .27); this.u.uLh.value.set((h.color.r + h.groundColor.r) * .5, (h.color.g + h.groundColor.g) * .5, (h.color.b + h.groundColor.b) * .5).multiplyScalar(h.intensity * .52);
        wurmLicht.value.copy(this.u.uLh.value).multiplyScalar(1.1).addScaledVector(this.u.uLs.value, .75);
        if (!this.b) { return; } this.mesh.onAfterRender = this.fertig; const n = this.max, b = Math.min(this.b, n), a = this.a; for (const t of this.t) { t.clearUpdateRanges(); if (a + b <= n) { t.addUpdateRange(a * 4, b * 4); } else { t.addUpdateRange(a * 4, (n - a) * 4); t.addUpdateRange(0, (a + b - n) * 4); } t.needsUpdate = true; } // kept until the picture is really drawn (onAfterRender)
    }
}

// grains racing past the camera: a box of points that wraps around it; stretched by the speed
export class Koerner {
    constructor(szene, n = 420) {
        const g = new T.InstancedBufferGeometry(), p = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) { p[i] = Math.random(); } g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aO', new T.InstancedBufferAttribute(p, 4)); g.instanceCount = n; this.g = g; this.n = n;
        this.u = { uV: { value: new T.Vector3() }, uW: { value: new T.Vector3() }, uSt: { value: 0 }, uF: { value: new T.Vector3(1.4, .85, .45) } };
        this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, ...this.u }, vertexShader: `attribute vec4 aO;uniform vec3 uV,uW;uniform float uSt;varying vec2 q;varying float a;${HOEHE}void main(){vec3 B=vec3(44.,20.,44.);vec3 p=mod(aO.xyz*B+uW-cameraPosition,B)-B*.5+cameraPosition;p.y+=2.;vec4 m=viewMatrix*vec4(p,1.);vec3 v=mat3(viewMatrix)*uV*.016;vec2 r=v.xy;float l=length(r);r=l>1e-4?r/l:vec2(1.,0.);float g=(.006+.013*aO.w)*(1.+uSt*.6);m.xyz+=v*position.x*.45;m.xy+=r*position.x*g+vec2(-r.y,r.x)*position.y*g;q=position.xy;float b=p.y-hLin(p.xz);a=uSt*smoothstep(.0,.6,b)*smoothstep(22.,12.,-m.z)*smoothstep(.6,2.5,-m.z)*(.3+.7*aO.w)*smoothstep(14.,3.,b);gl_Position=projectionMatrix*m;}`,
            fragmentShader: `uniform vec3 uF;varying vec2 q;varying float a;void main(){float d=(1.-q.x*q.x)*(1.-q.y*q.y);gl_FragColor=vec4(uF*d*a,1.);
            #include <colorspace_fragment>
            }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; szene.add(this.mesh);
    }
    setze(dt, vx, vy, vz, tempo, himmel) { const w = U.uWind.value, s = 3 + U.uSturm.value * 26, u = this.u; u.uW.value.x += w.x * s * dt; u.uW.value.z += w.y * s * dt; u.uW.value.y += Math.sin(u.uW.value.x * .05) * dt * .6; u.uV.value.set(w.x * s - vx, -vy * .6, w.y * s - vz); u.uSt.value = Math.min(1.5, .16 + tempo * tempo * .75 + U.uSturm.value * .9); const l = himmel.sonne; u.uF.value.set(l.color.r, l.color.g * .9, l.color.b * .8).multiplyScalar(l.intensity * .17); }
}
