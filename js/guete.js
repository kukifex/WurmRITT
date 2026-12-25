// guete.js - picture quality: starts with a guess for the device, measures and moves in small steps. Rider, own worm, light and haze
// always stay at full quality; resolution, particles, shadow size and distances give way first.
import { wahl } from './haufen.js';
const STUFEN = [ // pixel factor, particles, shadow map, levels of detail, distance
    { px: .62, t: .30, s: 512, l: .42, w: .6 }, { px: .78, t: .45, s: 1024, l: .50, w: .75 }, { px: 1.0, t: .6, s: 1024, l: .58, w: .85 }, { px: 1.25, t: .8, s: 1024, l: .66, w: .95 }, { px: 1.5, t: 1, s: 1024, l: .9, w: 1.05 }, { px: 2, t: 1.25, s: 2048, l: 1.45, w: 1.3 }];
export const G = { stufe: 3, auto: true, hoechste: 5 };
// c = the drawing context of the game itself: a second one just for asking cost ten seconds on the test machine
export function schaetze(c) {
    let name = ''; try { const e = c.getExtension('WEBGL_debug_renderer_info'); name = c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER) || ''; } catch (x) { /* unknown */ }
    const finger = matchMedia('(pointer: coarse)').matches, klein = Math.min(screen.width, screen.height) < 560; G.name = name; if (/basic render|swiftshader|llvmpipe|software/i.test(name)) { return 0; } if (finger) { G.hoechste = 4; return klein ? 2 : /apple/i.test(name) ? 3 : 2; } if (/intel|uhd|iris|hd graphics|vega|radeon\(tm\) graphics/i.test(name)) { return 3; } return 5;
}
export function setze(S, st, dann) { G.stufe = Math.max(0, Math.min(G.hoechste, st)); const q = STUFEN[G.stufe]; wahl.stufe = q.l; wahl.sicht = q.w; if (S.teilchen) { S.teilchen.menge = q.t; } if (S.himmel && S.himmel.sonne.shadow.mapSize.x !== q.s) { const s = S.himmel.sonne.shadow; s.mapSize.set(q.s, q.s); if (s.map) { s.map.dispose(); s.map = null; } } S.allesNeu = true; if (dann) { dann(Math.min(q.px, window.devicePixelRatio || 1) * (G.stufe === 5 && (window.devicePixelRatio || 1) < 1.25 ? 1.25 : 1)); } }
let su = 0, n = 0, gut = 0, ruhe = 3; const rueck = {};
// ms = time between two pictures; soll = what the display allows
export function misst(S, ms, soll, dann) { if (!G.auto || ms > 250) { return; } if (ruhe > 0) { ruhe -= ms / 1000; return; } su += ms; n++; if (su < 1400) { return; } const m = su / n; su = n = 0; if (m > Math.max(soll * 1.22, 19.5)) { gut = 0; if (G.stufe > 0) { rueck[G.stufe] = (rueck[G.stufe] || 0) + 1; setze(S, G.stufe - (m > 34 ? 2 : 1), dann); ruhe = 1.5; } } else if (m < soll * 1.07) { gut++; if (gut > 9 && G.stufe < G.hoechste && (rueck[G.stufe + 1] || 0) < 2) { gut = 0; setze(S, G.stufe + 1, dann); ruhe = 1.5; } } else { gut = 0; } }
