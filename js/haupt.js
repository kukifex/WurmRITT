// haupt.js - start code: loading, main loop, wiring of sound, display, menus, statistics and tests.
import { S, baue, schritt, bild, zeichne, groesse, autoEingabe, DT, KONTEXT } from './spiel.js';
import * as Ein from './eingabe.js';
import * as Anz from './anzeige.js';
import * as Menue from './menue.js';
import * as Abl from './ablauf.js';
import * as Guete from './guete.js';
import { Ton } from './ton.js';
import { D, lade, sichere, zahl, offen, AUSSEHEN, sterne } from './stand.js';
import { KUNST, BEGEG, FUNDARTEN } from './sammeln.js';
import { kette } from './jagd.js';
import { ORTE, ort } from './orte-daten.js';
import { STUFEN } from './fahrt.js';
import { hoere, melde } from './ereignis.js';
import { klang } from './maschinen.js';
import { wuermer } from './leben.js';
import { hoehlenHohl } from './felsen-form.js';
import { hoehe } from './gelaende.js';
import { uhr, zeitFuer } from './uhr.js';
import { U } from './licht.js';
import { len, ss, clamp } from './mathe.js';
import { VERSION } from './version.js';
window.WR = { VERSION, S }; S.marken = [['skripte', Math.round(performance.now())]];

const PA = new URLSearchParams(location.search), $ = id => document.getElementById(id), feld = $('feld'), test = PA.get('test'); S.pruefen = !!test && test !== '1'; let ton = null, laeuft = false, pause = false, ueberspringen = null, ptr = 1;
if (PA.has('warte')) { const i = new Image(); i.src = '/_warte'; i.style.display = 'none'; document.body.appendChild(i); }
const N = { aktiv(a, w, n) { try { window.NUTZUNG && window.NUTZUNG.aktiv(a, w, n); } catch (e) { /* statistics never break the game */ } }, ereignis(a, w, e2, n) { try { window.NUTZUNG && window.NUTZUNG.ereignis(a, w, e2, n); } catch (e) { /* same */ } } };

