// orte-daten.js - the fixed map: places, rock ramps, paths. Metres; x = east, z = south, yaw 0 looks north (-z).
export const WELT = 4096, RAND = 1840;                        // side length of the height map; radius of the storm wall
export const vor = w => [-Math.sin(w), -Math.cos(w)];         // yaw -> direction on the ground

export const ORTE = [
    { nr: 1, id: 'duenen', name: 'Dünenmeer', x: 0, z: 700, r: 330 },
    { nr: 2, id: 'rampen', name: 'Rampenfelsen', x: -720, z: 900, r: 300 },
    { nr: 3, id: 'stadt', name: 'Versunkene Stadt', x: -360, z: 110, r: 230 },
    { nr: 4, id: 'hoehlen', name: 'Kristallhöhlen', x: 350, z: -700, r: 210 },
    { nr: 5, id: 'glimmer', name: 'Glimmerfelder', x: 1370, z: -120, r: 290 },
    { nr: 6, id: 'fabrik', name: 'Raumfabrik', x: 1230, z: -960, r: 240 },
    { nr: 7, id: 'hafen', name: 'Raumhafen', x: 640, z: 210, r: 230 },
    { nr: 8, id: 'wrack', name: 'Schiffswrack', x: -1330, z: 290, r: 220 },
    { nr: 9, id: 'schlucht', name: 'Felsenschlucht', x: -1130, z: -800, r: 260 },
    { nr: 10, id: 'lager', name: 'Lager des Wüstenvolks', x: -1330, z: -1255, r: 130 },
    { nr: 11, id: 'friedhof', name: 'Wurmfriedhof', x: -270, z: -1290, r: 230 },
    { nr: 12, id: 'oase', name: 'Oase und Salzsee', x: 1270, z: 860, r: 330 },
    // kept free for the online mode: they are ordinary sights today
    { nr: 13, id: 'start', name: 'Alte Rennbahn', x: 610, z: 1340, r: 130, neben: true },
    { nr: 14, id: 'krater', name: 'Kraterarena', x: 720, z: -1420, r: 170, neben: true }
];
export const ort = id => ORTE.find(o => o.id === id);

// rock ramps: foot x, z, yaw of the run-up, length, height, width; ziel = what waits behind it
export const RAMPEN = [
    { x: 0, z: 1035, w: 0, l: 62, h: 13, b: 26, ziel: 'ring' },
    { x: -430, z: 985, w: 1.36, l: 58, h: 15, b: 20, ziel: 'ring' },
    { x: -655, z: 940, w: 1.42, l: 62, h: 18, b: 20, ziel: 'bogen' },
    { x: -870, z: 905, w: 1.0, l: 62, h: 20, b: 20, ziel: 'ring' },
    { x: -345, z: 425, w: .06, l: 60, h: 17, b: 20, ziel: 'stadt' },
    { x: 470, z: 505, w: -.55, l: 60, h: 17, b: 20, ziel: 'hafen' },
    { x: -1085, z: 350, w: 1.33, l: 60, h: 17, b: 20, ziel: 'wrack' },
    { x: 1120, z: -690, w: -.38, l: 60, h: 18, b: 20, ziel: 'fabrik' },
    { x: 1140, z: 110, w: -.9, l: 58, h: 16, b: 20, ziel: 'glimmer' },
    { x: -830, z: -700, w: 1.45, l: 62, h: 20, b: 20, ziel: 'schlucht' },
    { x: -285, z: -985, w: 0, l: 60, h: 17, b: 20, ziel: 'friedhof' },
    { x: 965, z: 700, w: -2.05, l: 60, h: 16, b: 20, ziel: 'oase' },
    { x: 705, z: -1165, w: 0, l: 60, h: 18, b: 22, ziel: 'krater' },
    { x: 300, z: -395, w: -.12, l: 64, h: 24, b: 22, ziel: 'hoehlen' },
    { x: 860, z: 1290, w: 1.5, l: 58, h: 14, b: 22, ziel: 'ring' },
    { x: 150, z: -60, w: .35, l: 60, h: 17, b: 20, ziel: 'bogen' },
    { x: -1180, z: -1560, w: -1.2, l: 60, h: 17, b: 20, ziel: 'ring' },
    { x: 1500, z: 420, w: 2.2, l: 60, h: 17, b: 20, ziel: 'ring' }
];
// height of the ramp's surface above its foot; q = sideways, t = 0 .. 1 along the ramp; null = beside it
export function rampeOben(r, q, t) {
    const b = r.b / 2 * (1 - .18 * t); if (t < 0 || t > 1 || Math.abs(q) > b) { return null; }
    const e = Math.abs(q) / b; return r.h * Math.pow(t, 1.9) - e * e * e * e * 1.4 - .5;
}

export const SCHLUCHT = [[-905, -560], [-985, -680], [-1130, -700], [-1185, -850], [-1330, -925], [-1310, -1090]];
// the same way with both exits: the corridor has to leave the rock
export const SCHLUCHT_LANG = [[-822, -436], ...SCHLUCHT, [-1296, -1215]];
export const SCHLUCHT_BREITE = 19;
// tunnels of the crystal caves: polyline with radius; "eng" only fits small worms
export const TUNNEL = [
    { p: [[330, -500], [345, -600], [365, -700]], r: 17 },
    { p: [[365, -700], [325, -790], [285, -905]], r: 17 },
    { p: [[365, -700], [470, -715], [585, -675]], r: 15 },
    { p: [[365, -700], [255, -672], [130, -690]], r: 6.5, eng: true }
];
export const HALLE = { x: 365, z: -700, r: 50, h: 40 };
export const SEE_HOEHLE = { x: 388, z: -722, r: 24, y: 3.2 };
export const SEE_OASE = { x: 1395, z: 960, r: 95, y: 1.1 };
export const WRACK = { x: -1330, z: 290, w: 1.33, neig: -.07 };
export const HAFEN_PLATZ = [[640, 210], [560, 120], [735, 130]];
export const START = { x: 0, z: 1338, w: 0 };
