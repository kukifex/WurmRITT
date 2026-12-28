// uhr.js - the world clock. Everything that moves by itself (sky, weather, ships, harvesters, other worms) is a function of
// start value + world time, so the same time shows the same world everywhere. Reactions to the player are events with a time stamp.
import { ss, mix, wuerfel } from './mathe.js';

export const TAG = 720;                                       // seconds of one full day
// world time within the day -> hour; the golden hours last longest
const STUNDEN = [[0, 16.6], [210, 18.15], [300, 19.4], [360, 21], [470, 27.6], [530, 30], [590, 32.5], [660, 37], [720, 40.6]];
export function stunde(t) { const q = ((t % TAG) + TAG) % TAG; for (let i = 1; i < STUNDEN.length; i++) if (q <= STUNDEN[i][0]) { const [a, x] = STUNDEN[i - 1], [b, y] = STUNDEN[i]; return (x + (y - x) * (q - a) / (b - a)) % 24; } return 16.6; }
export function zeitFuer(std) { let b = 0, m = 99; for (let t = 0; t < TAG; t += .5) { const d = Math.abs(((stunde(t) - std + 36) % 24) - 12); if (d < m) { m = d; b = t; } } return b; }
// one sandstorm per day, late in the morning; and a short gust at night
export function sturm(t) { const q = ((t % TAG) + TAG) % TAG; return ss(592, 612, q) * (1 - ss(648, 668, q)) * (1 - .88 * ss(624, 629, q) * ss(642, 637, q)); } // with a silent eye in the middle

// gusts: about one a minute, eight seconds long, not at the same time every day
export function boe(t) { const q = (t + 7 * Math.sin(t * .013)) % 61; return ss(0, 2.5, q) * ss(9, 5, q) * (.55 + .45 * Math.sin(Math.floor(t / 61) * 2.7)); }

// a timetable: every "takt" seconds one run of a repeated event, with its own dice per run
export class Fahrplan {
    constructor(seed, takt, dauer, versatz = 0) { Object.assign(this, { seed, takt, dauer, versatz }); this.a = { nr: null, w: null, t: 0, p: 0 }; }
    // -> { nr, w (dice of this run), t (seconds since it began), p (0..1) } or null while nothing runs
    jetzt(zeit) { const z = zeit + this.versatz, nr = Math.floor(z / this.takt), t = z - nr * this.takt; if (t > this.dauer) { return null; } const a = this.a; if (a.nr !== nr) { a.nr = nr; a.neu = true; a.w = wuerfel(this.seed * 7919 + nr * 104729 + 13); } a.t = t; a.p = t / this.dauer; return a; }
}
export const uhr = { zeit: 0, schritt(dt) { this.zeit += dt; } };
export { mix };
