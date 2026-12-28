// himmel.js - sky dome, sun, two moons, stars, clouds and the light of the day.
import * as T from '../lib/three.module.js';
import { U, V, RAUSCH, DUNST, KACHEL } from './licht.js';
import { stunde, sturm } from './uhr.js';
import { ss, mix, clamp } from './mathe.js';

// hour: light colour+strength, sky light, ground light, strength, haze far from / towards the sun, glow, middle, zenith, cloud, cloud at the sun
const F = [
    [0, [.42, .55, 1.0, 1.7], [.20, .28, .58], [.16, .14, .20], 1.35, [.050, .066, .125], [.070, .085, .150], [.05, .06, .09], [.034, .052, .125], [.010, .017, .052], [.09, .11, .19], [.18, .20, .30]],
    [4.6, [.42, .55, 1.0, 1.6], [.20, .28, .58], [.16, .14, .20], 1.35, [.060, .070, .130], [.090, .090, .150], [.06, .06, .09], [.040, .058, .135], [.012, .020, .058], [.10, .11, .19], [.20, .19, .28]],
    [5.9, [1.0, .50, .34, 2.6], [.34, .36, .62], [.42, .22, .16], 1.2, [.30, .20, .25], [.84, .40, .26], [.85, .42, .22], [.24, .26, .42], [.045, .075, .20], [.60, .34, .36], [1.5, .75, .50]],
    [7.6, [1.0, .72, .46, 5.0], [.52, .63, .86], [.66, .37, .20], 1.3, [.52, .36, .32], [.86, .52, .31], [.62, .38, .20], [.32, .44, .62], [.070, .16, .36], [.80, .56, .48], [1.5, 1.0, .68]],
    [12, [1.0, .88, .70, 5.6], [.58, .72, .96], [.76, .45, .24], 1.45, [.60, .47, .38], [.84, .62, .42], [.42, .32, .20], [.33, .52, .74], [.070, .20, .46], [.92, .80, .70], [1.35, 1.1, .85]],
    [15.4, [1.0, .77, .50, 5.5], [.56, .67, .90], [.72, .41, .21], 1.35, [.56, .39, .31], [.86, .50, .26], [.60, .36, .16], [.30, .44, .64], [.062, .15, .36], [.82, .58, .46], [1.45, 1.0, .62]],
    [17.2, [1.0, .558, .254, 5.3], [.275, .381, .686], [.434, .117, .025], 1.35, [.50, .30, .25], [.80, .40, .17], [.65, .36, .13], [.26, .36, .52], [.055, .12, .27], [.72, .40, .32], [1.5, .86, .46]],
    [18.7, [1.0, .38, .12, 4.4], [.30, .32, .62], [.42, .13, .05], 1.3, [.38, .20, .22], [.86, .30, .10], [1.0, .42, .12], [.27, .25, .42], [.045, .070, .20], [.68, .28, .27], [1.9, .72, .30]],
    [19.6, [.95, .30, .14, 1.7], [.26, .28, .56], [.26, .12, .12], 1.3, [.19, .12, .19], [.56, .20, .12], [.70, .26, .10], [.17, .16, .32], [.026, .040, .125], [.34, .16, .23], [1.2, .42, .22]],
    [20.8, [.42, .55, 1.0, 1.3], [.20, .28, .58], [.16, .14, .20], 1.3, [.072, .072, .135], [.16, .10, .14], [.12, .07, .08], [.055, .066, .150], [.013, .021, .062], [.12, .11, .20], [.30, .19, .22]],
    [24, null]
]; F[F.length - 1] = [24, ...F[0].slice(1)];
const FL = F.map(z => z.slice(1).flat());

