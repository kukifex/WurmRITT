// pruef.js - only for tests: report to the test server, pictures and film strips straight from the canvas.
export const bericht = o => fetch('/_bericht', { method: 'POST', body: JSON.stringify(o) }).catch(() => {});
export async function bild(leinwand, name) { const b = await new Promise(ok => leinwand.toBlob(ok, 'image/jpeg', .88)); await fetch('/_bild/' + name + '.jpg', { method: 'POST', body: b }).catch(() => {}); }
// contact sheet: add() copies the current picture into the next field
export class Bogen {
    constructor(spalten, b, h) { this.s = spalten; this.b = b; this.h = h; this.n = 0; this.c = document.createElement('canvas'); this.x = this.c.getContext('2d'); this.l = []; }
    add(quelle, text = '') { const c = document.createElement('canvas'); c.width = this.b; c.height = this.h; const x = c.getContext('2d'); x.drawImage(quelle, 0, 0, this.b, this.h); x.font = '600 13px system-ui'; x.fillStyle = '#000a'; x.fillRect(0, 0, x.measureText(text).width + 10, 18); x.fillStyle = '#fff'; x.fillText(text, 5, 13); this.l.push(c); }
    async sende(name) { const z = Math.ceil(this.l.length / this.s); this.c.width = this.s * this.b; this.c.height = z * this.h; this.l.forEach((c, i) => this.x.drawImage(c, (i % this.s) * this.b, Math.floor(i / this.s) * this.h)); await bild(this.c, name); this.l = []; }
}
