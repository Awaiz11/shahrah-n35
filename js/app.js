// The page: scroll, gear lever, engine, instruments, build-your-own and booking
import * as X from './scene.js';
import * as A from './sound.js';
import { shots } from './shots.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], S = X.S, body = document.body;
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = () => innerWidth <= 800; S.shots = shots; S.live = false;

// ---------- where are we on the page ----------
const tracks = $$('.tr').map(el => ({ el, pan: $('.pan', el), k: +el.dataset.k, k2: +(el.dataset.k2 ?? el.dataset.k), h: +el.dataset.h, dash: el.dataset.dash, alt: +el.dataset.alt || 217, place: el.dataset.place || 'Lahore', o: -1 }));
const solids = $$('.solid, #road, footer'); let flat = false, vh = 1, cover = [], marks = [], y = 0, stop = tracks[0], kT = 0, k = 0, jump = false;
tracks.forEach(t => { if (t.dash === 'small') t.pan.classList.add('hasdash'); });
function measure() {
  const H = innerHeight; if (!(small() && vh > 1 && Math.abs(H - vh) < 130 && measure.w === innerWidth)) { vh = H; measure.w = innerWidth; } S.shade = small() ? [.94, .78, .34, .64, 1, 1] : [.66, .42, .26, .58, 0, 1]; // the phone's address bar must not make the page jump
  tracks.forEach(t => t.el.style.height = Math.round(t.h * vh) + 'px'); const Y = scrollY;
  tracks.forEach((t, i) => { t.a = t.el.getBoundingClientRect().top + Y; t.b = t.a + t.el.offsetHeight - vh; }); tracks.forEach((t, i) => { const n = tracks[i + 1]; t.near = n && n.a - t.b < vh * 1.05; });
  cover = []; for (const e of solids) { const r = e.getBoundingClientRect(), c = [r.top + Y, r.bottom + Y], l = cover.at(-1); if (l && c[0] - l[1] < 4) l[1] = c[1]; else cover.push(c); }
  marks = ['park', 'numbers', 'drive', 'make', 'reserve'].map((id, i) => ['PNDMR'[i], $('#' + id).getBoundingClientRect().top + Y]).filter(m => !flat || m[0] !== 'N');
}
const covered = () => cover.some(([a, b]) => y >= a - 2 && y + vh <= b + 2);
function place() { // scroll position -> camera position
  let i = 0; while (i < tracks.length - 1 && y > tracks[i].b + (tracks[i].near ? vh / 2 : (tracks[i + 1].a - tracks[i].b) / 2)) i++; stop = tracks[i];
  const p = tracks[i - 1], n = tracks[i + 1]; let q;
  if (y > stop.b) q = n && stop.near ? mix(stop.k2, n.k, (y - stop.b) / vh) : stop.k2; else if (y < stop.a) q = p && p.near ? mix(p.k2, stop.k, 1 - (stop.a - y) / vh) : stop.k; else q = mix(stop.k, stop.k2, stop.b > stop.a ? (y - stop.a) / (stop.b - stop.a) : 0);
  kT = stop.k === 16 && y >= stop.a - vh ? 16 + tab : q;
  for (const [j, t] of tracks.entries()) { const prev = tracks[j - 1], inn = j === 0 ? 1 : ss(t.a - vh * (prev.near ? .36 : .62), t.a - vh * (prev.near ? .06 : .25), y), out = t.near ? 1 - ss(t.b + vh * .05, t.b + vh * .34, y) : y > t.b + vh ? 0 : 1; const o = Math.round(inn * out * 100) / 100; if (o !== t.o) { if ((o > 0) !== (t.o > 0)) { t.pan.classList.toggle('on', o > 0); t.pan.inert = o === 0; } t.o = o; t.pan.style.opacity = o; } }
}

