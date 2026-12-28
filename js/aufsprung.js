// aufsprung.js - getting onto the worm: waiting, run-up with real strides, throwing the reins, the leap, a hard landing on the flank,
// climbing up, standing up. Works out place, direction and pose of the rider for time e.t; e.T1 is the moment of the leap.
import * as T from '../lib/three.module.js';
import { hoehe } from './gelaende.js';
import { clamp, ss, mix, TAU } from './mathe.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), LAUF = 7.6, AN = .34, LZ = 1.95, FLUG = .62; // speed of the run, time to reach it, length of run-up, time in the air
export const weg = t => { const u = clamp(t, 0, LZ); return LAUF * (u - AN * (1 - Math.exp(-u / AN))); }, WEG = weg(LZ);
export const neuePose = () => ({ w: 1, hock: 0, vor: .1, hub: 0, v: 0, ph: 0, hand: [V(), V()], fuss: [V(), V()], kipp: [0, 0] });
const p0 = V(), fl = V(), ba = V(), n = V(), rx = V(), m = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), Y = V(0, 1, 0);

// one leg of the run: stance = the foot stays on the sand and slides back under the body, swing = heel up, knee forward
function schritt(ph, aus) { const u = ((ph / TAU) % 1 + 1) % 1, S = .36; if (u < S) { const k = u / S; aus.z = mix(-.40, .52, k); aus.y = .11 + .10 * ss(.7, 1, k); return mix(-.18, .75, k); } const k = (u - S) / (1 - S); aus.z = mix(.52, -.40, ss(0, 1, k)) - .10 * Math.sin(k * Math.PI); aus.y = .11 + .50 * Math.sin(Math.min(1, k * 1.25) * Math.PI) * (1 - .35 * k) + .10 * (1 - k); return mix(.9, -.25, ss(.1, .8, k)); }

