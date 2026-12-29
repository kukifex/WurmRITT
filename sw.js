/* WurmRITT - sw.js: offline. The app files are stored at installation; a new version replaces them.
   VERSION, STAND and the list are written by tools\Update-Dateilisten.ps1 - do not edit by hand. */
var VERSION = '1.4.0';
var STAND = 'f19adfb85f';
var KERN = 'wurmritt-' + VERSION + '-' + STAND;
var GROSS_LAGER = 'wurmritt-gross';     // models and three.js survive app updates: kept under their checksum, fetched only when they change
var GROSS = {
    /* GROSS-ANFANG */
    'lib/three.core.js': 'd1b399088423',
    'lib/three.module.js': '39285d39d35c',
    'modelle/bauten.bin': '39e656a96aab',
    'modelle/fels.bin': '8770b8e327b6',
    'modelle/figur.bin': '2ddf02ecb6ff',
    'modelle/hoehe.bin': '4f8fbed7674f',
    'modelle/hoehle.bin': 'cb2bd8afaea6',
    'modelle/jagd.bin': '6641d45681cb',
    'modelle/maschine.bin': '66f02258b22d',
    'modelle/oben.bin': '964db93d7820',
    'modelle/schlucht.bin': '13789b526902',
    'modelle/wrack.bin': '199586fa63c5'
    /* GROSS-ENDE */
};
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
    'js/aufsprung.js',
    'js/eigenbau.js',
    'js/eingabe.js',
    'js/ereignis.js',
    'js/ereignisse.js',
    'js/fahrbild.js',
    'js/fahrt.js',
    'js/felsen-form.js',
    'js/frisch.js',
    'js/front.js',
    'js/gelaende.js',
    'js/guete.js',
    'js/haende.js',
    'js/haufen.js',
    'js/haupt.js',
    'js/himmel.js',
    'js/jagd.js',
    'js/kamera.js',
    'js/karte.js',
    'js/krone.js',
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
    'js/sage.js',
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
    'js/wettritt.js',
    'js/windhammer.js',
    'js/wurm.js',
    'js/zustand.js',
    'kukifex.json',
    'lib/three-LICENSE.txt',
    'manifest.webmanifest'
    /* LISTE-ENDE */
];

function schluessel(f) { return f + '?h=' + GROSS[f]; }
self.addEventListener('install', function (ev) {
    ev.waitUntil(Promise.all([
        caches.open(KERN).then(function (c) { return c.addAll(LISTE.map(function (u) { return new Request(u, { cache: 'reload' }); })); }),   // past the browser cache: never mix files of two versions
        caches.open(GROSS_LAGER).then(function (c) { return Promise.all(Object.keys(GROSS).map(function (f) { var s = schluessel(f); return c.match(s).then(function (da) { return da ? null : c.add(new Request(s, { cache: 'reload' })); }); })); })
    ]).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
    var gabAlte = false;
    ev.waitUntil(caches.keys().then(function (namen) {
        return Promise.all(namen.map(function (n) {
            if (n !== KERN && n !== GROSS_LAGER && n.indexOf('wurmritt-') === 0) { gabAlte = true; return caches.delete(n); }
        }));
    }).then(function () {        // big files of older versions go
        return caches.open(GROSS_LAGER).then(function (c) { return c.keys().then(function (l) { var an = Object.keys(GROSS).map(function (f) { return new URL(schluessel(f), self.location.href).href; }); return Promise.all(l.map(function (r) { return an.indexOf(r.url) < 0 ? c.delete(r) : null; })); }); });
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
    var rel = url.pathname.slice(new URL('./', self.location.href).pathname.length);
    if (GROSS[rel]) { ev.respondWith(caches.open(GROSS_LAGER).then(function (c) { return c.match(schluessel(rel)); }).then(function (da) { return da || fetch(anfrage); })); return; }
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
