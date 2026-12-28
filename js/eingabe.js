// eingabe.js - touch, mouse, keyboard and gamepad become one small set of values. Works with pointer events on every tablet.
import { clamp } from './mathe.js';
export const E = { lenk: 0, gas: 0, tauch: false, schub: false, roll: 0, figur: 0, ruf: false, schauX: 0, schauY: 0, art: 'tasten', irgend: false };
const T = {}, einmal = { roll: 0, figur: 0, ruf: false }; let stick = null, wisch = null, knT = null, knS = null, bereit = false, pad = null, feld = null, opt = {}; const kn = new Set(), ks = new Set();
const K = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyW: 'v', ArrowUp: 'v', KeyS: 'h', ArrowDown: 'h', Space: 't', ShiftLeft: 's', ShiftRight: 's' };

export function starte(leinwand, o) {
    feld = leinwand; opt = o; bereit = true; const st = document.getElementById('stick'), kp = st.firstElementChild;
    addEventListener('keydown', e => { if (e.repeat && !K[e.code]) { return; } if (!opt.aktiv()) { if (e.code === 'Escape' || e.code === 'KeyP') { opt.pause(); } else if (e.code === 'KeyM' && opt.offen && opt.offen()) { opt.karte(); } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && opt.los) { opt.los(); } return; } if (K[e.code]) { T[K[e.code]] = true; E.art = 'tasten'; e.preventDefault(); } else if (e.code === 'KeyQ') { einmal.roll = -1; } else if (e.code === 'KeyE') { einmal.roll = 1; } else if (e.code === 'KeyR') { einmal.figur = 1; } else if (e.code === 'KeyT') { einmal.figur = -1; } else if (e.code === 'KeyF') { einmal.ruf = true; } else if (e.code === 'Escape' || e.code === 'KeyP') { opt.pause(); } else if (e.code === 'KeyM') { opt.karte(); } else if (e.code === 'KeyC') { opt.blick(); } });
    addEventListener('keyup', e => { if (K[e.code]) { T[K[e.code]] = false; } }); addEventListener('blur', loslassen); document.addEventListener('visibilitychange', loslassen);
    const breit = () => innerWidth, gross = () => Math.min(innerWidth, innerHeight) * .13;
    feld.addEventListener('pointerdown', e => {
        if (!opt.aktiv()) { return; } try { feld.setPointerCapture(e.pointerId); } catch (x) { /* not on every browser */ }
        if (e.pointerType === 'mouse') { if (e.button === 2 || e.button === 1) { wisch = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), maus: true }; } else { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, maus: true }; } E.art = 'maus'; return; }
        E.art = 'finger'; if (e.clientX < breit() * .46 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; st.style.left = e.clientX + 'px'; st.style.top = e.clientY + 'px'; st.classList.add('an'); kp.style.transform = ''; } else if (!wisch) { wisch = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; }
    });
    feld.addEventListener('pointermove', e => {
        if (stick && e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const r = stick.maus ? innerWidth * .22 : gross(), l = Math.hypot(dx, dy); if (!stick.maus && l > r * 1.35) { const z = (l - r * 1.35) / l; stick.x += dx * z; stick.y += dy * z; dx = e.clientX - stick.x; dy = e.clientY - stick.y; st.style.left = stick.x + 'px'; st.style.top = stick.y + 'px'; } stick.dx = clamp(dx / r, -1, 1); stick.dy = clamp(dy / (stick.maus ? innerHeight * .3 : r), -1, 1); if (!stick.maus) { const q = Math.min(1, r / Math.max(1, l)); kp.style.transform = `translate(${dx * q}px,${dy * q}px)`; } }
        else if (wisch && e.pointerId === wisch.id) { const dx = e.clientX - wisch.x, dy = e.clientY - wisch.y; wisch.x = e.clientX; wisch.y = e.clientY; const gx = e.clientX - wisch.x0, gy = e.clientY - wisch.y0; if (opt.inLuft() && !wisch.fertig) { const m = innerHeight * .055; if (Math.abs(gx) > m && Math.abs(gx) > Math.abs(gy)) { einmal.roll = Math.sign(gx); wisch.fertig = true; } else if (Math.abs(gy) > m) { einmal.figur = gy < 0 ? 1 : -1; wisch.fertig = true; } } else if (!opt.inLuft()) { E.schauX += dx / innerHeight; E.schauY += dy / innerHeight; } }
    });
    const weg = e => { if (stick && e.pointerId === stick.id) { stick = null; st.classList.remove('an'); } if (wisch && e.pointerId === wisch.id) { wisch = null; } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) { feld.addEventListener(n, weg); }
    feld.addEventListener('contextmenu', e => e.preventDefault()); feld.addEventListener('wheel', e => { if (opt.aktiv()) { E.schauY += e.deltaY * .0006; } }, { passive: true });
    knT = document.getElementById('k-tauch'); knS = document.getElementById('k-schub'); const halte = (el, m) => { el.addEventListener('pointerdown', e => { e.preventDefault(); if (!opt.aktiv()) { return; } m.add(e.pointerId); el.classList.add('an'); E.art = e.pointerType === 'mouse' ? 'maus' : 'finger'; try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) { el.addEventListener(n, e => { m.delete(e.pointerId); if (!m.size) { el.classList.remove('an'); } }); } el.addEventListener('contextmenu', e => e.preventDefault()); }; halte(knT, kn); halte(knS, ks);
    document.getElementById('k-ruf').addEventListener('pointerdown', e => { e.preventDefault(); einmal.ruf = true; });
}
export function loslassen() { for (const k in T) { T[k] = false; } stick = null; wisch = null; kn.clear(); ks.clear(); const s = document.getElementById('stick'); if (s) { s.classList.remove('an'); knT && knT.classList.remove('an'); knS && knS.classList.remove('an'); } }
const alt = {};
export function lies() {
    let l = (T.r ? 1 : 0) - (T.l ? 1 : 0), g = (T.v ? 1 : 0) - (T.h ? 1 : 0), t = !!T.t || kn.size > 0, s = !!T.s || ks.size > 0; if (stick && stick.dx !== undefined) { const w = q => Math.abs(q) < .08 ? 0 : Math.sign(q) * Math.pow((Math.abs(q) - .08) / .92, 1.35); l += w(stick.dx); g += Math.abs(stick.dy) < .35 ? 0 : -Math.sign(stick.dy) * (Math.abs(stick.dy) - .35) / .65; }
    const ps = navigator.getGamepads ? navigator.getGamepads() : []; pad = null; for (const p of ps) if (p && p.connected) { pad = p; break; }
    if (pad) { const a = i => Math.abs(pad.axes[i] || 0) < .14 ? 0 : pad.axes[i], b = i => !!(pad.buttons[i] && pad.buttons[i].pressed), neu = i => { const j = b(i), r = j && !alt[i]; alt[i] = j; return r; }; l += a(0); g += -a(1); t = t || b(0); s = s || b(1) || b(7); if (neu(4)) { einmal.roll = -1; } if (neu(5)) { einmal.roll = 1; } if (neu(3)) { einmal.figur = 1; } if (neu(6)) { einmal.figur = -1; } if (neu(2)) { einmal.ruf = true; } if (neu(9)) { opt.pause(); } if (neu(8)) { opt.karte(); } if (neu(11)) { opt.blick(); } E.schauX += a(2) * .02; E.schauY += a(3) * .012; if (a(0) || a(1) || t || s) { E.art = 'pad'; } }
    E.lenk = clamp(l, -1, 1); E.gas = clamp(g, -1, 1); E.tauch = t; E.schub = s; E.roll = einmal.roll; E.figur = einmal.figur; E.ruf = einmal.ruf; return E;
}
// the one-time presses count for exactly one physics step
export function verbraucht() { einmal.roll = einmal.figur = 0; einmal.ruf = false; E.roll = E.figur = 0; E.ruf = false; }

// short shake of the device: phones and tablets with a motor, gamepads
export function ruettel(k) { try { if (navigator.vibrate && E.art === 'finger') { navigator.vibrate(Math.round(15 + 70 * k)); } if (pad && pad.vibrationActuator) { pad.vibrationActuator.playEffect('dual-rumble', { duration: 90 + 260 * k, strongMagnitude: Math.min(1, k), weakMagnitude: Math.min(1, k * .7) }).catch(() => { }); } } catch (e) { /* not on this device */ } }