// ---------- size, quality ----------
const passe = (px) => { if (px) { ptr = px; } groesse(Math.max(1, innerWidth), Math.max(1, innerHeight), ptr); };
const optionen = () => { const o = D.opt; S.kam.beben = o.beben; S.kam.zug = o.sog; if (ton) { ton.an = o.ton; ton.schalte(o.ton && !pause, o.musik); } Guete.G.auto = o.guete === 'auto'; if (o.guete !== 'auto') { Guete.G.hoechste = 5; Guete.setze(S, o.guete, passe); } };
// ---------- sound starts with the first touch ----------
function tonAn() { if (ton || S.pruefen) { if (ton && ton.c.state !== 'running') { ton.c.resume().catch(() => { }); } return; } try { const C = window.AudioContext || window.webkitAudioContext; if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (e) { /* older system */ } } ton = new Ton(new C({ latencyHint: 'interactive' }), { ton: D.opt.ton, musik: D.opt.musik, an: D.opt.ton }); ton.an = D.opt.ton; ton.c.resume().catch(() => { }); } catch (e) { ton = null; } }
for (const e of ['pointerdown', 'keydown', 'touchend']) { addEventListener(e, () => { if (laeuft || S.einst) { tonAn(); } }, { capture: true, passive: true }); }
hoere('*', d => { if (ton && !pause) { try { ton.ereignis(d, S); } catch (e) { if (S.pruefen) { throw e; } } } });
const OHR = { x: 0, y: 0, z: 0, rx: 1, rz: 0, vx: 0, vz: 0 }, SI = { hall: 0, kristall: 0, sturm: 0, klang: [], lager: 0, lagerPan: 0, nacht: 0, trieb: 0 };
function hoeren(dt) {
    if (!ton || ton.c.state !== 'running') { return; } const k = S.kam.k.position, f = S.ich.f, e = S.kam.k.matrixWorld.elements; OHR.x = k.x; OHR.y = k.y; OHR.z = k.z; OHR.rx = e[0]; OHR.rz = e[2]; OHR.vx = -Math.sin(f.yaw) * f.v; OHR.vz = -Math.cos(f.yaw) * f.v; const L = SI.klang; L.length = 0; for (const q of klang) { L.push(q); } for (const w of wuermer) { if (!w.tief) { L.push({ art: 'wurm', x: w.x, y: w.y, z: w.z, k: w.art === 'jung' ? .35 : .8 + w.R * .05, rate: w.art === 'jung' ? 1.5 : clamp(1.25 - w.R * .07, .4, 1.2) }); } }
    const h = Math.abs(f.x - 350) < 260 && Math.abs(f.z + 700) < 240 ? ss(2, -6, hoehlenHohl(f.x, 6, f.z)) * (f.y < 40 ? 1 : 0) : 0, w = ort('wrack'), wr = ss(80, 55, len(f.x - w.x, f.z - w.z)) * (f.y < 30 ? .7 : 0), s = ort('schlucht'), sl = ss(330, 200, len(f.x - s.x, f.z - s.z)) * (f.y < 40 ? .28 : 0), l = ort('lager'), dl = len(f.x - l.x, f.z - l.z); SI.hall = Math.max(h, wr, sl); SI.kristall = h; SI.sturm = U.uSturm.value; SI.trieb = Math.max(f.fluss, S.rennen && !S.rennen.ende ? .92 : 0, kette.n > 1 ? .75 : 0); SI.nacht = U.uNacht.value; SI.lager = ss(330, 40, dl); SI.lagerPan = ((l.x - k.x) * OHR.rx + (l.z - k.z) * OHR.rz) / (dl + 1); ton.setze(dt, f, OHR, SI);
}
// ---------- announcements and statistics ----------
hoere('ort', d => { Anz.ansage(d.name, 'Entdeckt', 3); N.ereignis('ort', d.id, 'entdeckt', d.name); }); hoere('fund', d => { Anz.ansage(d.name, `Fundstück ${zahl.funde()} von 40`, 2.4); N.ereignis('fund', String(d.nr), 'gefunden', d.name); }); hoere('begegnung', d => { Anz.ansage(d.name, 'Seltene Begegnung', 3); N.ereignis('begegnung', d.id, 'erlebt', d.name); }); hoere('kunststueck', d => N.ereignis('kunst', d.id, 'zum ersten Mal', d.name)); hoere('wachsen', d => { Anz.ansage(STUFEN[d.stufe].name, 'Dein Wurm wächst!', 3.4); N.ereignis('wurm', String(d.stufe), 'gewachsen', STUFEN[d.stufe].name); }); hoere('sprung', d => { if (d.name) { Anz.kunst(d.name + '!', d.pt); } else if (d.weit > 90) { Anz.kunst(Math.round(d.weit) + ' m!', d.pt); } }); hoere('zerlegt', d => { Anz.kunst(d.name + '!', d.pt); N.ereignis('maschine', d.typ, 'zerlegt', d.name); }); hoere('stern', d => { S.ich.f.sterne = d.zahl; S.ich.f.setzeGroesse(S.ich.f.groesse); Anz.ansage('Legenden-Stern ' + d.zahl, 'Der Wurm wird schneller', 3); N.ereignis('wurm', 'stern', 'erreicht', 'Legenden-Stern'); }); hoere('befreit', d => { Anz.ansage(d.name, 'Abbaufeld befreit', 3.4); N.ereignis('feld', String(d.nr), 'befreit', d.name); }); hoere('treffer', d => Ein.ruettel(.35 + .5 * d.stark)); hoere('landung', d => { if (d.wer === S.ich.f && d.wucht > 12) { Ein.ruettel(clamp(d.wucht / 50)); } }); hoere('knall', d => { if (d.g > 9) { Ein.ruettel(.9); } });
hoere('landung', d => { if (d.wer === S.ich.f && S.laeuft && d.plump) { Ein.ruettel(clamp(.35 + d.wucht / 45)); if (d.delfin > 1 && !d.tricks.length) { Anz.kunst('Delfinsprung ' + d.delfin + '×', d.pt); } } }); hoere('knapp', () => { if (S.laeuft) { Anz.kunst('Knapp!', 1); } }); hoere('kurvenschub', d => { if (d.stufe > 1 && S.laeuft) { Anz.kunst('Kurvenschub!'); } }); hoere('imfluss', () => { Anz.kunst('Im Fluss!', 5); N.ereignis('kunst', 'fluss', 'geschafft', 'Im Fluss'); });
hoere('wettritt', d => { if (d.phase === 'start') { Anz.ansage('Wettritt!', 'Zuerst am grünen Licht', 2.6); N.ereignis('wettritt', d.id, 'gestartet', d.name); } else if (d.phase === 'ziel') { Anz.ansage(d.sieg ? 'Gewonnen!' : 'Knapp verloren', d.sieg ? 'Das Wüstenvolk jubelt' : 'Ruf sie noch einmal', 3); N.ereignis('wettritt', d.id, d.sieg ? 'gewonnen' : 'verloren', d.name); } });
hoere('tor', d => { if (d.neu) { N.ereignis('ring', String(d.nr), 'durchflogen', 'Ring ' + (d.nr + 1)); } }); hoere('landung', d => { if (!S.laeuft) { return; } for (const t of new Set(d.tricks)) { N.ereignis('kunst', t, 'geschafft', KUNST[t] || t); } });
const freiAlt = new Set(); function neuFrei(still) { for (const a of AUSSEHEN) { const k = a.art + a.wert; if (offen(a) && !freiAlt.has(k)) { freiAlt.add(k); if (!still && a.brauch) { Anz.ansage(a.name, { umhang: 'Neuer Umhang', muster: 'Neues Umhangmuster', linie: 'Neue Leuchtlinien', haut: 'Neue Wurmhaut', staub: 'Neuer Staub' }[a.art], 2.4); } } } }
let nOrt = ''; function woBin() { const f = S.ich.f; let w = 'wueste', n = 'Offene Wüste'; for (const o of ORTE) { if (len(o.x - f.x, o.z - f.z) < o.r) { w = o.id; n = o.name; } } if (w !== nOrt) { nOrt = w; N.aktiv('ort', w, n); } }