// ---------- the car's own physics ----------
const RAT = [14.2, 9.6, 7.2, 5.85, 4.95, 4.25, 3.64], TYRE = 2.4115, IDLE = 950, CUT = 8600, VMAX = 95;
const car = { mode: 'off', t: 0, rpm: 0, thr: 0, thrS: 0, gear: 1, v: 0, shift: 0, lim: false, boost: 0, run: 0, load: 0, vol: 1, held: false, was: 0 };
const rattle = v => { if (car.lim !== v) { car.lim = v; A.limiter(v); } };
const pops = (n, vol, from = .10) => { let t = from; for (let i = 0; i < n; i++) { A.bang(vol * (1 - i / n * .6) * (.6 + .6 * Math.random()), .92 + Math.random() * .4, t); t += .055 + Math.random() * .075 + (Math.random() < .25 ? .12 : 0); } };
function step(dt, road, cruise) {
  const c = car; c.thrS += ((c.held ? 1 : 0) - c.thrS) * (1 - Math.exp(-dt * (c.held ? 14 : 9))); c.t += dt; let load = 0, live = c.mode === 'on' ? 1 : 0;
  if (c.mode === 'crank') { c.rpm = 210 + 34 * Math.sin(c.t * 52); if (c.t > .88) { c.t = 0; if (c.held || road) { c.mode = 'on'; c.kick = 1; c.rpm = 700; } else { c.mode = 'show'; A.show(true); } } }
  else if (c.mode === 'show') { // the start-up is one recording: the needle follows the revs that were logged with it, then the running engine takes over
    c.t = A.showT(c.t); const w = A.SHOW, q = c.t / w.step, i = Math.min(q | 0, w.rpm.length - 2); c.rpm = mix(w.rpm[i], w.rpm[i + 1], cl(q - i)); load = c.t < .3 ? 1 : 0; live = Math.sin(cl((c.t - w.fade[0]) / (w.fade[1] - w.fade[0])) * Math.PI / 2); if (c.held || road) { A.show(false); c.mode = 'on'; live = 1; } else if (c.t > w.len) c.mode = 'on'; }
  if (c.mode === 'show') c.run = live; else c.run += (live - c.run) * (1 - Math.exp(-dt * (live ? 26 : 7)));
  if (road) {
    const g0 = c.gear, full = c.thrS > .5, target = c.held ? VMAX : cruise; const push = c.held ? c.lim ? 0 : 13.5 * c.thrS * Math.max(.3, 1 - (c.v / 104) ** 2) * (c.shift > 0 ? .25 : 1) : cl((target - c.v) * .9, -5.5, 4); c.v = cl(c.v + push * dt, 0, VMAX + 1); if (c.v < cruise * .5 && !c.held) c.v = mix(c.v, cruise, 1 - Math.exp(-dt * 3));
    let r = c.v / TYRE * RAT[c.gear - 1] * 60; if (c.shift <= 0) { if (c.gear < 7 && r > (full ? 8250 : 3600)) c.gear++; else if (c.gear > 1 && c.held && c.thrS > .25 && c.v / TYRE * RAT[c.gear - 2] * 60 < 6400) c.gear--; else if (c.gear > 1 && !c.held && r < 1900) c.gear--; }
    if (c.gear !== g0) { c.shift = .13; A.hit('shift', full ? .45 : .16, c.gear > g0 ? 1 : 1.15); if (full && c.gear > g0 && c.mode === 'on') { A.bang(.75, .95 + Math.random() * .15, .03); if (Math.random() < .6) A.bang(.4, 1.15, .105); A.hit('fluS', .28 * c.boost, 1.1, .02); S.shake = Math.max(S.shake, 1.2); } }
    c.shift -= dt; r = Math.max(IDLE, c.v / TYRE * RAT[c.gear - 1] * 60); if (c.mode !== 'crank') c.rpm += (r - c.rpm) * (1 - Math.exp(-dt * (c.shift > 0 ? 22 : 40))); load = c.shift > 0 && full ? .1 : c.held ? c.thrS : cl(.16 + push * .1, 0, .5); rattle(c.mode === 'on' && c.held && c.gear === 7 && c.v > VMAX - .2); if (c.lim) load = 1;
  } else {
    c.v = 0; c.gear = 1; if (c.mode === 'on') {
      if (c.kick) { c.rpm += 9800 * dt; load = 1; if (c.rpm > 3600) c.kick = 0; }
      else if (c.lim) { const b = A.since(); c.rpm = b < .014 ? mix(8080, 8740, b / .014) : Math.max(8040, 8740 - 8600 * (b - .014)); load = 1; if (c.thrS < .6) rattle(false); }
      else { const thr = c.thrS, x = c.rpm / 1000, tq = 12500 * (.45 + .55 * ss(.8, 4.5, x)) * (.66 + .34 * c.boost); c.rpm += (thr * tq - (1 - thr) * (900 + c.rpm * .74) * ss(IDLE - 30, IDLE * 1.7, c.rpm)) * dt; if (c.rpm < IDLE) c.rpm += (IDLE - c.rpm) * (1 - Math.exp(-dt * 9)); load = thr; c.rpm += Math.sin(c.t * 7.3) * 14 * dt * 7 * (1 - thr); if (c.rpm > CUT) { c.rpm = CUT; if (thr > .6) rattle(true); } }
    } else rattle(false);
  }
  if (c.mode === 'off') { rattle(false); if (!road) { c.rpm = Math.max(0, c.rpm - (c.rpm * 2.6 + 500) * dt); c.run *= c.rpm > 60 ? 1 : 0; } }
  if (c.mode === 'on') { if (c.was > .55 && c.thrS <= .55 && !c.held) { if (c.boost > .22) { c.duck = .55; A.hit(c.boost > .7 ? 'fluL' : c.boost > .42 ? 'fluM' : 'fluS', .34 + .62 * c.boost, .95 + Math.random() * .12, .02, .22); } if (c.rpm > 3600) pops(c.rpm > 6500 ? 6 : 3, .5); } c.was = c.thrS; }
  c.boost += (c.thrS * ss(1800, 4600, c.rpm) * (c.mode === 'on' ? 1 : 0) - c.boost) * (1 - Math.exp(-dt * (c.held ? 2.4 : 9))); c.load += (load - c.load) * (1 - Math.exp(-dt * 24));
}
let glowT = 0, lastB = 9;
async function engine(on) {
  if (on === (car.mode !== 'off')) return; body.classList.toggle('run', on); $('#ess').setAttribute('aria-pressed', on); $$('[data-start] span').forEach(e => e.textContent = on ? 'Stop engine' : 'Start engine');
  if (!on) { car.mode = 'off'; car.held = false; A.show(false); rattle(false); $('#pedal').classList.remove('dn'); setTimeout(() => car.mode === 'off' && A.level(0), 900); return; }
  car.mode = 'wait'; const ok = await Promise.race([A.unlock(), new Promise(r => setTimeout(r, 1500, false))]); if (car.mode !== 'wait') return; A.level(ok || A.snd.ready ? .95 : 0); if (!ok) A.unlock().then(r => r && car.mode !== 'off' && A.level(.95)); if (S.speed > 0) { car.mode = 'on'; car.kick = 0; return; } A.hit('crank', .85, 1, 0, .3); car.mode = 'crank'; car.t = 0; S.shake = 1;
}

