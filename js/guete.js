// guete.js - picture quality: starts with what this device managed last time (or a guess), measures and moves by itself. It gives way fast and
// comes back slowly. Below the lowest step there are two emergency steps: a steady 30 pictures a second, then less of everything.
// Rider, own worm, light and haze always stay; resolution, particles, shadow size and distances give way first.
import { wahl } from './haufen.js';
const STUFEN = [ // pixel factor, particles, shadow map, levels of detail, distance, shadow drawn every n-th picture, rounds of the cloth
    { px: .62, t: .26, s: 512, l: .40, w: .55, k: 3, u: 2 }, { px: .78, t: .42, s: 512, l: .48, w: .70, k: 2, u: 3 }, { px: 1.0, t: .58, s: 1024, l: .58, w: .85, k: 2, u: 4 }, { px: 1.25, t: .8, s: 1024, l: .66, w: .95, k: 1, u: 5 }, { px: 1.5, t: 1, s: 1024, l: .9, w: 1.05, k: 1, u: 5 }, { px: 2, t: 1.25, s: 2048, l: 1.45, w: 1.3, k: 1, u: 5 }], NOT = { px: .46, t: .14, s: 512, l: .30, w: .42, k: 4, u: 2 };
const reihe = []; export const G = { stufe: 3, auto: true, hoechste: 5, not: 0, halb: false, fps: 0, name: '' }; const KEY = 'wurmritt-guete';
const lies = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
export function merke() { if (!G.auto || G.probe) { return; } try { localStorage.setItem(KEY, JSON.stringify({ stufe: G.stufe, not: G.not, name: G.name, t: Date.now() })); } catch (e) { /* the next start guesses again */ } }
// the graphics gave up: next start much lower
export function absturz() { G.stufe = Math.max(0, G.stufe - 2); G.not = G.stufe ? 0 : 1; G.auto = true; merke(); }
// c = the drawing context of the game itself: a second one just for asking cost ten seconds on the test machine
export function schaetze(c) {
    let name = ''; try { const e = c.getExtension('WEBGL_debug_renderer_info'); name = c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER) || ''; } catch (x) { /* unknown */ }
    const finger = matchMedia('(pointer: coarse)').matches, klein = Math.min(screen.width, screen.height) < 560; G.name = name; let s = 5; if (/basic render|swiftshader|llvmpipe|software/i.test(name)) { s = 0; } else if (finger) { G.hoechste = 4; s = klein ? 2 : /apple/i.test(name) ? 3 : 2; } else if (/intel|uhd|iris|hd graphics|vega|radeon\(tm\) graphics/i.test(name)) { s = 3; }
    // what this device managed last time counts more than the guess; an emergency step is tried one better after a day
    const a = lies(); if (a && a.name === name && a.stufe >= 0 && a.stufe <= 5) { const alt = Date.now() - a.t > 864e5; s = Math.min(G.hoechste, a.stufe + (alt && !a.not ? 1 : 0)); G.not = alt ? Math.max(0, a.not - 1) : a.not || 0; } return s;
}
export function setze(S, st, dann) {
    G.stufe = Math.max(0, Math.min(G.hoechste, st)); if (G.stufe > 0) { G.not = 0; } G.halb = G.not > 0; const q = G.not > 1 ? NOT : STUFEN[G.stufe]; wahl.stufe = q.l; wahl.sicht = q.w; wahl.tuch = q.u; S.schattenTakt = q.k; if (S.teilchen) { S.teilchen.menge = q.t; }
    if (S.himmel && S.himmel.sonne.shadow.mapSize.x !== q.s) { const s = S.himmel.sonne.shadow; s.mapSize.set(q.s, q.s); if (s.map) { s.map.dispose(); s.map = null; } S.schattenNeu = true; } S.allesNeu = true; const d = window.devicePixelRatio || 1; if (dann) { dann(Math.min(q.px, d) * (G.stufe === 5 && d < 1.25 ? 1.25 : 1)); } su = n = hak = 0; reihe.length = 0;
}
let su = 0, n = 0, hak = 0, hakT = 0, hakN = 0, hakL = -99, ruckT = 0, gut = 0, ruhe = 2, zeit = 0, gemerkt = 0; const rueck = {};
const runter = (S, um, dann) => { gut = 0; if (G.stufe > 0) { rueck[G.stufe] = (rueck[G.stufe] || 0) + 1; ruckT = zeit; setze(S, G.stufe - um, dann); } else if (G.not < 2) { G.not++; setze(S, 0, dann); } else { return; } ruhe = .7; merke(); };
// ms = real time between two pictures; soll = what display and step allow
export function misst(S, ms, soll, dann) {
    if (ms > 1500) { su = n = 0; reihe.length = 0; return; } G.fps += (1000 / Math.max(ms, 1) - G.fps) * .06; if (!G.auto) { return; } zeit += ms / 1000; if (ruhe > 0) { ruhe -= ms / 1000; return; }
    // single long hangs count too: three within four seconds. Twice at most: hangs that stay do not come from the picture
    if (ms > Math.max(75, soll * 2.6)) { if (zeit - hakT > 4) { hak = 0; } hakT = hak ? hakT : zeit; if (++hak >= 3) { hak = 0; if (hakN < 2 && zeit - hakL > 25) { hakN++; hakL = zeit; runter(S, 1, dann); return; } } }
    // mean of the usual pictures: single hangs (three times the median) say nothing about the picture quality
    su += ms; n++; reihe.push(ms); if (su < 550 || n < 7) { return; }
    const s0 = [...reihe].sort((a, b) => a - b), med = s0[s0.length >> 1], ok = s0.filter(x => x <= med * 3), m = ok.reduce((a, b) => a + b, 0) / ok.length; su = n = 0; reihe.length = 0; const grenze = Math.max(soll * 1.2, soll < 25 ? 19.5 : 0);
    if (m > grenze) { gut = 0; runter(S, m > soll * 3.2 ? 3 : m > soll * 2 ? 2 : 1, dann); }
    // a minute without trouble (the battle is over): the higher steps may be tried again
    else if (m < soll * 1.07) { gut += .55; if (zeit - ruckT > 60) { ruckT = zeit; for (const k in rueck) { rueck[k] = Math.max(0, rueck[k] - 1); } } if (gut > (G.not ? 25 : 14)) { gut = 0; if (G.not) { if ((rueck.n || 0) < 2) { rueck.n = (rueck.n || 0) + 1; G.not--; setze(S, 0, dann); ruhe = 1.2; } } else if (G.stufe < G.hoechste && (rueck[G.stufe + 1] || 0) < 2) { setze(S, G.stufe + 1, dann); ruhe = 1.2; } if (zeit - gemerkt > 20) { gemerkt = zeit; merke(); } } } else { gut = Math.max(0, gut - .2); }
}
export const probe = () => { G.probe = true; su = n = hak = hakN = gut = ruhe = zeit = ruckT = 0; hakL = -99; for (const k in rueck) { delete rueck[k]; } };
