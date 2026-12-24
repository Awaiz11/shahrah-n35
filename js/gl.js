// small WebGL2 helpers
export const M = {
  id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; },
  move: (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
  scale: (x, y, z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1],
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; },
  axis(k, a) { const [x, y, z] = k, c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t*x*x+c, t*x*y+s*z, t*x*z-s*y, 0, t*x*y-s*z, t*y*y+c, t*y*z+s*x, 0, t*x*z+s*y, t*y*z-s*x, t*z*z+c, 0, 0,0,0,1]; },
  persp(fy, asp, n, f, jx = 0, jy = 0) { const t = 1 / Math.tan(fy / 2); return [t/asp,0,0,0, 0,t,0,0, jx,jy,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]; },
  ortho: (w, h, n, f) => [1/w,0,0,0, 0,1/h,0,0, 0,0,-2/(f-n),0, 0,0,-(f+n)/(f-n),1],
  look(e, t, roll = 0) { const f = V.nrm(V.sub(t, e)); let r = V.nrm(V.crs(f, [Math.sin(roll), Math.cos(roll), 0])), u = V.crs(r, f); return [r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -V.dot(r,e),-V.dot(u,e),V.dot(f,e),1]; }
};
export const V = {
  sub: (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], add: (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]], mul: (a, k) => [a[0]*k, a[1]*k, a[2]*k],
  dot: (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], crs: (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), nrm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }, mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
};
export function program(gl, vs, fs, name) {
  const p = gl.createProgram(), add = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n' + s); gl.compileShader(o); gl.attachShader(p, o); return o; };
  const a = add(gl.VERTEX_SHADER, vs), b = add(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p);
  const u = {}; let done = false;
  return { p, u, use() { if (!done) { done = true; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(name, gl.getShaderInfoLog(a), gl.getShaderInfoLog(b), gl.getProgramInfoLog(p)); const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } } gl.useProgram(p); return u; } };
}
export const picture = async (src, opt = {}) => { const r = await fetch(src); if (!r.ok) throw new Error(src); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...opt }); };
export function tex2D(gl, im, o = {}) {
  const t = gl.createTexture(), T = gl.TEXTURE_2D; gl.bindTexture(T, t); gl.texImage2D(T, 0, o.fmt || gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
  if (o.mip !== false) gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, o.mip !== false ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const w = o.wrap || gl.CLAMP_TO_EDGE; gl.texParameteri(T, gl.TEXTURE_WRAP_S, o.wrapS || w); gl.texParameteri(T, gl.TEXTURE_WRAP_T, w);
  if (o.aniso) { const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(T, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); }
  return t;
}
// big pictures go to the graphics chip in strips, one per frame, so the page never stops for them
export const haste = { on: false }; export const nap = () => haste.on || document.hidden ? Promise.resolve() : new Promise(r => requestAnimationFrame(() => r()));
export async function texSlow(gl, blob, o = {}) {
  const im = await createImageBitmap(await blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = im.width, h = im.height, T = gl.TEXTURE_2D, t = gl.createTexture(), n = Math.max(8, Math.ceil((o.step || 196608) / w)); gl.bindTexture(T, t); gl.texStorage2D(T, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const m = o.wrap || gl.CLAMP_TO_EDGE; gl.texParameteri(T, gl.TEXTURE_WRAP_S, o.wrapS || m); gl.texParameteri(T, gl.TEXTURE_WRAP_T, m); const e = o.aniso && gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(T, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  for (let y = 0; y < h; y += n) { await nap(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(T, 0, 0, y, w, Math.min(n, h - y), gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }
  im.close(); await nap(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); gl.generateMipmap(T); return t;
}
export async function texArray(gl, src, n, s) {
  const im = await picture(src), T = gl.TEXTURE_2D_ARRAY, t = gl.createTexture(); gl.bindTexture(T, t); gl.texStorage3D(T, Math.log2(s) + 1, gl.RGBA8, s, s, n);
  for (let i = 0; i < n; i++) { const b = await createImageBitmap(im, 0, i * s, s, s, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); gl.bindTexture(T, t); gl.texSubImage3D(T, 0, 0, 0, i, s, s, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); }
  gl.bindTexture(T, t); gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(T, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); im.close(); return t;
}
export async function cube(gl, src, slow) {
  const im = await picture(src), T = gl.TEXTURE_CUBE_MAP, t = gl.createTexture(), Z = [256,128,64,32,16,8]; gl.bindTexture(T, t); gl.texStorage2D(T, 6, gl.RGBA8, 256, 256); let y = 0;
  for (let m = 0; m < 6; m++) { const n = Z[m]; for (let f = 0; f < 6; f++) { if (slow && (m < 1 || m < 3 && !f)) await nap(); const b = await createImageBitmap(im, f * n, y, n, n, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); gl.bindTexture(T, t); gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, m, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); } y += n; }
  gl.bindTexture(T, t); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); im.close(); return t;
}
export function target(gl, w, h, o = {}) {
  const T = gl.TEXTURE_2D, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(T, t); const lv = o.mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.texStorage2D(T, lv, o.fmt || gl.RGBA8, w, h);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, t, 0); let d = null;
  if (o.depth !== false) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
  return { t, f, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); if (d) gl.deleteRenderbuffer(d); } };
}