// ---------- instruments ----------
const dial = $('#dash'), needle = $('#needle'), arc = $('#arc'), gearE = $('#gear'), kmhE = $('#kmh'), altE = $('#altv'), plcE = $('#altp'), pedal = $('#pedal'), ang = r => -135 + 270 * r / 9000;
{ let h = ''; for (let i = 0; i <= 45; i++) { const a = ang(i * 200) * Math.PI / 180, big = i % 5 === 0, r0 = 108, r1 = big ? 92 : 100, red = i * 200 >= 8400; h += `<line class="${big ? '' : 's'}${red ? ' r' : ''}" x1="${(120 + Math.sin(a) * r0).toFixed(1)}" y1="${(120 - Math.cos(a) * r0).toFixed(1)}" x2="${(120 + Math.sin(a) * r1).toFixed(1)}" y2="${(120 - Math.cos(a) * r1).toFixed(1)}"/>`; if (big) h += `<text x="${(120 + Math.sin(a) * 75).toFixed(1)}" y="${(127 - Math.cos(a) * 75).toFixed(1)}">${i / 5}</text>`; } $('#ticks').innerHTML = h;
  const P = r => { const a = ang(r) * Math.PI / 180; return `${(120 + Math.sin(a) * 114).toFixed(1)} ${(120 - Math.cos(a) * 114).toFixed(1)}`; }; arc.setAttribute('d', `M${P(0)} A114 114 0 1 1 ${P(9000)}`); arc.setAttribute('pathLength', '1'); arc.style.strokeDasharray = '0 2'; }
const seen = {}; const put = (e, key, v) => { if (seen[key] !== v) { seen[key] = v; e.textContent = v; } };
let alt = 217;
function gauges(dt) {
  const kind = stop.dash && !covered() ? stop.dash : k > 8.55 && k < 15.6 && stop.k < 16 && !covered() ? 'small' : '', o = kind === 'big' ? stop.o : kind ? cl((k - 8.6) * 4) * (stop.near ? 1 : 1) : 0; if (seen.kind !== kind) { seen.kind = kind; dial.className = kind ? 'on ' + kind : ''; seen.hot = false; dial.setAttribute('aria-hidden', !kind); $('#pedal span').textContent = kind === 'small' ? (small() ? 'Hold' : 'Hold to go') : 'Hold to rev'; if (!kind) release(); } const os = o.toFixed(2); if (seen.o !== os) { seen.o = os; dial.style.opacity = os; }
  if (!kind) return; const a = ang(car.rpm).toFixed(1); if (seen.a !== a) { seen.a = a; needle.style.transform = `rotate(${a}deg)`; }
  alt += (stop.alt - alt) * (1 - Math.exp(-dt * 2.4)); slowT -= dt; if (slowT > 0) return; slowT = .07; // numbers change 14 times a second, the needle every frame
  const l = (car.rpm / 9000).toFixed(3); if (seen.l !== l) { seen.l = l; arc.style.strokeDasharray = l + ' 2'; } put(gearE, 'g', kind === 'big' ? 'N' : car.gear); const hot = car.rpm > 7900; if (seen.hot !== hot) { seen.hot = hot; dial.classList.toggle('hot', hot); } put(kmhE, 'v', Math.round(car.v * 3.6)); put(altE, 'h', Math.round(alt).toLocaleString('en-US')); put(plcE, 'p', stop.place);
}
let slowT = 0;
const press = e => { if (e.button > 0) return; e.preventDefault?.(); if (car.mode === 'off') engine(true); car.held = true; pedal.classList.add('dn'); e.pointerId != null && pedal.setPointerCapture?.(e.pointerId); }, release = () => { car.held = false; pedal.classList.remove('dn'); };
pedal.addEventListener('pointerdown', press); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pedal.addEventListener(n, release); pedal.addEventListener('contextmenu', e => e.preventDefault());
pedal.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press({}); } }); pedal.addEventListener('keyup', release); pedal.addEventListener('blur', release);
addEventListener('keydown', e => { if (e.code === 'KeyW' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && seen.kind) press({}); }); addEventListener('keyup', e => { if (e.code === 'KeyW') release(); }); addEventListener('blur', release);

