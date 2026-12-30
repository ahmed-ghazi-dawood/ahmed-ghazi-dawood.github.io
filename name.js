// The name is the menu: every letter is a project, and each can melt into a screen that plays its film.
//   On a phone (n.drop) the letter leaves the name and becomes the screen under it; its outline stays behind.
//   const n = name(canvas, ["AHMED", "GHAZI"], films, { ink, line });   n.apart = 1..0 (1: the rows stand as on the cover)   n.at = the open letter or -1   n.big = the one over the whole window or -1
import { CAP, block, row } from "./type.js";

const VS = `#version 300 es
in vec2 p; uniform vec4 box; uniform vec2 win; out vec2 q; void main() { q = box.xy + (p * .5 + .5) * box.zw; vec2 n = q / win * 2. - 1.; gl_Position = vec4(n.x, -n.y, 0., 1.); }`;

// a letter is kept as "how far is the next edge"; between that and the same thing for a round-cornered screen lies every step of the melting
const FS = `#version 300 es
precision highp float;
in vec2 q; out vec4 o;
uniform sampler2D letters, film; uniform vec4 cell, slot; uniform vec3 ink, line; uniform float k, round, t, on, fill, thin; uniform vec2 fit;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 m = cell.xy + cell.zw * .5, c = (q - cell.xy) / cell.zw, inside = clamp(c, 0., 1.);
  float L = texture(letters, slot.xy + inside * slot.zw).r * cell.w + length((c - inside) * cell.zw);
  vec2 h = cell.zw * .5 - round, d = abs(q - m) - h;
  float B = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - round;
  float e = mix(L, B, smoothstep(0., 1., k)) + k * (1. - k) * 4. * (noise(q * .016 + t * .7) - .5) * cell.w * .085;
  float w = max(fwidth(e), .4), a = clamp(.5 - e / w, 0., 1.), s = smoothstep(.02, .42, k) * on;
  float full = max(fill, s);
  float body = a * full, edge = (1. - smoothstep(thin * .5, thin * .5 + 1., abs(e) / w)) * (1. - full);
  float all = body + edge * (1. - body);
  if (all < .004) discard;
  o = vec4(mix(line, mix(ink, texture(film, (c - .5) * fit + .5, -.7).rgb, s), body / all) * all, all);
}`;

// how far every pixel is from the next edge (Felzenszwalb and Huttenlocher), inside minus, outside plus
function edge(alpha, W, H) {
  const INF = 1e12, run = (f, n, off, step, d, v, z) => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[off + q * step] - f[off + r * step] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); v[++k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = f[off + r * step] + (q - r) * (q - r); }
    for (let q = 0; q < n; q++) f[off + q * step] = d[q];
  };
  const N = Math.max(W, H), d = new Float64Array(N), v = new Int32Array(N + 1), z = new Float64Array(N + 2), out = new Float64Array(W * H), inn = new Float64Array(W * H), r = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const a = alpha[i * 4 + 3] / 255; out[i] = a >= 1 ? 0 : a <= 0 ? INF : Math.max(0, 0.5 - a) ** 2; inn[i] = a <= 0 ? 0 : a >= 1 ? INF : Math.max(0, a - 0.5) ** 2; }
  for (const g of [out, inn]) { for (let x = 0; x < W; x++) run(g, H, x, W, d, v, z); for (let y = 0; y < H; y++) run(g, W, y * W, 1, d, v, z); }
  for (let i = 0; i < W * H; i++) r[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i]);
  return r;
}