export function aufsprung(r, e, mitte, vorn, rechts, oben, R) {
    const t = e.t, T1 = e.T1, P = e.P, lz = t - (T1 - LZ), tr = clamp(lz, 0, LZ), d = weg(tr), vr = lz <= 0 ? 0 : LAUF * (1 - Math.exp(-tr / AN)), uf = clamp((t - T1) / FLUG), nach = t - T1 - FLUG;
    // ---------- place ----------
    p0.set(e.g.x + 1.5 * ss(.4, LZ, tr), 0, e.g.z - d); p0.y = hoehe(p0.x, p0.z);
    const th0 = mix(.42, 1.12, ss(1.3, 3.2, R)), kl = clamp((nach - .26) / .95), stufe = clamp(kl + .055 * Math.sin(kl * 3 * TAU)), th = th0 * (1 - stufe) + .16 * (nach > 0 ? Math.exp(-nach * 6) * Math.sin(Math.min(1, nach * 9) * Math.PI) : 0), rr = R * .985 - .05;
    fl.copy(mitte).addScaledVector(rechts, -Math.sin(th) * rr).addScaledVector(oben, Math.cos(th) * rr);
    if (t < T1) { r.pos.copy(p0); } else if (uf < 1) { const s = t - T1; ba.set(p0.x + 2.4 * s, p0.y + (4.7 + R * .75) * s - 6.6 * s * s, p0.z - LAUF * s); r.pos.lerpVectors(ba, fl, Math.pow(ss(0, 1, uf), 1.25)); r.pos.y += .35 * Math.sin(uf * Math.PI); } else { r.pos.copy(fl); }
    // ---------- direction: looks for the worm, turns, runs; on the flank he leans away from it like a climber ----------
    qa.setFromAxisAngle(Y, -2.25 * (1 - ss(-.25, .32, lz)) - .16 * ss(.3, .8, lz)); const tb = th * .55; n.copy(oben).multiplyScalar(Math.cos(tb)).addScaledVector(rechts, -Math.sin(tb)).normalize(); rx.crossVectors(vorn, n).normalize(); n.crossVectors(rx, vorn); m.makeBasis(rx, n, fl.copy(vorn).negate()); qb.setFromRotationMatrix(m); r.rot.copy(qa).slerp(qb, ss(.1, .95, uf));
    // ---------- pose ----------
    const lauf = ss(0, .22, lz) * (1 - ss(LZ - .20, LZ - .06, lz)), stemm = ss(LZ - .24, LZ - .10, lz) * (1 - ss(0, .10, t - T1)), luft = ss(0, .10, t - T1) * (1 - ss(-.10, .03, nach)), prall = nach > -.05 ? Math.exp(-Math.max(0, nach) * 3.6) : 0, klett = ss(-.05, .15, nach) * (1 - ss(1.25, 1.75, nach)), ph = P.ph = d / 3.7 * TAU, L = P.hand[0], H = P.hand[1], A = P.fuss[0], B = P.fuss[1];
    P.v = t < T1 ? vr : mix(vr, 15, uf); P.w = 1 - ss(1.25, 1.95, nach); const warte = 1 - ss(-.2, .2, lz), be = warte * e.beben;
    P.arm = klett > .5 ? .35 : 1; P.hock = .06 * warte + .015 * be * Math.sin(t * 31) + .09 * lauf + .36 * stemm + .10 * luft + .44 * prall * klett + .24 * klett * (1 - prall) * (1 - .55 * kl); P.vor = .16 * warte + .44 * lauf + .62 * stemm + .12 * luft + klett * mix(1.05, .5, kl) + (1 - klett) * ss(0, .1, nach) * .3;
    P.hub = lauf * (.045 * Math.cos(ph * 2 + .9) - .03);
    // legs
    A.set(-.13, .11, 0); B.set(.13, .11, 0); let ka = schritt(ph, A), kb = schritt(ph + Math.PI, B); const x = lauf; A.set(mix(-.19, -.11, x), mix(.11, A.y, x), mix(.10, A.z, x)); B.set(mix(.19, .11, x), mix(.11, B.y, x), mix(-.12, B.z, x)); ka *= x; kb *= x;
    if (stemm > 0) { A.lerp(fl.set(-.13, .11, -.24), stemm); B.lerp(fl.set(.14, .13, .30), stemm); kb = mix(kb, .5, stemm); }
    if (luft > 0) { const zu = ss(.55, 1, uf); A.lerp(fl.set(-.15, mix(.50, .16, zu), mix(-.34, -.20, zu)), luft); B.lerp(fl.set(.16, mix(.24, .20, zu), mix(.62, .10, zu)), luft); ka = mix(ka, mix(.35, -.3, zu), luft); kb = mix(kb, mix(1.1, 0, zu), luft); }
    if (klett > 0) { const s = Math.sin(kl * 3 * TAU) * (kl > 0 && kl < 1 ? 1 : 0); A.lerp(fl.set(-.27, .11 + .26 * Math.max(0, s), -.20 - .12 * s), klett); B.lerp(fl.set(.29, .11 + .26 * Math.max(0, -s), .10 + .12 * s), klett); ka = kb = 0; }
    P.kipp[0] = ka; P.kipp[1] = kb;
    // arms: against the legs while running, right one throws the reins, both pull in the air, hand over hand on the flank
    const sw = Math.sin(ph + .5); L.set(-.29, .88, -.05 + .01 * be * Math.sin(t * 27)); H.set(.29, .90, -.10); if (lauf > 0) { L.lerp(fl.set(-.24 + .06 * sw, 1.12 + .16 * Math.max(0, sw), -.12 - .36 * sw), lauf); H.lerp(fl.set(.24 + .06 * sw, 1.12 + .16 * Math.max(0, -sw), -.12 + .36 * sw), lauf); }
    const wu = clamp((lz - (LZ - 1.0)) / .62); if (wu > 0 && t < T1 + .1) { const k = ss(0, .15, wu) * (1 - ss(0, .1, t - T1)), aus = ss(.42, .72, wu); H.lerp(fl.set(.34 - .20 * aus, mix(1.62, 1.52, aus), mix(.34, -.62, aus)), k); L.lerp(fl.set(-.18, mix(1.25, 1.42, aus), mix(-.30, -.52, aus)), k * aus); }
    if (luft > 0) { L.lerp(fl.set(-.13, mix(1.62, 1.28, uf), mix(-.60, -.46, uf)), luft); H.lerp(fl.set(.15, mix(1.70, 1.34, uf), mix(-.56, -.48, uf)), luft); }
    if (klett > 0) { const s = Math.sin(kl * 3 * TAU + 1.4); L.lerp(fl.set(-.20, .78 + .14 * s - .2 * prall, -.62 - .10 * s), klett); H.lerp(fl.set(.24, .80 - .14 * s - .2 * prall, -.62 + .10 * s), klett); }
    e.wurf = ss(LZ - .60, LZ - .24, lz); return e;
}