// the screen behind the steering wheel
const dc = X.dash.getContext('2d'); let dashT = 0;
function screen() {
  const c = dc, W = 1024, H = 256; c.fillStyle = '#040302'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'; const am = '#ffa21f'; for (let i = 0; i < 18; i++) { const on = car.rpm / 9000 * 18 > i, h = 34 + i * 5.2; c.fillStyle = i > 15 ? (on ? '#ff3a22' : '#4a120a') : on ? am : '#3c270a'; c.fillRect(96 + i * 15, 168 - h, 11, h); }
  c.fillStyle = am; c.font = '600 26px Overpass,sans-serif'; c.textAlign = 'left'; c.fillText('rpm x 1000', 96, 206); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '800 140px Overpass,sans-serif'; c.fillText(Math.round(car.v * 3.6), 512, 158); c.font = '600 28px Overpass,sans-serif'; c.fillStyle = am; c.fillText('km/h', 512, 206);
  c.textAlign = 'left'; c.font = '800 44px Overpass,sans-serif'; 'PRNDM'.split('').forEach((g, i) => { c.fillStyle = i === 0 ? '#fff' : '#7a4c10'; c.fillText(g, 668 + i * 50, 92); }); c.fillStyle = '#fff'; c.font = '800 50px Overpass,sans-serif'; c.fillText('217 m', 668, 160); c.textAlign = 'right'; c.fillText('21°C', 936, 160); c.textAlign = 'left'; c.fillStyle = am; c.font = '600 26px Overpass,sans-serif'; c.fillText('Lahore', 668, 204); X.dashUpload();
}

// ---------- the climb ----------
const alti = $('#alti'); function climb() { const h = +alti.value, p = (1 - 2.25577e-5 * h) ** 5.25588, d = (1 - 2.25577e-5 * h) ** 4.25588; $('#alto').textContent = h.toLocaleString('en-US') + ' m'; $('#c1').textContent = Math.round(p * 100) + '%'; $('#c2').textContent = (2.1 / p).toFixed(1) + ' times'; $('#c4').textContent = Math.round(470 * d) + ' hp'; } alti.addEventListener('input', climb); climb();

// ---------- gear lever ----------
const lever = $('#lever'), knob = $('#knob'), links = $$('#gate a'), cut = document.createElement('div'); cut.style.cssText = 'position:fixed;inset:0;z-index:18;background:#0b0c0d;opacity:0;pointer-events:none;transition:opacity .17s'; body.append(cut); let gearNow = '';
function setGear() { let g = 'P'; for (const [n, a] of marks) if (y + vh * .45 >= a) g = n; if (g === gearNow) return; gearNow = g; links.forEach(l => { const on = l.dataset.g === g; l.classList.toggle('now', on); on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); if (on) knob.style.transform = `translateY(${l.offsetTop - links[0].offsetTop}px)`; }); $('#knobname').textContent = g; }
function go(id) { const t = document.getElementById(id); if (!t) return; lever.classList.remove('open'); $('#knobbtn').setAttribute('aria-expanded', 'false'); A.hit('shift', .5, .8); release(); cut.style.opacity = 1; setTimeout(() => { measure(); scrollTo(0, Math.round(t.getBoundingClientRect().top + scrollY) + (t.classList.contains('tr') ? 2 : 0)); jump = true; history.replaceState(null, '', '#' + id); const h = $('h1,h2', t); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none'; } setTimeout(() => cut.style.opacity = 0, 110); }, calm ? 0 : 175); }
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); go(a.hash.slice(1)); } else if (!e.target.closest('#lever')) lever.classList.remove('open'); });
$('#knobbtn').addEventListener('click', () => { const o = lever.classList.toggle('open'); $('#knobbtn').setAttribute('aria-expanded', o); if (o) { const l = links.find(l => l.dataset.g === gearNow); knob.style.transform = `translateY(${l.offsetTop - links[0].offsetTop}px)`; } }); addEventListener('keydown', e => { if (e.key === 'Escape') lever.classList.remove('open'); });
$('#ess').addEventListener('click', () => engine(car.mode === 'off')); $$('[data-start]').forEach(b => b.addEventListener('click', () => engine(car.mode === 'off')));

