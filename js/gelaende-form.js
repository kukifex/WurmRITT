// gelaende-form.js - the height function of the world from a fixed seed. Slow and exact: the builder samples it once into
// modelle/hoehe.bin (2 m grid); the game reads that grid through gelaende.js (picture, physics and tracks use the same values).
import { clamp, ss, mix, noise, fbm, zuLinie, len } from './mathe.js';
import { RAMPEN, SCHLUCHT_LANG, SEE_HOEHLE, SEE_OASE, vor } from './orte-daten.js';

// transverse dunes: soft windward side, sharp crest, steep slip face; driving north crosses them
function duenen(x, z) {
    const warp = (fbm(x * .0026 + 3, z * .0026, 0, 3) - .44) * 3.0 + (noise(x * .009, z * .009 + 7) - .5) * .22;
    const u = (x * .30 - z * .95) / 158 + warp, f = u - Math.floor(u);
    const a = 7 + 25 * ss(.28, .70, noise(x * .0032 + 40, z * .0032)) * (.75 + .5 * noise(x * .011 + 9, z * .011));
    const p = f < .68 ? Math.pow(f / .68, 1.45) : Math.pow(1 - (f - .68) / .32, 1.32);
    // a second, smaller family crossing the first: gives the crests their star shape
    const u2 = (x * .82 + z * .57) / 71 + warp * 1.7 + 11, f2 = u2 - Math.floor(u2), p2 = f2 < .62 ? Math.pow(f2 / .62, 1.5) : Math.pow(1 - (f2 - .62) / .38, 1.4);
    return p * a + p2 * (2.2 + 4.5 * noise(x * .006 + 70, z * .006)) + (fbm(x * .0045, z * .0045, 4, 3) - .44) * 34;
}
// small steep waves for speed and rhythm, only in some regions
const wellen = (x, z) => { const u = (x * .25 - z * .97) / 34 + fbm(x * .01, z * .01, 9, 2) * 1.6; return Math.pow(1 - Math.abs(Math.sin(u * Math.PI)), 1.7) * 2.6; };

const kreis = (x, z, cx, cz, r, weich) => 1 - ss(r, r + weich, len(x - cx, z - cz));
// [centre, radius, soft edge, share of the dunes that stays, level]
const RUHE = [
    [-360, 110, 200, 150, .10, 4], [350, -700, 215, 90, .04, 5], [1370, -120, 240, 160, .30, 5], [1230, -960, 225, 130, .05, 6], [640, 210, 175, 120, .0, 7],
    [-1330, 290, 170, 130, .16, 5], [-1330, -1255, 105, 90, .04, 7], [-270, -1290, 200, 140, .26, 5], [610, 1340, 90, 120, .30, 6], [720, -1420, 175, 100, .05, 6], [-830, -190, 125, 90, .10, 9]
];

function ohneRampen(x, z) {
    let h = duenen(x, z); const m = ss(.42, .62, noise(x * .0021 + 12, z * .0021 + 5)); h += wellen(x, z) * m;
    // the opening: a mighty dune, long downhill, calm ground before the first ramp
    h = mix(h, 4 + h * .16, ss(150, 60, Math.abs(x)) * ss(800, 900, z) * ss(1500, 1300, z));
    h += 50 * Math.exp(-(((z - 1420) / 128) ** 2)) * Math.exp(-((x / 380) ** 2));
    for (const [cx, cz, r, we, an, ho] of RUHE) { const k = kreis(x, z, cx, cz, r, we); if (k > 0) { h = mix(h, ho + h * an, k); } }
    // salt lake with the oasis pool
    { const k = 1 - ss(.72, 1.1, len((x - 1270) / 330, (z - 860) / 270) + (noise(x * .012, z * .012) - .5) * .22); h = mix(h, 2.0, k); h -= 6 * (1 - ss(SEE_OASE.r * .35, SEE_OASE.r, len(x - SEE_OASE.x, z - SEE_OASE.z) * (1 + .25 * (noise(x * .02, z * .02) - .5)))); }
    // floor of the canyon and the way into the camp
    { const [d] = zuLinie(x, z, SCHLUCHT_LANG); h = mix(h, 6 + 2 * noise(x * .03, z * .03), 1 - ss(24, 130, d)); }
    // the lake in the cave hall
    h -= 5.5 * (1 - ss(SEE_HOEHLE.r * .45, SEE_HOEHLE.r, len(x - SEE_HOEHLE.x, z - SEE_HOEHLE.z)));
    // crater arena
    { const d = len(x - 720, z + 1420); h += 24 * Math.exp(-(((d - 165) / 30) ** 2)) * (.8 + .4 * noise(x * .03, z * .03)) - 9 * (1 - ss(60, 150, d)); }
    // the edge of the world rises
    { const d = len(x, z); h += 46 * ss(1700, 2000, d); }
    return h;
}
const FUSS = RAMPEN.map(r => { const [dx, dz] = vor(r.w); return { ...r, dx, dz, y: ohneRampen(r.x, r.z) }; });
export const rampenFuss = () => FUSS;
export function hoeheRoh(x, z) {
    let h = ohneRampen(x, z);
    for (const r of FUSS) {
        const ax = x - r.x, az = z - r.z; if (ax * ax + az * az > 52900) { continue; }
        const t = ax * r.dx + az * r.dz, q = Math.abs(ax * r.dz - az * r.dx);
        // level run-up and ground below the ramp, a hollow behind it so that the jump really opens
        const k = ss(r.b * .5 + 42, r.b * .5 + 6, q) * ss(-120, -40, t) * ss(r.l + 75, r.l + 5, t);
        if (k > 0) { h = mix(h, r.y - .3 + (t > 0 ? 0 : (h - r.y) * .25 * ss(0, -60, t)) - 3 * ss(r.l * .5, r.l + 10, t), k); }
    }
    return h;
}
