// Engine, turbo, tunnel, wind and door sounds. Nothing loads or plays before the visitor asks for it.
// Every engine note comes from a 4.0-litre flat-plane V8 with two turbos, run in engine-sim and recorded for this site: [rpm, start, length, loudness]
const ON = [[1000, 0.24, 1.44, 0.085], [1500, 1.96, 1.28, 0.0625], [2000, 3.52, 1.26, 0.0764], [3000, 5.06, 1.16, 0.0795], [4000, 6.5, 1.11, 0.103], [5000, 7.89, 1.10399, 0.1163], [6000, 9.274, 1.04, 0.1029], [7000, 10.594, 1.04571, 0.1283], [8000, 11.9197, 1.05, 0.1167]]; // pulling
const OFF = [[950, 13.2497, 2.02104, 0.077], [1500, 15.5507, 1.2, 0.0491], [2000, 17.0307, 1.08, 0.058], [3000, 18.3907, 1.12, 0.0682], [4000, 19.7907, 0.99, 0.0872], [6000, 21.0607, 1.0, 0.096], [8000, 22.3407, 1.00499, 0.1081]]; // foot off
const LIM = { a: 23.6257, d: 1.68635, k: .115 / 0.0564, hits: [0.0045, 0.0922, 0.1736, 0.2417, 0.3188, 0.3947, 0.4752, 0.5527, 0.6299, 0.7148, 0.7977, 0.8808, 0.9645, 1.0497, 1.1398, 1.2263, 1.3017, 1.3785, 1.4529, 1.5364, 1.6203] }; // the rev limiter: spark off, spark on, and each time the fuel left in the pipes goes bang
export const SHOW = { len: 2.89, step: .04, rpm: [320, 320, 300, 350, 480, 630, 790, 920, 1120, 1330, 1600, 1940, 2410, 3140, 4260, 4700, 4470, 4740, 4870, 4650, 4810, 4600, 4770, 4570, 4750, 4940, 4730, 4930, 4710, 4930, 4720, 4720, 4540, 4760, 4680, 4780, 4590, 4800, 4680, 4640, 4520, 4590, 4520, 4410, 4270, 4100, 3930, 3750, 3570, 3390, 3230, 3070, 2910, 2770, 2630, 2500, 2380, 2270, 2170, 2070, 1980, 1890, 1820, 1750, 1690, 1630, 1580, 1540, 1500, 1460, 1430, 1400, 1380], hits: [0.642, 0.713, 0.79, 0.862, 0.929, 0.991, 1.068, 1.148, 1.218, 1.281, 1.36, 1.441, 1.522, 1.59] }; // one start: fires, rattles on the launch limiter, turbos let go, idles
const HIT = { crank: [0.05, 0.6], show: [0.74, 2.89], bang0: [3.72, 0.3], bang1: [4.11, 0.3], bang2: [4.5, 0.3], bang3: [4.89, 0.3], bang4: [5.28, 0.3], fluL: [5.67, 1.15], fluM: [6.91, 0.72], fluS: [7.72, 0.34], open: [8.15, 0.62], close: [8.86, 0.75], lift: [9.7, 1.5], shift: [11.29, 0.24], shutter: [11.62, 2.6], relay: [14.31, 0.5], tick: [14.9, 0.06] };
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let ac, master, dry, room, tun, lp, body, bus, pull, foot, on = [], off = [], wind, windF, tyre, turbo, turboG, eng, hits, getting, tunNow = 0, calmB = 0, turn = false, wasLim = false;
export const snd = { on: false, ready: false, failed: false };
// raw files are fetched early (they are small) and unpacked on the first press
export const fetchSound = () => getting ||= Promise.all(['snd/engine.mp3?v=2', 'snd/hits.mp3?v=2'].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })));
function noise(sec, brown) { const n = Math.round(ac.sampleRate * sec), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } const x = Math.round(ac.sampleRate * .05); for (let i = 0; i < x; i++) { const k = i / x; d[i] = d[i] * k + d[n - x + i] * (1 - k); } return b; }
function space(sec, dull, first) { // hard walls close to the car, then a tail that loses its treble first
  const r = ac.sampleRate, n = Math.round(r * sec), b = ac.createBuffer(2, n, r); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / r, k = cl(dull * Math.exp(-t * 2.2 / sec) + .02); l += (Math.random() * 2 - 1 - l) * k; d[i] = l * Math.exp(-t * 6.2 / sec) * .5; } for (const [t, g] of first) { const i = Math.round((t + c * .0016) * r); if (i < n) d[i] += g; } } return b;
}
function loop(buf, a, b, rate = 1) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = a; s.loopEnd = b; s.playbackRate.value = rate; return s; }
const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; to && g.connect(to); return g; };
export async function unlock() {
  if (ac) { if (ac.state !== 'running') await ac.resume().catch(() => 0); return snd.ready; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { snd.failed = true; return false; }
  ac = new AC({ latencyHint: 'interactive' }); const wake = ac.resume().catch(() => 0);
  try {
    const raw = await fetchSound(), [a, b] = await Promise.all(raw.map(b => ac.decodeAudioData(b))); await wake; eng = a; hits = b;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -11; comp.knee.value = 9; comp.ratio.value = 7; comp.attack.value = .003; comp.release.value = .11; master = gain(0, comp); comp.connect(ac.destination); snd.ac = ac; snd.out = comp; dry = gain(1, master);
    const conv = (b, g) => { const c = ac.createConvolver(); c.normalize = true; c.buffer = b; c.connect(gain(g, master)); return gain(0, c); }; room = conv(space(1.1, .5, [[.011, .8], [.019, .6], [.027, .45]]), .9); tun = conv(space(3.4, .42, [[.0145, .9], [.026, .7], [.0405, .55], [.052, .4], [.078, .3]]), 1.25);
    bus = gain(1, dry); bus.connect(room); bus.connect(tun); lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = .4; body = gain(0, bus); lp.connect(body); pull = gain(0, lp); foot = gain(1, lp);
    for (const [list, to, set] of [[ON, pull, on], [OFF, foot, off]]) for (const [r, a, d, l] of list) { const g = gain(0, to), s = loop(eng, a, a + d); s.connect(g); s.start(0, a + Math.random() * d * .5); set.push({ r, s, g, k: .105 / l }); }
    const wn = noise(3.1), bn = noise(4.3, true); { const s = loop(wn, 0, 3.05); windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 500; windF.Q.value = .55; wind = gain(0, dry); s.connect(windF); windF.connect(wind); s.start(); }
    { const s = loop(bn, 0, 4.2); tyre = gain(0, dry); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340; s.connect(f); f.connect(tyre); s.start(); }
    { const s = loop(wn, 0, 3.05, 1.13), f = ac.createBiquadFilter(), w = ac.createBiquadFilter(), o = ac.createOscillator(); f.type = w.type = 'bandpass'; f.Q.value = 24; w.Q.value = .9; o.type = 'sine'; turboG = gain(0, dry); turboG.connect(room); turboG.connect(tun); s.connect(f); f.connect(turboG); s.connect(w); w.connect(gain(.20, turboG)); o.connect(gain(.17, turboG)); s.start(); o.start(); turbo = { f, w, o }; } // two turbos: a whistle and a rush of air that climb with the boost
    snd.ready = true; return true;
  } catch (e) { snd.failed = true; console.warn('sound', e); return false; }
}
export function level(v) { snd.on = v > 0; if (ac && master) master.gain.setTargetAtTime(v, ac.currentTime, .06); }
export function sleep(s) { if (ac) s ? ac.suspend() : ac.resume(); }
export function hit(name, vol = 1, rate = 1, wait = 0, wet = .12) { if (!snd.ready || !snd.on) return null; const [a, d] = HIT[name], s = ac.createBufferSource(), g = gain(vol); s.buffer = hits; s.playbackRate.value = rate; s.connect(g); g.connect(dry); if (wet) { const w = gain(wet, room); g.connect(w); } if (tunNow > .05) { const w = gain(tunNow * .7, tun); g.connect(w); } s.start(ac.currentTime + wait, Math.max(0, a - .004), d + .03); return { s, g }; }

// ---------- bangs: the flames at the exhaust follow the same clock as the sound ----------
const clock = () => performance.now() / 1000, late = () => ac ? Math.min(.25, ac.outputLatency || ac.baseLatency || .01) : 0; let bangs = [], race = null, first = null;
export function bang(vol = .6, rate = 1, wait = 0) { hit('bang' + (Math.random() * 5 | 0), vol, rate, wait, .3); bangs.push(clock() + wait + late()); }
export function since() { // seconds since the last bang left the pipes
  const t = clock(); let b = 9; bangs = bangs.filter(x => t - x < .4); for (const x of bangs) if (t >= x) b = Math.min(b, t - x); if (race && t > race.t) { const q = t - race.t, m = q % LIM.d; for (const h of LIM.hits) if (m >= h) b = Math.min(b, m - h); if (q > LIM.d) b = Math.min(b, m + LIM.d - LIM.hits.at(-1)); } return b;
}
export function limiter(v) {
  if (!!race === !!v) return; if (!v) { if (race.s) { race.g.gain.setTargetAtTime(0, ac.currentTime, .018); race.s.stop(ac.currentTime + .15); } race = null; return; }
  race = { t: clock() + late() }; if (snd.ready && snd.on) { const g = gain(0, bus), s = loop(eng, LIM.a, LIM.a + LIM.d); s.connect(g); s.start(ac.currentTime, LIM.a); g.gain.setTargetAtTime(LIM.k * .5, ac.currentTime, .003); race.s = s; race.g = g; }
}
export function show(v) {
  if (!v) { if (first) { const t = clock(); bangs = bangs.filter(x => x < t); if (first.g) { first.g.gain.setTargetAtTime(0, ac.currentTime, .03); first.s.stop(ac.currentTime + .25); } } first = null; return; }
  const t = clock() + late(); first = hit('show', .92, 1, 0, .3) || {}; for (const h of SHOW.hits) bangs.push(t + h);
}

// c: { run 0..1, rpm, load 0..1, speed m/s, tunnel 0..1, out 0..1 open air, boost 0..1, lim, vol }
export function set(c) {
  if (!snd.ready || !snd.on || ((turn = !turn) && c.lim === wasLim)) return; wasLim = c.lim; const t = ac.currentTime, T = .022, r = Math.max(420, c.rpm); tunNow = c.tunnel; // every second picture is often enough
  for (const set of [on, off]) { let i = 0; while (i < set.length - 2 && r > set[i + 1].r) i++; const x = cl((r - set[i].r) / (set[i + 1].r - set[i].r)); set.forEach((l, j) => { const g = j === i ? Math.cos(x * Math.PI / 2) : j === i + 1 ? Math.sin(x * Math.PI / 2) : 0; l.g.gain.setTargetAtTime(g * l.k, t, T); if (g > 0) l.s.playbackRate.setTargetAtTime(cl(r / l.r, .35, 2), t, T); }); }
  const ld = cl(c.load), hi = ss(900, 8200, r); pull.gain.setTargetAtTime(Math.sqrt(ld), t, .025); foot.gain.setTargetAtTime(Math.sqrt(1 - ld) * (.80 - .22 * hi), t, .03); body.gain.setTargetAtTime(c.lim ? 0 : c.run * (.23 + .55 * hi) * (.46 + .54 * ld) * (1 - .5 * cl((c.duck || 0) * 4)) * (c.vol ?? 1), t, c.lim ? .008 : .03); lp.frequency.setTargetAtTime(2600 + 3400 * hi + 11000 * ld, t, .035); if (race?.g) race.g.gain.setTargetAtTime(LIM.k * .5 * (c.vol ?? 1), t, .02);
  room.gain.setTargetAtTime((1 - c.out) * (1 - c.tunnel) * .34, t, .1); tun.gain.setTargetAtTime(c.tunnel * .95, t, .12);
  const v = c.speed, a = cl(v / 80); wind.gain.setTargetAtTime(a * a * .22 + a * .03, t, .1); windF.frequency.setTargetAtTime(260 + 1500 * a, t, .1); tyre.gain.setTargetAtTime(Math.min(1, v / 30) * .16, t, .1);
  const b = c.boost; calmB += (b - calmB) * .028; turboG.gain.setTargetAtTime(b ** 1.6 * (.15 + .48 * Math.max(0, b - calmB)) * (c.vol ?? 1), t, b > .3 ? .05 : .025); const f = 1700 + 4700 * b * (.4 + .6 * hi); turbo.f.frequency.setTargetAtTime(f, t, .07); turbo.w.frequency.setTargetAtTime(f * .42, t, .07); turbo.o.frequency.setTargetAtTime(f, t, .07); // loudest while it spools up
}