// ---------- make it yours ----------
const PAINT = [['Chinar green', '#0d4a30', '#04170f', 0], ['Tar black', '#17181a', '#050506', 0], ['Limewash', '#d9d5c6', '#8f8b7e', 0], ['Multan blue', '#0f47a8', '#041238', 9500], ['Attabad turquoise', '#0c8f98', '#03343c', 9500], ['Kinnow orange', '#d9560c', '#5a1a02', 9500], ['Anar red', '#a10f16', '#2f0205', 9500], ['Poplar gold', '#b8830f', '#4a2c02', 12000]];
const RIM = [['Silver', '#b9bbbd', 0], ['Bronze', '#9a6a38', 4200], ['Black', '#1b1c1e', 0]], CAL = [['Red', '#b8221c', 0], ['Yellow', '#e0a10a', 0], ['Black', '#141516', 0], ['Green', '#0f6a3e', 0]], HIDE = [['Tan', '#8a4a1f', 0], ['Oxblood', '#4f0f12', 0], ['Bone', '#c9bda4', 1800], ['Ink', '#1a1c22', 0], ['Moss', '#2f3d22', 1800]];
const pick = { paint: 0, rim: 0, cal: 0, hide: 0, plate: 'N 35' }; let tab = 0, tween = null; const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function swatches(host, label, list, key, col, act) { const l = document.createElement('p'); l.className = 'lab'; const w = document.createElement('div'); w.className = 'sw'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', label); list.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = col(q); b.setAttribute('aria-label', q[0]); b.title = q[0]; b.addEventListener('click', () => { pick[key] = i; A.hit('tick', .35); act(q, i); show(); }); w.append(b); }); host.append(l, w); return () => { [...w.children].forEach((b, i) => b.setAttribute('aria-pressed', i === pick[key])); const q = list[pick[key]], c = q[q.length - 1]; l.textContent = `${label}: ${q[0]}${c ? ', + $' + c.toLocaleString('en-US') : ''}`; }; }
const later = [swatches($('#o0'), 'Paint', PAINT, 'paint', q => q[1], q => { const a = S.paint.map(rgb), b = [q[1], q[2]].map(rgb); tween = { t: 0, a, b }; }), swatches($('#o1'), 'Wheels', RIM, 'rim', q => q[1], (q, i) => { S.rim = i; X.repaint(); }), swatches($('#o1'), 'Brake calipers', CAL, 'cal', q => q[1], q => { S.caliper = q[1]; X.repaint(); }), swatches($('#o2'), 'Leather', HIDE, 'hide', q => q[1], q => { S.leather = q[1]; X.repaint(); })];
function show() { later.forEach(f => f()); const p = PAINT[pick.paint], r = RIM[pick.rim], c = CAL[pick.cal], h = HIDE[pick.hide]; $('#price').textContent = '$' + (385000 + p[3] + r[2] + c[2] + h[2]).toLocaleString('en-US'); $('#spec').textContent = `${p[0]}, ${r[0].toLowerCase()} wheels, ${h[0].toLowerCase()} leather`; }
const tabs = $$('[role=tab]'); function setTab(i, foc) { tab = i; tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; $('#o' + j).hidden = j !== i; }); if (foc) tabs[i].focus(); A.hit('tick', .3); spinT = 0; } tabs.forEach((b, i) => { b.addEventListener('click', () => setTab(i)); b.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setTab((i + d + 4) % 4, true); } }); });
const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 250; function plate() { const t = pick.plate.trim() || 'N 35', c = pc.getContext('2d'); c.fillStyle = '#f4f4ee'; c.fillRect(0, 0, 1024, 250); c.fillStyle = '#131417'; c.textBaseline = 'alphabetic'; c.textAlign = 'center'; let f = 210; do { f -= 4; c.font = `700 ${f}px Overpass,sans-serif`; } while (c.measureText(t).width > 610); c.fillText(t, 350, 125 + f * .35); c.font = '700 108px Nastaliq,serif'; c.direction = 'rtl'; c.fillText('شاہراہ', 838, 150); X.plateUpload(pc); S.plate = t === 'N 35' ? 0 : 1; X.wake(); }
$('#ptext').addEventListener('input', e => { const v = e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ''); if (v !== e.target.value) e.target.value = v; pick.plate = v; S.ready && plate(); }); show();
let drag = null, spinT = 0, spinV = 0; addEventListener('pointerdown', e => { if (stop.k !== 16 || covered() || e.target.closest('.tx,#lever,#dash')) return; drag = { x: e.clientX, t: spinT }; }); addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !small()) { S.tx = (e.clientX / innerWidth - .5) * 2; S.ty = (e.clientY / vh - .5) * 2; } if (drag) { const n = drag.t - (e.clientX - drag.x) * .0062; spinV = n - spinT; spinT = n; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => drag = null);

