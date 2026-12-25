// pruefer.js - scripted runs and film strips: index.html?test=<name>. Never loaded by a normal start.
import { bericht, Bogen, bild as foto } from '../js/pruef.js';
export async function starte(PA, W) {
    const LOG = []; for (const k of ['error', 'warn']) { console[k] = (...a) => LOG.push(a.join(' ').slice(0, 600)); } addEventListener('unhandledrejection', e => bericht({ fertig: true, fehler: String(e.reason), wo: e.reason && e.reason.stack, log: LOG }));
    const t0 = performance.now(), b = +PA.get('b') || 960, h = +PA.get('h') || 600; W.PA = PA; W.Bogen = Bogen; W.foto = foto; W.LOG = LOG;
    try {
        const T = await import('./t-' + PA.get('test') + '.js'); if (!T.ohneWelt) { W.feld.style.width = b + 'px'; W.feld.style.height = h + 'px'; await W.baue(W.feld, { guete: +(PA.get('guete') || 3) }); W.groesse(b, h, 1); } const t1 = performance.now(); const e = await T.lauf(W); await bericht({ fertig: true, ...e, bau: Math.round(t1 - t0), ms: Math.round(performance.now() - t0), log: LOG.slice(0, 5) });
    } catch (e) { await bericht({ fertig: true, fehler: String(e).slice(0, 1200), wo: e.stack && e.stack.slice(0, 700), log: LOG.slice(0, 4) }); }
}
