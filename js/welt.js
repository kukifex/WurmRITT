// welt.js - puts places, creatures, machines and weather into the scene.
import { baueOrte } from './orte.js';
import { baueModelle } from './eigenbau.js';
import { sortiereAlle, wahl } from './haufen.js';
export async function baueWelt(S, stand) {
    baueModelle(); baueOrte(S); stand(.85);
    for (const n of ['jagd', 'maschinen', 'leben', 'natur', 'sammeln', 'wettritt', 'sage', 'front', 'windhammer', 'ereignisse']) { try { const m = await import('./' + n + '.js'); m.baue(S); } catch (e) { if (S.pruefen) { console.warn(n + ' ' + e + (e.stack || '').slice(0, 300)); } else { throw e; } } }
    S.teile.push({ bild(dt, z, k) { wahl.weite = 34 + S.ich.f.m.R * 9; sortiereAlle(k, S.allesNeu); S.allesNeu = false; } }); S.allesNeu = true;
}