// ---------- pause ----------
function anhalten(auf) { if (!laeuft || pause) { return; } pause = true; Ein.loslassen(); if (ton) { ton.pause(true); } auf(); N.aktiv('schirm', 'pause', 'Pause und Sammlung'); nOrt = ''; }
function weiter() { if (!pause) { return; } pause = false; letzte = 0; if (ton) { ton.c.resume().catch(() => { }); ton.pause(false); } optionen(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { sichere(); if (ton) { ton.c.suspend().catch(() => { }); } if (laeuft && !pause) { anhalten(() => Menue.auf()); } } else if (ton) { ton.c.resume().catch(() => { }); } }); addEventListener('pagehide', sichere); setInterval(() => { if (laeuft && !pause) { sichere(); } }, 20000);

// ---------- main loop: fixed physics steps, fitted to the refresh rate of the display ----------
let sparsam = 0, letzte = 0, rest = 0, hz = [], schrittZeit = DT, soll = 16.7;
function takten(ms) { if (hz.length < 50) { hz.push(ms); return; } if (hz.fertig) { return; } hz.fertig = true; const s = [...hz].sort((a, b) => a - b), m = s[s.length >> 2]; const r = 1000 / m; if (r > 50) { const n = Math.max(1, Math.round(r / 62)); schrittZeit = clamp(n / r, 1 / 90, 1 / 48); soll = n * m; } }
function takt(jetzt) {
    requestAnimationFrame(takt); if (document.hidden) { letzte = 0; return; } let ms = letzte ? jetzt - letzte : 16.7; if (ms > 400) { ms = 16.7; } takten(ms); if (pause) { letzte = jetzt; return; }
    // a new version is being fetched while the title runs: draw rarely, otherwise the browser puts the new worker off
    if (!laeuft && !S.einst && window.FRISCH && window.FRISCH.zustand === 'laedt') { if (jetzt - sparsam < 1500) { return; } sparsam = jetzt; }
    letzte = jetzt; rest += ms / 1000; const st = schrittZeit; if (rest < st * .72) { return; } let n = Math.max(1, Math.round(rest / st)); if (n > 5) { n = 5; rest = n * st; } rest = clamp(rest - n * st, -st * .5, st * .5);
    let e = laeuft ? Ein.lies() : null; for (let i = 0; i < n; i++) { if (laeuft) { e = S.auto ? Object.assign(e, autoEingabe(S.ich.f, S.auto)) : Abl.hilf(e, st); schritt(e, st); Ein.verbraucht(); } else if (S.einst) { schritt(ANROLL, st); } else { const t = S.titelEin && S.titelEin(); schritt(t ? autoEingabe(S.ich.f, t) : null, st); } }
    const dt = n * st; if (laeuft) { S.kam.schau(Ein.E.schauX, Ein.E.schauY); if (!Ein.E.schauX && !Ein.E.schauY) { /* swings back by itself */ } else { S.kam.ruhe = 0; } Ein.E.schauX = Ein.E.schauY = 0; Abl.hinweise(); } bild(dt); zeichne(dt); hoeren(dt); if (laeuft) { Anz.setze(S, dt); } sek += dt; if (sek > 1) { sek = 0; if (laeuft) { woBin(); neuFrei(); } } Guete.misst(S, ms * Math.max(1, Math.round(soll / Math.max(1, ms))), Math.max(soll, 16.6), passe);
} let sek = 0; const ANROLL = { lenk: 0, gas: 0, tauch: false, schub: false, roll: 0, figur: 0, ruf: false };