export class Himmel {
    constructor(szene, { schatten = 1024 } = {}) {
        const s = this.sonne = new T.DirectionalLight(0xffffff, 5); s.castShadow = true; s.shadow.mapSize.set(schatten, schatten); s.shadow.bias = -.0008; s.shadow.normalBias = .05; s.shadow.camera.near = 1; szene.add(s, s.target);
        this.halb = new T.HemisphereLight(0xffffff, 0xffffff, 1.3); szene.add(this.halb); this.w = new Float32Array(FL[0].length); this.lr = V(0, 1, 0); this.nacht = 0;
        const m = this.kuppel = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({
            side: T.BackSide, depthWrite: false, depthTest: true, uniforms: { ...U }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
            fragmentShader: `varying vec3 d;uniform vec3 uMond,uMond2,uZenit,uMitte,uWolke,uWolkeS;uniform float uZeit,uNacht,uSturm;${RAUSCH}${DUNST}${KACHEL}
            vec4 mond(vec3 v,vec3 m,float g,vec3 f){float ca=dot(v,m);if(ca<.97)return vec4(0.);float a=acos(clamp(ca,-1.,1.))/g;if(a>1.)return vec4(0.);vec3 q=normalize(cross(m,vec3(0,1,0))),o=cross(q,m);
              vec2 pq=vec2(dot(v,q),dot(v,o))/g;vec3 n=normalize(q*pq.x+o*pq.y-m*sqrt(1.-a*a));float l=max(dot(n,normalize(uSonne*vec3(1.,.7,1.)*(1.-uNacht)+vec3(.55,.5,.35)-m*.35*uNacht)),0.);
              vec4 k=rTri(n*.42+.3,n),k2=rTri(n*1.6,n);float kr=.50+.62*k.r+.30*(k2.g-.45)-.35*smoothstep(.55,.72,k.g);return vec4(f*kr*(l*1.15+.03),smoothstep(1.,.965,a)*(.04+.96*smoothstep(0.,.30,l)));}
            void main(){vec3 v=normalize(d);float y=max(v.y,0.),so=max(dot(v,uSonne),0.);
              vec3 c=mix(uMitte,uZenit,smoothstep(.12,.75,y));c=mix(dunst(v),c,smoothstep(.0,.30,y));
              if(uNacht>.02){vec3 av=abs(v);vec2 q=av.x>av.z?(av.y>av.x?v.xz/av.y:v.zy/av.x+3.):(av.y>av.z?v.xz/av.y:v.xy/av.z+7.);float st=0.;for(int i=0;i<2;i++){vec2 g=q*(i==0?46.:105.),z=floor(g),f=fract(g)-.5;float h=hk(z+float(i)*17.);vec2 o=(vec2(hk(z+3.1),hk(z+7.7))-.5)*.7;float r=length(f-o);st+=step(i==0?.80:.70,h)*smoothstep(i==0?.10:.13,.0,r)*(.35+.65*hk(z+1.7))*(.72+.28*sin(uZeit*(1.+h*3.)+h*90.));}
                 float ms=exp(-pow(dot(v,normalize(vec3(.62,.42,.66)))/.26,2.));vec4 mw=rTri(v*.8,v),mf=rTri(v*2.6,v);float mi=ms*smoothstep(.34,.66,mw.r*.6+mf.g*.4);c+=(vec3(.80,.86,1.)*st*1.5+vec3(.24,.23,.38)*mi*(.55+.5*mf.r)+vec3(.35,.16,.20)*ms*ms*smoothstep(.45,.7,mw.g)*.3)*uNacht*smoothstep(.02,.24,y);}
              vec4 m=mond(v,uMond,.105,mix(vec3(1.,.78,.62),vec3(1.05,1.02,1.1),uNacht));c=mix(c,c*.35+m.rgb*(1.+uNacht*.5),m.a*(.85+.15*uNacht));m=mond(v,uMond2,.036,vec3(.72,.82,1.));c=mix(c,c*.35+m.rgb*(1.+uNacht*.3),m.a*(.85+.15*uNacht));
              c+=uNacht*vec3(.30,.36,.55)*(pow(max(dot(v,uMond),0.),60.)*.20+pow(max(dot(v,uMond),0.),9.)*.05);
              vec2 w=v.xz/(v.y+.13);float wo=rx(vec2(w.x*.052+w.y*.02+uZeit*.00035,w.y*.17))*.62+rx4(vec2(w.x*.15-uZeit*.0006,w.y*.52)).g*.38;wo=smoothstep(.46,.72,wo)*smoothstep(.05,.30,y)*.66*(1.-uSturm);
              c=mix(c,mix(uWolke,uWolkeS,pow(so,2.)),wo*(1.-m.a*.6));
              float ta=1.-uNacht;c+=uDunstG*(pow(so,10.)*.70+pow(so,90.)*1.4)+vec3(1.,.80,.55)*smoothstep(.99945,.99975,so)*9.*ta*(1.-uSturm);
              float sf=uSturm*(1.-smoothstep(.15,.95,y));c=mix(c,dunst(v)*mix(1.,.72+.56*rx(v.xz/(y+.55)*.10+uZeit*vec2(.004,.006)),smoothstep(0.,.16,y)),sf*.94);
              gl_FragColor=vec4(c,1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`
        })); m.frustumCulled = false; m.renderOrder = 8; szene.add(m);
    }
    // light and colours for world time t; mitte = what the shadow map should cover, weite = its half width
    setze(t, mitte, weite) {
        const fi = this.finster || 0, h = stunde(t), w = this.w; let i = 1; while (i < F.length - 1 && F[i][0] < h) { i++; } const a = F[i - 1][0], k = clamp((h - a) / (F[i][0] - a)); for (let j = 0; j < w.length; j++) { w[j] = mix(FL[i - 1][j], FL[i][j], k); if (fi) { w[j] = mix(w[j], FL[9][j] * 1.25, fi); } }
        const st = this.sturm = Math.max(sturm(t), this.zwang || 0), n = this.nacht = Math.max(fi, h < 12 ? 1 - ss(4.7, 5.9, h) : ss(19.5, 20.6, h)); U.uNacht.value = n; U.uSturm.value = st; U.uDichte.value = mix(mix(.66, .74, n), 3.4, st);
        const b = (h - 5.7) / 13.9 * Math.PI, el = Math.sin(clamp(b, 0, Math.PI)) * .92, az = .994 + (b - 2.6) * .55, S = U.uSonne.value;
        const ma = -2.75 + t * .0021, me = .40 + .10 * Math.sin(t * .0031); U.uMond.value.set(Math.sin(ma) * Math.cos(me), Math.sin(me), Math.cos(ma) * Math.cos(me)); const m2 = -2.95 + t * .0046, e2 = .56 + .12 * Math.sin(t * .0042 + 1); U.uMond2.value.set(Math.sin(m2) * Math.cos(e2), Math.sin(e2), Math.cos(m2) * Math.cos(e2));
        // the light changes over from the sun to the big moon while both are weak
        const tag = h > 5.7 && h < 19.75; if (tag) { S.set(Math.sin(Math.PI - az) * Math.cos(el), Math.max(.055, Math.sin(el)), Math.cos(Math.PI - az) * Math.cos(el)).normalize(); } else { S.copy(U.uMond.value); }
        const wechsel = Math.min(1, Math.abs(h - 19.75) / .28, Math.abs(h - 5.7) / .28), q = o => [w[o], w[o + 1], w[o + 2]], sand = [.44, .25, .125], ns = 1 - n * .75, zu = (c, f, g) => c.map((x, j) => mix(x, sand[j] * f * ns, st * g));
        this.sonne.color.setRGB(w[0], w[1], w[2]); this.sonne.intensity = w[3] * wechsel * (1 - .72 * st); let o = 4; const hc = zu(q(o), 1.4, .8); o += 3; const hb = q(o); o += 3; this.halb.color.setRGB(...hc); this.halb.groundColor.setRGB(...hb); this.halb.intensity = w[o++] * (1 + .15 * st);
        U.uDunstA.value.set(...zu(q(o), 1, .95)); o += 3; U.uDunstB.value.set(...zu(q(o), 1.35, .95)); o += 3; U.uDunstG.value.set(...zu(q(o), .5, .8)); o += 3; U.uMitte.value.set(...zu(q(o), 1, .7)); o += 3; U.uZenit.value.set(...zu(q(o), .8, .55)); o += 3; U.uWolke.value.set(...zu(q(o), 1, .8)); o += 3; U.uWolkeS.value.set(...zu(q(o), 1.2, .8));
        // shadow map follows in whole texels, otherwise the edges crawl
        const s = this.sonne, c = s.shadow.camera; if (c.right !== weite) { Object.assign(c, { left: -weite, right: weite, top: weite, bottom: -weite, far: weite * 5 }); c.updateProjectionMatrix(); s.shadow.normalBias = weite * .0011; }
        const r = this.r1 = this.r1 || V(), u = this.r2 = this.r2 || V(), tx = weite * 2 / s.shadow.mapSize.x; r.set(S.z, 0, -S.x).normalize(); u.crossVectors(S, r); const x = Math.round(mitte.dot(r) / tx) * tx, y = Math.round(mitte.dot(u) / tx) * tx, z = mitte.dot(S);
        s.target.position.set(0, 0, 0).addScaledVector(r, x).addScaledVector(u, y).addScaledVector(S, z); s.position.copy(s.target.position).addScaledVector(S, weite * 2.5); s.target.updateMatrixWorld();
    }
}