// ---------- booking ----------
const form = $('#form'), taken = [1, 4, 7, 12, 18, 23, 29, 35], no = $('#no'); for (let i = 1; i <= 35; i++) { const o = document.createElement('option'); o.value = i; o.textContent = taken.includes(i) ? `${i}, taken` : `${i} of 35`; o.disabled = taken.includes(i); no.append(o); } no.value = 11; { const d = new Date(Date.now() + 864e5 * 2), iso = t => new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); form.date.min = iso(d); form.date.value = iso(new Date(+d + 864e5 * 12)); }
form.addEventListener('submit', e => { e.preventDefault(); const bad = [], f = form, chk = (n, ok, m) => { f[n].setAttribute('aria-invalid', !ok); if (!ok) bad.push([n, m]); }; chk('name', f.name.value.trim().length > 1, 'Tell us your name.'); chk('email', /^\S+@\S+\.\S{2,}$/.test(f.email.value), 'That email address looks incomplete.'); chk('date', f.date.value && f.date.value >= f.date.min, 'Pick a date from ' + new Date(f.date.min + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) + ' on.'); $('#err').textContent = bad.map(b => b[1]).join(' '); if (bad.length) { f[bad[0][0]].focus(); return; }
  const P = $('#pass'), row = (a, b) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); return d; }; P.replaceChildren(); const n = document.createElement('p'); n.className = 'n'; n.innerHTML = '<span>Drive pass</span><span></span>'; n.lastChild.textContent = `${no.value}/35`; const dl = document.createElement('dl'); dl.append(row('Driver', f.name.value.trim()), row('Drive', f.run.value), row('Date', new Date(f.date.value + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })), row('Your car', $('#spec').textContent), row('Price as built', $('#price').textContent)); const w = document.createElement('p'); w.className = 'fine'; w.textContent = 'Shahrah is a design concept, so nothing was sent, saved or charged.'; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Change something'; b.onclick = () => { P.hidden = true; form.hidden = false; f.name.focus(); }; P.append(n, dl, w, b); form.hidden = true; P.hidden = false; P.tabIndex = -1; P.focus(); if (car.mode === 'on') { car.held = true; setTimeout(release, 420); } });

// ---------- pictures ----------
const zoom = $('#zoom'); $$('.grid button').forEach(b => b.addEventListener('click', () => { const i = $('img', b), z = $('img', zoom); z.src = i.currentSrc || i.src; z.alt = i.alt; $('p', zoom).textContent = $('span', b).textContent; zoom.showModal(); })); zoom.addEventListener('click', e => { if (e.target === zoom || e.target.closest('button')) zoom.close(); });

// The photos further down are drawn one by one before they come into view: all at once they stop the page for half a second.
{ const bare = p => new Promise(ok => { const f = () => { p.classList.remove('shy'); ok(); }; if (!p.classList.contains('shy')) return ok(); p.loading = 'eager'; p.decode ? p.decode().then(f, f) : f(); }), line = []; let busy = false; const work = async () => { if (busy) return; busy = true; while (line.length) { await Promise.race([bare(line.shift()), new Promise(r => setTimeout(r, 1200))]); await new Promise(r => setTimeout(r, 130)); } busy = false; };
  const seenBy = (m, f) => { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); f(e.target); } }), { rootMargin: m }); return o; }, far = seenBy('2600px 0px', p => { line.push(p); work(); }), close = seenBy('30% 0px', bare); $$('.solid img, #road img').forEach(p => { p.classList.add('shy'); far.observe(p); close.observe(p); }); }