async function reite() {
    if (laeuft || S.einst || !S.bereit) { return; } tonAn(); melde('knopf'); if (matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled && !matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches) { document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { }); }
    document.body.classList.add('dunkel'); $('start').classList.add('weg'); await new Promise(o => setTimeout(o, 380)); $('start').hidden = true; if (!D.zeit) { uhr.zeit = 0; } ueberspringen = Abl.einstieg(() => { laeuft = S.laeuft = true; ueberspringen = null; Anz.zeige(true); neuFrei(true); S.ich.f.sterne = sterne(); S.ich.f.setzeGroesse(S.ich.f.groesse); Abl.beginn(); N.aktiv('ort', 'wueste', 'Offene Wüste'); }); document.body.classList.remove('dunkel');
}
feld.addEventListener('pointerdown', () => { if (ueberspringen) { ueberspringen(); } }); addEventListener('keydown', e => { if (ueberspringen && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) { ueberspringen(); } });

async function los() {
    lade(!!test); if (window.FRISCH) { window.FRISCH.start({ version: VERSION, ruhig: () => !laeuft && !S.einst || pause && !Menue.offenIst(), zeigen: () => !laeuft && !S.einst }); }
    if (S.pruefen) { document.body.classList.remove('laedt'); $('start').hidden = true; const t = await import('../tests/pruefer.js'); await t.starte(PA, { S, baue, schritt, bild, zeichne, groesse, autoEingabe, DT, feld, Anz, Abl, Menue, Ein, reite, optionen }); return; }
    if (window.NUTZUNG) { window.NUTZUNG.start('WurmRITT', { farbe: '#c2571f', name: (a, w) => ({ ort: (ort(w) || {}).name, kunst: KUNST[w], begegnung: BEGEG[w], fund: FUNDARTEN[+w % 8] && FUNDARTEN[+w % 8][1], wurm: STUFEN[+w] && STUFEN[+w].name }[a] || w), arten: { ort: 'Orte', kunst: 'Kunststücke', begegnung: 'Begegnungen', fund: 'Fundstücke', wurm: 'Wurmgröße', ring: 'Ringe', maschine: 'Zerlegte Maschinen', feld: 'Befreite Felder', wettritt: 'Wettritte', aussehen: 'Aussehen', schirm: 'Bildschirme' }, bericht: () => ({ fassung: VERSION, bild: { stufe: Guete.G.stufe, grafik: Guete.G.name, ms: soll }, stand: { ...D, karte: undefined } }) }); N.aktiv('schirm', 'start', 'Startbildschirm'); }
    const gl = feld.getContext('webgl2', KONTEXT); S.marken.push(['kontext', Math.round(performance.now())]); const g = Guete.schaetze(gl), balken = $('lade').firstElementChild; S.marken.push(['karte', Math.round(performance.now())]); try { if (!gl) { throw new Error('WebGL 2'); } await baue(feld, { guete: g, context: gl, stand: v => { S.marken.push([v, Math.round(performance.now())]); balken.style.width = v * 100 + '%'; } }); } catch (e) { const p = document.createElement('p'); p.style.cssText = 'position:fixed;left:8vw;right:8vw;top:38%;text-align:center;font-size:20px;z-index:9'; p.textContent = 'Das Spiel konnte nicht starten. Es braucht einen aktuellen Browser mit 3D-Grafik (WebGL 2). Bitte neu laden.'; document.body.appendChild(p); console.error(e); return; }
    Guete.setze(S, g, passe); optionen(); addEventListener('resize', () => passe()); Menue.starte({ S, weiter, optionen, ereignis: N.ereignis }); Ein.starte(feld, { aktiv: () => laeuft && !pause, pause: () => { if (pause) { Menue.zu(); } else { anhalten(() => Menue.auf()); } }, karte: () => { if (!pause) { anhalten(Menue.karte); } else { Menue.zu(); } }, offen: () => pause, inLuft: () => S.ich.f.modus === 'luft', los: () => { if (!laeuft && !S.einst) { reite(); } } }); $('k-menue').onclick = () => anhalten(() => Menue.auf()); $('k-karte').onclick = () => anhalten(Menue.karte); $('k-los').onclick = reite;
    if (PA.has('zeit')) { uhr.zeit = zeitFuer(+PA.get('zeit')); } if (PA.has('geister')) { (await import('./geister.js')).rufeGeister(+PA.get('geister')); } S.marken.push(['fertig', Math.round(performance.now())]); Abl.titel(); S.kam.k.position.set(0, hoehe(0, 1200) + 9, 1200);
    // all shaders are compiled before the first picture is shown
    bild(DT); S.marken.push(['bild', Math.round(performance.now())]); try { if (S.R.compileAsync) { await S.R.compileAsync(S.szene, S.kam.k); } } catch (e) { S.R.compile(S.szene, S.kam.k); } S.marken.push(['shader', Math.round(performance.now())]); zeichne(DT); S.marken.push(['gemalt', Math.round(performance.now())]); const o = PA.get('ort'); if (PA.has('auto') || o) { S.auto = PA.has('auto') ? { ziel: o ? [ort(o).x, ort(o).z] : [0, -600], wild: true } : null; $('start').hidden = true; laeuft = S.laeuft = true; S.kameraFrei = null; S.ich.r.zeige(true); S.ich.f.setzeGroesse(+(PA.get('g') || D.groesse)); if (o) { const q = ort(o), w = q.x > 0 ? 1 : -1; S.ich.f.stelle(q.x - w * 0, q.z + q.r + 60, 0); } else { S.ich.f.stelle(0, 1338, 0); } Anz.zeige(true); if (S.auto) { S.teile.push({ schritt() { const a = S.auto; if (a.da) { a.da = false; a.i = ((a.i || 0) + 5) % 12; a.ziel = [ORTE[a.i].x, ORTE[a.i].z]; a.nah = 90; } } }); } }
    document.body.classList.remove('laedt'); $('lade').classList.add('weg'); $('k-los').disabled = false; requestAnimationFrame(takt);
    // the question for a new version may have run out of time while the world was built: ask once more
    setTimeout(() => { if (window.FRISCH && window.FRISCH.zustand === 'offline' && navigator.onLine) { window.FRISCH.pruefe(); } }, 1500);
}
los();
