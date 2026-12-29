// does the picture quality give way by itself? made-up devices: pictures take "last" ms at full quality and less with every step down
import * as Gu from '../js/guete.js';
export const ohneWelt = true;
export async function lauf() {
    const G = Gu.G, S = {}, kost = [.30, .40, .55, .70, .85, 1], aus = {};
    const geraet = (name, last, sek, start = 4, hz = 60, spitze = 0) => { Gu.probe(); G.auto = true; G.hoechste = 5; G.not = 0; Gu.setze(S, start, () => { }); let t = 0, ruck = 0, weg = [`0s:${G.stufe}`], alt = G.stufe + '/' + G.not, letzt = 0; while (t < sek * 1000) { const takt = 1000 / hz * (G.halb ? 2 : 1), roh = last(t / 1000) * (G.not > 1 ? .2 : kost[G.stufe]) + (spitze && Math.random() < spitze ? 120 : 0), ms = Math.max(takt, Math.ceil(roh / (1000 / hz) - .05) * 1000 / hz); if (ms > takt * 1.5) { ruck += ms; letzt = t / 1000; } t += ms; Gu.misst(S, ms, takt, () => { }); const jetzt = G.stufe + '/' + G.not; if (jetzt !== alt) { alt = jetzt; weg.push((t / 1000).toFixed(1) + 's:' + jetzt); } } aus[name] = { ende: `Stufe ${G.stufe} Not ${G.not} ${G.halb ? '30' : '60'}er Takt`, ruckelt: (ruck / 1000).toFixed(1) + ' s von ' + sek, zuletzt: letzt.toFixed(1), weg: weg.slice(0, 12) }; };
    geraet('schnell', () => 9, 60); geraet('mittel', () => 22, 60); geraet('langsam', () => 45, 60); geraet('sehrLangsam', () => 90, 60); geraet('schlacht', t => t > 20 && t < 50 ? 34 : 12, 240); geraet('haenger', () => 9, 40, 4, 60, .02); geraet('schnell120', () => 7, 40, 4, 120); return aus;
}
