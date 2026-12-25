/* WurmRITT - sw.js: offline. The app files are stored at installation; a new version replaces them.
   VERSION, STAND and the list are written by tools\Update-Dateilisten.ps1 - do not edit by hand. */
var VERSION = '1.0.0';
var STAND = 'b084d14f98';
var KERN = 'wurmritt-' + VERSION + '-' + STAND;
var LISTE = [
    /* LISTE-ANFANG */
    './',
    'css/app.css',
    'img/app-120.png',
    'img/app-152.png',
    'img/app-167.png',
    'img/app-180.png',
    'img/app-192.png',
    'img/app-512.png',
    'img/app-maske-512.png',
    'js/ablauf.js',
    'js/anzeige.js',
    'js/eingabe.js',
    'js/ereignis.js',
    'js/fahrbild.js',
    'js/fahrt.js',
    'js/felsen-form.js',
    'js/frisch.js',
    'js/gelaende.js',
    'js/guete.js',
    'js/haufen.js',
    'js/haupt.js',
    'js/himmel.js',
    'js/kamera.js',
    'js/karte.js',
    'js/leben.js',
    'js/licht.js',
    'js/maschinen.js',
    'js/mathe.js',
    'js/menue.js',
    'js/modelle.js',
    'js/natur.js',
    'js/nutzung.js',
    'js/orte-daten.js',
    'js/orte.js',
    'js/reiter-knochen.js',
    'js/reiter.js',
    'js/sammeln.js',
    'js/spiel.js',
    'js/stand.js',
    'js/stoffe.js',
    'js/teilchen.js',
    'js/ton-bau.js',
    'js/ton.js',
    'js/uhr.js',
    'js/version.js',
    'js/welt-koerper.js',
    'js/welt.js',
    'js/wurm.js',
    'js/zustand.js',
    'kukifex.json',
    'lib/three-LICENSE.txt',
    'lib/three.core.js',
    'lib/three.module.js',
    'manifest.webmanifest',
    'modelle/bauten.bin',
    'modelle/fels.bin',
    'modelle/figur.bin',
    'modelle/hoehe.bin',
    'modelle/hoehle.bin',
    'modelle/maschine.bin',
    'modelle/oben.bin',
    'modelle/schlucht.bin',
    'modelle/wrack.bin'
    /* LISTE-ENDE */
];

self.addEventListener('install', function (ev) {
    ev.waitUntil(caches.open(KERN).then(function (c) { return c.addAll(LISTE.map(function (u) { return new Request(u, { cache: 'reload' }); }));   // past the browser cache: never mix files of two versions
    }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
    var gabAlte = false;
    ev.waitUntil(caches.keys().then(function (namen) {
        return Promise.all(namen.map(function (n) {
            if (n !== KERN && n.indexOf('wurmritt-') === 0) { gabAlte = true; return caches.delete(n); }
        }));
    }).then(function () { return self.clients.claim(); }).then(function () { return gabAlte ? alteSeiten() : null; }));
});
// Pages of versions before frisch.js do not know how to renew themselves: whoever does not answer is loaded again, once.
function alteSeiten() {
    return self.clients.matchAll({ type: 'window' }).then(function (l) {
        return Promise.all(l.map(function (s) {
            return new Promise(function (ok) {
                var k = new MessageChannel(), uhr = setTimeout(function () { try { if (s.navigate) { s.navigate(s.url).catch(function () { /* next start */ }); } } catch (e) { /* next start */ } ok(); }, 1500);
                k.port1.onmessage = function () { clearTimeout(uhr); ok(); };
                s.postMessage({ frisch: 'neu' }, [k.port2]);
            });
        }));
    });
}
self.addEventListener('fetch', function (ev) {
    var anfrage = ev.request;
    if (anfrage.method !== 'GET') { return; }
    var url = new URL(anfrage.url);
    if (url.origin !== self.location.origin || /\/sw\.js$/.test(url.pathname)) { return; }      // sw.js = the question for a new version
    ev.respondWith(caches.match(anfrage, { ignoreSearch: true }).then(function (treffer) {
        if (treffer) { return treffer; }
        return fetch(anfrage).then(function (antwort) {
            if (antwort && antwort.status === 200 && antwort.type === 'basic') {
                var kopie = antwort.clone();
                caches.open(KERN).then(function (c) { c.put(anfrage, kopie); });
            }
            return antwort;
        });
    }));
});
