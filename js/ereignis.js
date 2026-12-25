// ereignis.js - one central place for everything that happens. Finds, gates and hits carry fixed numbers (ready for online mode).
import { uhr } from './uhr.js';
const H = {}; export const letzte = [];
export function hoere(art, fn) { (H[art] = H[art] || []).push(fn); }
export function melde(art, d = {}) { d.art = art; d.zeit = uhr.zeit; letzte.push(d); if (letzte.length > 60) { letzte.shift(); } for (const f of H[art] || []) { f(d); } for (const f of H['*'] || []) { f(d); } return d; }