export function name(canvas, rows, films, set = {}) {
  const S = { ink: [0.984, 0.98, 0.969], line: [0.984, 0.98, 0.969], wide: 16 / 9, thin: 1.1, ...set };
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  gl.getExtension("OES_texture_float_linear");
  const P = gl.createProgram(), U = {};
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(P, x); }
  gl.bindAttribLocation(P, 0, "p"); gl.linkProgram(P); gl.useProgram(P);
  for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; U[n] = gl.getUniformLocation(P, n); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const T = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };

  const L = rows.flatMap((r, j) => [...r].map((c, i) => ({ c, i, row: j, k: 0, full: 0, on: 0, vw: 16, vh: 9, tex: null }))); L.forEach((l, i) => { l.n = i; l.film = films[i]; });
  const CW = 352, CH = 440, M = 30, N = L.length, atlas = T(), empty = T();
  gl.bindTexture(gl.TEXTURE_2D, empty); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20]));
  let W = 0, H = 0, D = 1, A = null, last = 0;

  const me = { at: -1, big: -1, apart: 0, on: true, warm: false, calm: false, drop: false, screen: null, L, set: S };
  // the shapes of the letters for this window; "most" letters at a time, so that nothing ever stops for it
  let cw = 0, ch = 0, sharp = 1, todo = [], pen = null;
  me.sharp = (k) => { sharp = k; };
  me.size = (most = 99) => {
    const r = canvas.getBoundingClientRect(); D = Math.min(devicePixelRatio || 1, 2) * sharp; const w = Math.round(r.width * D), h = Math.round(r.height * D);
    if (!w) return;
    if (w !== W || h !== H) { canvas.width = W = w; canvas.height = H = h; }
    if (r.width !== cw || r.height !== ch) {
      cw = r.width; ch = r.height; A = block(cw, ch); todo = rows.map((t, j) => row(t, A, j)).flat().map((s, i) => (Object.assign(L[i], { w: s.w, x: s.x }), [s, i]));
      gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, CW * N, CH, 0, gl.RED, gl.FLOAT, null);
    }
    for (; todo.length && most > 0; most--) {
      const [s, i] = todo.shift(), ih = CH - 2 * M, iw = CW - 2 * M;
      if (!pen) { const c = document.createElement("canvas"); c.width = CW; c.height = CH; pen = c.getContext("2d", { willReadFrequently: true }); }
      pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, CW, CH); pen.setTransform(iw / s.raw, 0, 0, -ih / CAP, M - (s.x0 * iw) / s.raw, CH - M); pen.fill(s.p);
      const d = edge(pen.getImageData(0, 0, CW, CH).data, CW, CH); for (let q = 0; q < d.length; q++) d[q] /= ih;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, i * CW, 0, CW, CH, gl.RED, gl.FLOAT, d);
    }
  };
  const spring = (l, key, to, dt, hard) => { const v = key + "v"; l[v] = (l[v] || 0) + ((to - l[key]) * hard * hard - 1.72 * hard * (l[v] || 0)) * dt; l[key] += l[v] * dt; };
  function where() {
    const Y = (r) => A.y + r * (A.h + A.gap) + (A.far[r] - A.y - r * (A.h + A.gap)) * me.apart, T = A.h + (A.low - A.h) * me.apart;
    if (me.drop) { for (const l of L) l.box = [l.x, Y(l.row), l.w, T]; return; }
    const top = me.screen || [0, 0, W / D, H / D];
    rows.forEach((_, r) => {
      const all = L.filter((l) => l.row === r), room = A.w - A.k * (all.length - 1);
      // the open one takes what a screen needs, the others share the rest
      const open = Math.min(room * 0.62, A.h * S.wide), extra = all.reduce((s, l) => s + Math.max(0, l.k) * (open - l.w), 0), rest = all.reduce((s, l) => s + (1 - Math.max(0, Math.min(1, l.k))) * l.w, 0);
      let x = A.x;
      for (const l of all) { const k = Math.max(0, l.k), w = l.w + k * (open - l.w) - (rest > 0 ? (extra * (1 - Math.min(1, k)) * l.w) / rest : 0); l.box = [x, Y(r), w, T]; x += w + A.k; }
    });
    // the one that opens over the whole window pushes every other letter out of the page
    const b = L.reduce((p, l) => (l.full > (p?.full || 0.001) ? l : p), null);
    if (!b) return;
    const f = b.full, [x, , w] = b.box;
    for (const l of L) {
      if (l === b) continue;
      const q = l.box;
      if (l.row === b.row) q[0] += l.i < b.i ? (top[0] - x - A.x - A.k - 40) * f : (top[0] + top[2] - x - w + A.x + A.k + 40) * f;
      else q[1] += l.row > b.row ? (H / D + 20 - q[1]) * f : -(q[1] + q[3] + 20) * f;
    }
  }
  me.step = (ms) => {
    const dt = Math.min(0.033, (ms - last) / 1000 || 0.016); last = ms;
    if (!me.on) { for (const l of L) if (l.film && !l.film.paused) l.film.pause(); if (me.warm) me.size(1); return; }
    me.size(); if (!A) return;
    for (const l of L) for (let i = 0; i < 2; i++) { spring(l, "k", me.at === l.n || me.big === l.n ? 1 : 0, dt / 2, me.calm ? 60 : 13); spring(l, "full", me.big === l.n || (me.drop && me.at === l.n) ? 1 : 0, dt / 2, me.calm ? 60 : 9); }
    where();
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.win, W / D, H / D); gl.uniform1f(U.t, ms / 1000); gl.uniform3fv(U.ink, S.ink); gl.uniform3fv(U.line, S.line); gl.uniform1f(U.thin, S.thin * D); gl.uniform1i(U.letters, 0); gl.uniform1i(U.film, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const draw = (l, x, y, w, h, k, f, fill) => {
      const m = k > 0.01 ? h * 0.05 + 4 : 3, a = w / h, b = l.vw / l.vh;
      gl.bindTexture(gl.TEXTURE_2D, l.tex || empty);
      gl.uniform4f(U.box, x - m, y - m, w + 2 * m, h + 2 * m); gl.uniform4f(U.cell, x, y, w, h); gl.uniform4f(U.slot, (l.n * CW + M) / (CW * N), M / CH, (CW - 2 * M) / (CW * N), (CH - 2 * M) / CH);
      gl.uniform1f(U.k, Math.max(0, Math.min(1, k))); gl.uniform1f(U.round, Math.min(18 + 6 * f, h * 0.09 + 6)); gl.uniform1f(U.on, l.on); gl.uniform1f(U.fill, fill); gl.uniform2f(U.fit, a > b ? 1 : a / b, a > b ? b / a : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    for (const l of [...L].sort((a, b) => a.full + a.k * 0.1 - b.full - b.k * 0.1)) {
      const v = l.film, busy = l.k > 0.01;
      if (v) {
        if (busy && v.preload === "none") v.preload = "auto";
        if (busy && v.paused) v.play().catch(() => {});
        if (!busy && !v.paused) v.pause();
        if (busy && v.readyState >= 2) {
          if (!l.tex) { l.tex = T(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
          // on every step: a film outside the page only moves on when somebody asks for its picture
          gl.bindTexture(gl.TEXTURE_2D, l.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); gl.generateMipmap(gl.TEXTURE_2D); l.vw = v.videoWidth; l.vh = v.videoHeight;
          l.on = Math.min(1, l.on + dt * 6);
        }
      }
      let [x, y, w, h] = l.box; const f = Math.max(0, l.full), g = me.screen || [0, 0, W / D, H / D];
      if (me.drop && f > 0.01) draw(l, x, y, w, h, 0, 0, 0);
      if (f > 0.001) { x += (g[0] - x) * f; y += (g[1] - y) * f; w += (g[2] - w) * f; h += (g[3] - h) * f; }
      draw(l, x, y, w, h, l.k, f, 1);
    }
  };
  me.hit = (x, y) => {
    if (me.drop && me.at >= 0 && x >= me.screen[0] && x <= me.screen[0] + me.screen[2] && y >= me.screen[1] && y <= me.screen[1] + me.screen[3]) return me.at;
    for (const l of L) if (l.box && x >= l.box[0] - 6 && x <= l.box[0] + l.box[2] + 6 && y >= l.box[1] && y <= l.box[1] + l.box[3]) return l.n;
    return -1;
  };
  return me;
}
