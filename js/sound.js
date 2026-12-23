// Engine, tunnel, wind and door sounds. Nothing loads or plays before the visitor asks for it.
const E = [[1000, .24, 3.48007, .0831], [2000, 4.0201, 3.48002, .0893], [3000, 7.8001, 3.19975, .0993], [4000, 11.2998, 2.97002, .0905], [5000, 14.5699, 3.45601, .1157], [6000, 18.3259, 3.41494, .116], [7000, 22.0408, 3.46288, .1279], [8000, 25.8037, 2.28392, .139], [9000, 28.3876, 3.19993, .1189]], REAL = [790, 31.8876, 4.23927];
const HIT = { crank: [.05, 1.02], open: [1.16, .62], close: [1.87, .75], lift: [2.71, 1.5], shift: [4.3, .24], blow: [4.63, .62], pop0: [5.34, .22], pop1: [5.65, .22], pop2: [5.96, .22], shutter: [6.27, 2.6], relay: [8.96, .5], tick: [9.55, .06] };
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let ac, master, dry, room, tun, lp, body, loops = [], real, wind, windF, tyre, turbo, turboG, hits, getting, delay = .012;
export const snd = { on: false, ready: false, failed: false };
// raw files are fetched early (they are small) and unpacked on the first press
export const fetchSound = () => getting ||= Promise.all(['snd/engine.mp3', 'snd/hits.mp3'].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })));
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
    const raw = await fetchSound(), [eng, hit] = await Promise.all(raw.map(b => ac.decodeAudioData(b))); await wake;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; master = gain(0, comp); comp.connect(ac.destination); snd.ac = ac; snd.out = comp; dry = gain(1, master);
    const conv = (b, g) => { const c = ac.createConvolver(); c.normalize = true; c.buffer = b; c.connect(gain(g, master)); return gain(0, c); }; room = conv(space(1.1, .5, [[.011, .8], [.019, .6], [.027, .45]]), .9); tun = conv(space(3.4, .42, [[.0145, .9], [.026, .7], [.0405, .55], [.052, .4], [.078, .3]]), 1.25);
    lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .5; const sat = ac.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 1.9) / Math.tanh(1.9); } sat.curve = cv; body = gain(0); sat.connect(lp); lp.connect(body); body.connect(dry); body.connect(room); body.connect(tun);
    for (const [r, a, d, l] of E) { const g = gain(0, sat), s = loop(eng, a + delay, a + d + delay); s.connect(g); s.start(0, a + delay + Math.random() * d * .5); loops.push({ r, s, g, k: .105 / l }); }
    { const g = gain(0), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5200; const s = loop(eng, REAL[1] + delay, REAL[1] + REAL[2] + delay); s.connect(f); f.connect(g); g.connect(body); s.start(0, REAL[1] + delay); real = { s, g }; }
    const wn = noise(3.1), bn = noise(4.3, true); { const s = loop(wn, 0, 3.05); windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 500; windF.Q.value = .55; wind = gain(0, dry); s.connect(windF); windF.connect(wind); s.start(); }
    { const s = loop(bn, 0, 4.2); tyre = gain(0, dry); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340; s.connect(f); f.connect(tyre); s.start(); }
    { const s = loop(wn, 0, 3.05, 1.13), f = ac.createBiquadFilter(), o = ac.createOscillator(), og = gain(.10); f.type = 'bandpass'; f.Q.value = 26; o.type = 'sine'; turboG = gain(0, dry); s.connect(f); f.connect(turboG); o.connect(og); og.connect(turboG); s.start(); o.start(); turbo = { f, o }; }
    hits = hit; snd.ready = true; return true;
  } catch (e) { snd.failed = true; console.warn('sound', e); return false; }
}
export function level(v) { snd.on = v > 0; if (ac && master) master.gain.setTargetAtTime(v, ac.currentTime, .06); }
export function sleep(s) { if (ac) s ? ac.suspend() : ac.resume(); }
export function hit(name, vol = 1, rate = 1, wait = 0, wet = .12) { if (!snd.ready || !snd.on) return; const [a, d] = HIT[name], s = ac.createBufferSource(), g = gain(vol); s.buffer = hits; s.playbackRate.value = rate; s.connect(g); g.connect(dry); if (wet) { const w = gain(wet, room); g.connect(w); } if (tunNow > .05) { const w = gain(tunNow * .7, tun); g.connect(w); } s.start(ac.currentTime + wait, Math.max(0, a - .004), d + .03); }
let tunNow = 0;
// c: { run 0..1, rpm, load 0..1, speed m/s, tunnel 0..1, out 0..1 open air, boost 0..1, vol }
export function set(c) {
  if (!snd.ready || !snd.on) return; const t = ac.currentTime, T = .022, r = Math.max(420, c.rpm); let i = 0; while (i < E.length - 2 && r > E[i + 1][0]) i++; const x = cl((r - E[i][0]) / (E[i + 1][0] - E[i][0])); tunNow = c.tunnel;
  loops.forEach((l, j) => { const g = j === i ? Math.cos(x * Math.PI / 2) : j === i + 1 ? Math.sin(x * Math.PI / 2) : 0; l.g.gain.setTargetAtTime(g * l.k, t, T); if (g > 0) l.s.playbackRate.setTargetAtTime(cl(r / l.r, .35, 2), t, T); });
  real.s.playbackRate.setTargetAtTime(cl(r / REAL[0], .6, 2.6), t, T); real.g.gain.setTargetAtTime(.9 * (1 - ss(1400, 3200, r)), t, .05);
  const ld = c.load, hi = ss(900, 8200, r); body.gain.setTargetAtTime(c.run * (.20 + .28 * hi) * (.42 + .58 * ld) * (c.vol ?? 1), t, .03); lp.frequency.setTargetAtTime(420 + 900 * hi + (2600 + 12500 * hi) * (.06 + .94 * ld * ld), t, .035);
  room.gain.setTargetAtTime((1 - c.out) * (1 - c.tunnel) * .34, t, .1); tun.gain.setTargetAtTime(c.tunnel * .95, t, .12);
  const v = c.speed, a = cl(v / 80); wind.gain.setTargetAtTime(a * a * .40 + a * .03, t, .1); windF.frequency.setTargetAtTime(260 + 1500 * a, t, .1); tyre.gain.setTargetAtTime(Math.min(1, v / 30) * .16, t, .1);
  const b = c.boost; turboG.gain.setTargetAtTime(b * b * .055, t, .06); const f = 2100 + 6200 * b * (.35 + .65 * hi); turbo.f.frequency.setTargetAtTime(f, t, .08); turbo.o.frequency.setTargetAtTime(f, t, .08);
}