// ---------- one tick ----------
let last = 0, oldY = 0, movedT = 0, drawn = 0, coolT = 0, goodT = 0, top = 1, prevO = {}, booted = false, intro = -1;
const ring = new Float32Array(24); let rn = 0, bad = 0, idleN = 9, beat = 16.7;
const setRes = v => { v = cl(Math.round(v * 50) / 50, .5, 1); if (v !== S.res) { S.res = v; S.gpu.length = 0; rn = 0; } };
function pace(dt) { // draw fewer pixels while things move on slower machines; the still picture is always full size
  idleN = S.drawn === drawn ? idleN + 1 : 0; drawn = S.drawn; const ms = dt * 1000; if (ms > 400) return; if (idleN > 2) { if (ms > 5 && ms < 20) beat += (ms - beat) * .05; return; } ring[rn++ % 24] = Math.min(ms, 110); coolT -= dt;
  const g = S.gpu; if (g.length >= 7) { // the browser can time the graphics chip: aim straight for the right size
    const m = g.slice(-7).map(v => v[0]).sort((x, y) => x - y)[3], base = 2.4, r = S.res, k = Math.max(.5, m - base) / (r * r), goal = (S.half ? 1.15 : .53) * Math.max(12.5, Math.min(beat, 17)), want = Math.sqrt((goal - base) / k), least = base + k * .25; g.length = 0;
    if (want < r - .03) setRes(want); else if (want > r + .07 && coolT <= 0) { setRes(Math.min(want, r + .1)); coolT = .5; }
    if (!S.half && least > 10.8) { if (++bad > 2) { S.half = true; bad = 0; coolT = 6; } } else if (S.half && least < 9 && coolT <= 0) { S.half = false; bad = 0; } else if (!S.half) bad = 0;
  }
  if (rn < 24 || rn % 12) return; let a = 0; for (const v of ring) a += v / 24; if (a < 25) { late = 0; if (!TIMED() && a < 17.6) { goodT += 12 * dt; if (goodT > 1.6 && S.res < top) { setRes(S.res + .04); goodT = 0; } } return; } goodT = 0;
  if (!TIMED() && S.res > .5) { top = S.res - .02; setRes(S.res - (a > 30 ? .14 : .08)); } else if (++late > 2 && !S.half) { S.half = true; late = 0; coolT = 8; } // an even 30 pictures a second beats an uneven 40
}
let late = 0, timed = false; const TIMED = () => timed ||= S.gpu.length > 0;
function tick(t) {
  requestAnimationFrame(tick); if (document.hidden) { last = t; return; } if (flat) { y = scrollY; setGear(); return; } const raw = (t - last) / 1000 || .016, dt = Math.min(.05, raw); last = t; y = scrollY; if (y !== oldY) { oldY = y; movedT = t; } S.scroll = t - movedT < 240; place(); setGear(); const cov = covered(); if (!booted) return; if (k > 7.6 && !X.roadOK()) X.rush(); S.live = !cov; if (!cov) pace(raw);
  const far = Math.abs(kT - k); if (jump || far > 3.2 || cov) { k = kT; jump = false; } else k += (kT - k) * (1 - Math.exp(-dt * (stop.k === 16 ? 3.4 : 7.5))); if (Math.abs(kT - k) < .0004) k = kT; S.k = k;
  const i = Math.floor(k), f = k - i, B = shots[i + 1], set = (f < .5 || !B ? shots[i] : B).set || 'garage', road = set !== 'garage' && !cov, now = X.now() || {};
  let fade = 1, flash = 0; if (B && B.cut && f > 0) { const d = Math.abs(f - .5); if (i === 8) { flash = 1 - ss(.02, f < .5 ? .30 : .22, d); S.flashC = [.93, .96, 1]; } else fade = ss(.03, .20, d); } S.fade = fade; S.flash = flash;
  step(dt, road, k > 13.5 ? 25 : k > 12.5 ? 22 : 29); S.speed = road ? car.v : 0; S.travel = (S.travel + car.v * dt) % 2400; S.spin -= car.v * dt / .3838; const on = car.mode === 'on' || car.mode === 'show' ? 1 : car.mode === 'crank' ? .28 : 0; S.on += (on - S.on) * (1 - Math.exp(-dt * (on ? 9 : 4))); if (S.on < .002) S.on = 0; S.rpm = car.rpm;
  const bg = A.since(); if (bg < lastB && bg < .1) { S.seed = Math.random(); if (car.held && small()) navigator.vibrate?.(16); } lastB = bg; S.flame = bg > .22 ? 0 : (bg < .006 ? bg / .006 : Math.exp(-(bg - .006) / .034)) * (calm ? .5 : 1); if (S.flame < .02) S.flame = 0; S.flameL = .35 + .65 * (1 - Math.exp(-bg / .013));
  const buzz = car.mode === 'off' ? 0 : S.flame * .8 + (car.mode === 'show' ? 1 : car.run) * (car.load < .3 && car.rpm < 1100 ? 0 : .06 + 1.14 * car.load * ss(1500, 8000, car.rpm)) + (car.mode === 'crank' ? .55 : 0); S.shake += ((calm ? 0 : buzz * (road ? .8 : 1)) - S.shake) * (1 - Math.exp(-dt * 11)); if (S.shake < .02) S.shake = 0;
  if (road && !calm) { const v = car.v / 30, q = t / 1000; S.bob = (Math.sin(q * 9.1) * .0035 + Math.sin(q * 5.3 + 1) * .004) * Math.min(1.3, v); S.pitch += (-car.thrS * .012 - S.pitch) * (1 - Math.exp(-dt * 5)); S.roll = Math.sin(q * 3.1) * .0022 * v; } else { S.bob = 0; S.pitch = 0; const r = car.mode === 'on' && !calm ? Math.sin(t / 1000 * 38) * .0009 * car.load : 0; S.roll += (r + car.load * .006 * car.run * ss(1500, 5000, car.rpm) - S.roll) * (1 - Math.exp(-dt * 12)); if (Math.abs(S.roll) < 2e-5) S.roll = 0; }
  const near = calm || small() || k > 8.4 && k < 15.6 ? .3 : 1, ex = (S.tx || 0) * near, ey = -(S.ty || 0) * near; S.px += (ex - S.px) * (1 - Math.exp(-dt * 4)); S.py += (ey - S.py) * (1 - Math.exp(-dt * 4)); if (Math.abs(ex - S.px) < .002) S.px = ex; if (Math.abs(ey - S.py) < .002) S.py = ey;
  if (!drag) { spinT += spinV; spinV *= Math.exp(-dt * 3.5); if (Math.abs(spinV) < 2e-5) spinV = 0; } S.turn = k > 15.4 && k < 19.6 ? spinT : 0; if (stop.k !== 16) { spinT *= Math.exp(-dt * 4); if (Math.abs(spinT) < .001) spinT = 0; }
  if (tween) { tween.t = Math.min(1, tween.t + dt / .5); const e = ss(0, 1, tween.t); S.paint = [0, 1].map(j => hex(tween.a[j].map((v, n) => mix(v, tween.b[j][n], e)))); X.wake(); if (tween.t === 1) tween = null; }
  if (intro >= 0) { intro += dt; const q = intro, L = S.lamp; L[0] = q < .12 ? 0 : q < .2 ? .7 : q < .3 ? .08 : q < .36 ? .8 : q < .5 ? .25 : ss(.5, .75, q); L[1] = q < .95 ? 0 : q < 1.02 ? .8 : q < 1.1 ? .2 : ss(1.05, 1.35, q); L[2] = ss(1.35, 2.2, q); X.wake(); if (q > 2.3) { intro = -1; S.lamp = [1, 1, 1]; } }
  S.pre = now.hood > .02 ? 2 : 0; S.busy = car.mode === 'crank' || car.mode === 'show' || intro >= 0;
  // doors, bonnet and shutter are heard when they move
  if (now.set) { const g = now.set === 'garage'; for (const [n, a, b] of [['door', 'open', 'close'], ['hood', 'lift', 'close'], ['shut', 'shutter', '']]) { const v = g ? now[n] : 0, w = prevO[n] || 0; if (!cov && g) { if (w < .03 && v >= .03) A.hit(a, n === 'shut' ? .5 : .75); if (w > .04 && v <= .04 && b) A.hit(b, .85, n === 'hood' ? .82 : 1); } prevO[n] = v; } }
  const tun = set === 'tunnel' && !cov ? now.exit > 0 ? 1 : cl(1 + (now.exit || 0) / 26) : 0; car.vol += ((cov ? .22 : 1) - car.vol) * (1 - Math.exp(-dt * 2.5)); A.set({ run: car.run, rpm: car.rpm, load: car.load, duck: car.duck = Math.max(0, (car.duck || 0) - dt), speed: road ? car.v : 0, tunnel: tun, out: road ? 1 - tun : 0, boost: car.boost, lim: car.lim, vol: car.vol });
  gauges(dt); dashT -= dt; if (dashT < 0 && (k > 3.2 && k < 4.8 || k > 17.4 && k < 18.7) && !cov) { const r = Math.round(car.rpm / 120); if (screen.r !== r) { screen.r = r; screen(); } dashT = .09; }
}

