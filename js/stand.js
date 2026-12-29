// stand.js - the saved game (this device only) and the rules for growing and unlocking.
const KEY = 'wurmritt-stand';
export const leer = () => ({ v: 1, glimmer: 0, stufe: 1, groesse: 1, orte: {}, funde: {}, kunst: {}, begeg: {}, tore: {}, schrott: {}, felder: {}, aussehen: { umhang: 0, muster: 0, linie: 0, haut: 0, staub: 0 }, rekord: { weit: 0, hoch: 0, tempo: 0, kette: 0 }, siege: 0, hin: {}, sage: {}, zeit: 0, weg: 0, karte: '', opt: { ton: true, musik: true, beben: true, sog: true, blick: 0, guete: 'auto' }, neu: true });
export let D = leer();
export function lade(probe) { if (probe) { return D; } try { const t = JSON.parse(localStorage.getItem(KEY) || 'null'); if (t && t.v === 1) { const l = leer(); D = { ...l, ...t, aussehen: { ...l.aussehen, ...t.aussehen }, rekord: { ...l.rekord, ...t.rekord }, hin: { ...t.hin }, opt: { ...l.opt, ...t.opt } }; } } catch (e) { /* starts fresh */ } if (D.karte) { try { const b = atob(D.karte); for (let i = 0; i < b.length && i < sicht.length; i++) { sicht[i] = b.charCodeAt(i); } } catch (e) { /* map starts empty */ } } return D; }
export function sichere() { try { D.karte = btoa(String.fromCharCode(...sicht)); localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* storage full or blocked: the game goes on */ } }
export function loesche() { D = leer(); sicht.fill(0); sichere(); return D; }
// map uncovered while riding: 64 x 64 fields, one bit each
export const sicht = new Uint8Array(512); export const gesehen = (i, j) => i >= 0 && j >= 0 && i < 64 && j < 64 && (sicht[(j * 64 + i) >> 3] >> ((j * 64 + i) & 7) & 1) === 1;
export function decke(x, z, r = 2) { const a = Math.floor((x + 2048) / 64), b = Math.floor((z + 2048) / 64); let neu = false; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r + 1 || a + i < 0 || b + j < 0 || a + i > 63 || b + j > 63) { continue; } const k = (b + j) * 64 + a + i; if (!(sicht[k >> 3] >> (k & 7) & 1)) { sicht[k >> 3] |= 1 << (k & 7); neu = true; } } return neu; }

export const WACHS = [0, 0, 40, 160, 500, 1300];              // glimmer needed for size 1 .. 5
// size 5 is not the end: every further 500 glimmer is a star of legend, each makes the worm two percent faster (up to ten)
export const STERN = 500, sterne = () => D.stufe < 5 ? 0 : Math.floor(Math.max(0, D.glimmer - WACHS[5]) / STERN);
export const anteil = () => { const s = D.stufe; if (s >= 5) { return Math.max(0, D.glimmer - WACHS[5]) % STERN / STERN; } return Math.max(0, Math.min(1, (D.glimmer - WACHS[s]) / (WACHS[s + 1] - WACHS[s]))); };
const n = o => Object.keys(o).length; export const zahl = { orte: () => Object.keys(D.orte).filter(k => k !== 'start' && k !== 'krater').length, funde: () => n(D.funde), kunst: () => n(D.kunst), begeg: () => n(D.begeg), stufe: () => D.stufe, tore: () => n(D.tore), felder: () => n(D.felder), schrott: () => Object.values(D.schrott).reduce((a, b) => a + b, 0) };
// looks that can be unlocked: [group, value, name, needed kind, needed number]
export const AUSSEHEN = [
    ['umhang', 0, 'Rot'], ['umhang', 1, 'Blau', 'orte', 2], ['umhang', 2, 'Grün', 'orte', 4], ['umhang', 3, 'Gelb', 'funde', 4], ['umhang', 4, 'Lila', 'orte', 8], ['umhang', 5, 'Weiß', 'funde', 12],
    ['muster', 0, 'Schlicht'], ['muster', 1, 'Goldsaum', 'kunst', 3], ['muster', 2, 'Streifen', 'funde', 7], ['muster', 3, 'Sterne', 'begeg', 3], ['muster', 4, 'Flammen', 'kunst', 7], ['muster', 5, 'Nachthimmel', 'funde', 25],
    ['linie', 0, 'Glut'], ['linie', 1, 'Eis', 'orte', 3], ['linie', 2, 'Gift', 'kunst', 5], ['linie', 3, 'Sonne', 'tore', 6], ['linie', 4, 'Rosenrot', 'orte', 10], ['linie', 5, 'Regenbogen', 'begeg', 6],
    ['haut', 0, 'Wüste'], ['haut', 1, 'Hell', 'stufe', 2], ['haut', 2, 'Tiger', 'stufe', 3], ['haut', 3, 'Obsidian', 'stufe', 4], ['haut', 4, 'Kristall', 'orte', 12], ['haut', 5, 'Gold', 'funde', 40], ['haut', 6, 'Stahl', 'schrott', 60],
    ['staub', 0, 'Sand'], ['staub', 1, 'Rot', 'tore', 3], ['staub', 2, 'Blau', 'funde', 10], ['staub', 3, 'Violett', 'begeg', 4], ['staub', 4, 'Goldfunken', 'kunst', 10], ['staub', 5, 'Weiß', 'orte', 7], ['staub', 6, 'Ruß', 'schrott', 25],
    ['muster', 6, 'Zahnräder', 'felder', 4], ['linie', 6, 'Hochspannung', 'felder', 9]
].map(([art, wert, name, brauch, menge]) => ({ art, wert, name, brauch, menge }));
export const offen = a => !a.brauch || zahl[a.brauch]() >= a.menge;