// ---------- start ----------
async function boot() {
  measure(); addEventListener('resize', () => { measure(); }); if (location.hash.length > 1) { const t = document.getElementById(location.hash.slice(1)); if (t) scrollTo(0, t.getBoundingClientRect().top + scrollY + 2); } tracks.forEach(t => { t.pan.inert = true; }); requestAnimationFrame(tick);
  const bar = $('#waitbar i'), wait = $('#wait'); S.lamp = [0, 0, 0];
  try { await X.start($('#gl'), { progress: v => bar.style.transform = `scaleX(${v.toFixed(2)})` }); } catch (e) { console.warn(e); flat = true; body.classList.add('flat'); $('.hint').textContent = 'Your browser cannot draw the car in 3D, so this is a still picture.'; links.forEach(l => l.dataset.g === 'N' && (l.style.visibility = 'hidden')); $('#gl').style.backgroundImage = 'url(img/share.jpg)'; wait.classList.add('done'); tracks.forEach(t => { t.pan.inert = false; t.el.style.height = ''; }); measure(); return; }
  X.warm(0); screen(); { X.bench(0, 3); const ms = X.bench(0, 6); S.res = ms > 14 ? cl(Math.sqrt(Math.max(.2, (12.5 - 4) / Math.max(1, ms - 4))), .5, 1) : 1; } y = scrollY; place(); k = kT; S.k = k; booted = true; intro = calm ? -1 : 0; if (calm) S.lamp = [1, 1, 1]; S.live = !covered(); wait.classList.add('done'); setTimeout(() => wait.remove(), 700);
  const idle = f => (window.requestIdleCallback || (g => setTimeout(g, 400)))(f, { timeout: 2500 }), rest = ms => new Promise(r => setTimeout(r, ms)), sure = async f => { for (let i = 1; i < 5; i++) try { return await f(); } catch (e) { await rest(1500 * i); } };
  setTimeout(async () => { // the road loads quietly behind the garage; a slow machine gets the smaller landscape
    const L = X.mark().gl, sm = innerWidth <= 800 || S.res < .8 || S.half || L.getParameter(L.MAX_TEXTURE_SIZE) < 8192; await sure(() => X.later('passu')); await sure(() => X.roadLoad(sm)); await sure(() => X.later('snow')); await sure(() => X.later('night')); measure();
    for (const q of [9, 11, 13, 14]) await new Promise(r => idle(() => requestAnimationFrame(() => { X.warm(q); r(); }))); A.fetchSound().catch(() => 0); document.fonts?.ready.then(plate); }, intro < 0 ? 300 : 2500);
}
document.addEventListener('visibilitychange', () => A.sleep(document.hidden)); addEventListener('load', measure); document.fonts?.ready.then(() => { measure(); screen.r = -1; }); if (/[?&]test/.test(location.search)) window.T = { S, X, A, car, tracks, get k() { return k; }, get booted() { return booted; }, to(y) { scrollTo(0, y); jump = true; }, skip() { intro = -1; S.lamp = [1, 1, 1]; }, go, engine, press, release, setTab, marks: () => marks, cover: () => cover };
boot();
