// The cover: a name behind the person, the person, a name in front. And a liquid that turns the page: under the white one lies a black one, there the portrait is drawn with lines.
//   the map's blue = a sentence in front of the shirt (l.say = 0..1)
//   const l = liquid(canvas, { flip, stands });   stands: 1 = the whole person is there and comes up from below the window, 0 = the line the letters stand on is the end   l.show(letters, person, box, cut, soft, base, W, H);     letters: red = the row behind, green = the row in front   box: where the person stands (x, y, w, h)
//   l.open = 0..1 (1: the whole page is turned)   l.up = 0..1 (0: the person is still down behind the line the name stands on)   l.words = 0: without the letters   l.on = false: it rests   l.wake = from this moment on it also moves by itself   l.hold = before this moment nothing flows
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const NOISE = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

// the field: it drifts, flows apart, slowly dries, and the pointer pours new liquid into it
const FIELD = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o; uniform sampler2D was; uniform vec2 px, a, b; uniform float ratio, size, pour, dry, t;
${NOISE}
void main() {
  vec2 q = uv * vec2(ratio, 1.) * 3.2, c = uv + vec2(noise(q + t * .13) - .5, noise(q + 9.7 - t * .11) - .5) * px * 2.2;
  float h = texture(was, c).r * .36 + (texture(was, c + vec2(px.x, 0)).r + texture(was, c - vec2(px.x, 0)).r + texture(was, c + vec2(0, px.y)).r + texture(was, c - vec2(0, px.y)).r) * .16;
  h = max(0., h * dry - .0011);
  vec2 s = vec2(ratio, 1.), pa = (uv - a) * s, ba = (b - a) * s;
  float k = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.), w = size * (.86 + .28 * noise(uv * s * 5. + t * .4));
  o = vec4(min(1.25, h + pour * smoothstep(w, 0., length(pa - ba * k)) * .30), 0, 0, 1);
}`;
const SHOW = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D field, letters, person; uniform float ratio, open, t, flip, words, cut, soft, base, ground, gap, melt, say, mild; uniform vec2 at, win, lean; uniform vec4 box; uniform vec3 night, paper;
${NOISE}
void main() {
  float h = texture(field, uv).r;
  if (open > 0.) { vec2 s = vec2(ratio, 1.), q = (uv - at) * s; float far = length((abs(at - .5) + .5) * s), R = open * open * (far + .45), n = noise(q * 2.4 + t * .15) * .22 + noise(q * 6. - t * .1) * .06; h = max(h, smoothstep(R, R - .34, length(q) + n) * 1.2); }
  float w = max(fwidth(h), .004), m = open >= 1. ? 1. : smoothstep(.30 - w, .30 + w, h); m = mix(m, 1. - m, flip);
  // three layers, each leans a little differently with the pointer: that is the depth
  vec2 q = vec2(uv.x, 1. - uv.y) * win, tilt = vec2(lean.x, -lean.y) / win;
  float back = texture(letters, uv + tilt * .55).r * words, front = texture(letters, uv - tilt * .9).g * words; if (say > 0.) front = max(front, texture(letters, uv - tilt * .9 - vec2(0., (say - 1.) * 22. / win.y)).b * say);
  vec2 k = (q - box.xy - lean * .25) / box.zw; vec4 p = texture(person, clamp(k, 0., 1.), -.8), blur = texture(person, clamp(k, 0., 1.), 1.3); p.rgb = clamp(p.rgb + (p.rgb - blur.rgb) * .30 * p.a * blur.a, 0., p.a);   // small as it may be shown, it stays sharp
  p *= step(0., k.x) * step(k.x, 1.) * step(0., k.y) * step(k.y, 1.) * clamp((q.x - cut) / soft, 0., 1.) * clamp(ground + lean.y * .9 - q.y + .5, 0., 1.);
  // like an old portrait: the person ends round, softer and softer, and is gone before the feet of the letters (melt: how much of the height from the chin to there; 0 = the line cuts)
  float stay = 1.; if (melt > 0.) { float chin = box.y + box.w * .4667; vec2 r = vec2((q.x - box.x - box.z * .63) / box.w * 1.45, max(0., q.y - chin + box.w * .02) / (base - chin)); float s = clamp((length(r) - 1. + melt) / melt, 0., 1.); stay = mix(1., 1. - s * s * s * (s * (s * 6. - 15.) + 10.), smoothstep(-.10 * box.w, 0., q.y - chin)); p *= stay; }
  // mild: from the neck down the person blends softly into the page, but never leaves it (.5 = half of it is left at the lower edge)
  if (mild > 0.) { float d = clamp((q.y - box.y - box.w * .4667) / (ground - box.y - box.w * .4667), 0., 1.); p *= 1. - mild * .5 * (d + d * d * (3. - 2. * d)); }
  vec3 one = mix(paper, night, back); one = mix(one * (1. - p.a) + p.rgb, night, front);
  // the drawing: lines that grow thick where there is light and bend around the face; what is small and dark (eyes, brows, beard, the shade between the curls) stays black in full sharpness, small lights stay white
  // it sees like old film: red is dark, so that the lips stand out from the skin
  vec3 g = vec3(0., .76, .24); vec2 c = clamp(k, 0., 1.), d = .5 / vec2(textureSize(person, 6)); vec4 near = textureLod(person, c, 4.);
  float round = dot(textureLod(person, c + d, 6.).rgb + textureLod(person, c - d, 6.).rgb + textureLod(person, c + vec2(d.x, -d.y), 6.).rgb + textureLod(person, c + vec2(-d.x, d.y), 6.).rgb, g) * .25;
  float L = dot(p.rgb, g) / max(p.a, .01), mean = dot(near.rgb, g) / max(near.a, .05), ratio2 = (L + .02) / (mean + .02);
  float y = (q.y + round * gap * 6. + sin(q.x * .006 + t * .6) * gap * .3) / gap, f = abs(fract(y) - .5) * 2., e = fwidth(y) * 1.1;
  float thick = (.05 + .80 * smoothstep(.13, .72, L)) * mix(1., .30, smoothstep(base - box.w * .30, base - box.w * .13, q.y)); thick = mix(-.12, thick, stay);   // the lines grow thin until there are none
  float ink = max(smoothstep(-e, e, thick - f) * smoothstep(.44, .84, ratio2), smoothstep(1.28, 1.75, ratio2) * .9 * step(q.y, base - box.w * .30));
  ink *= mix(1., .6, say * smoothstep(base - box.w * .06, base + 6., q.y));   // quieter behind the sentence
  vec3 two = mix(night, paper, back); two = mix(two, mix(night, paper, ink), p.a); two = mix(two, paper, front);
  o = vec4(mix(one, two, m), 1.);
}`;

export function liquid(canvas, set = {}) {
  const S = { melt: 0, stands: 0, mild: 0, night: [0.051, 0.043, 0.039], paper: [0.984, 0.98, 0.969], flip: 0, size: 0.19, dry: 0.982, alone: true, path: (t) => [0.5 - 0.42 * Math.cos(t * 0.6), 0.5 + 0.22 * Math.sin(t * 0.93 + 0.6)], ...set };
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;
  const make = (fs) => {
    const p = gl.createProgram(), u = {};
    for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const F = make(FIELD), D = make(SHOW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const T = (small = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const letters = T(), who = T(gl.LINEAR_MIPMAP_LINEAR);
  let W = 0, H = 0, page = [1, 1], full = [0, 0], place = [0, 0, 1, 1], cut = 0, soft = 1, base = 0, had = null, sharp = 1, fw = 0, fh = 220, tex = [], fb = [], now = 0, ready = false, last = 0;

  const at = { x: 0.5, y: 0.5, seen: -1e9 }, pen = { x: 0.5, y: 0.5, ox: 0.5, oy: 0.5 }, lean = [0, 0];
  const move = (e) => { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; at.x = (e.clientX - r.left) / r.width; at.y = 1 - (e.clientY - r.top) / r.height; if (at.seen < 0) { pen.x = pen.ox = at.x; pen.y = pen.oy = at.y; } at.seen = performance.now(); }; // the first drop falls where the pointer is
  addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", move, { passive: true });

  const me = {
    open: 0, on: true, from: [0.5, 0.5], pour: 1, up: 1, words: 1, say: 0, still: 0, wake: 0, hold: 0,
    sharp(k) { sharp = k; W = canvas.width = Math.round(full[0] * k); H = canvas.height = Math.round(full[1] * k); },
    show(map, person, box, left, fade, line, w, h) {
      page = [w, h]; place = box; cut = left; soft = fade; base = line; full = [map.width, map.height]; me.sharp(sharp); fw = Math.max(2, Math.round((fh * W) / H));
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, letters); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, map); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (had !== person) { had = person; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, who); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, person); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
      tex.forEach((t) => gl.deleteTexture(t)); fb.forEach((f) => gl.deleteFramebuffer(f)); tex = [T(), T()];
      fb = tex.map((t) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, fw, fh, 0, gl.RED, gl.HALF_FLOAT, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return f; });
      ready = true;
    },
    step(ms) {
      const dt = Math.min(0.05, (ms - last) / 1000 || 0.016), t = ms / 1000, ground = S.stands ? page[1] + 12 : base; last = ms;
      if (!me.on || !ready) return;
      // nobody moves: the liquid goes for a walk by itself, so that everyone sees what it does
      const idle = ms - at.seen > 1600, w = S.path(Math.max(0, ms - me.wake) / 1000), gx = idle ? w[0] : at.x, gy = idle ? w[1] : at.y, k = 1 - Math.exp(-dt * (idle ? 2.2 : 9));
      pen.ox = pen.x; pen.oy = pen.y; pen.x += (gx - pen.x) * k; pen.y += (gy - pen.y) * k;
      const far = idle ? 0 : page[0] * 0.008 * (1 - me.still), slow = 1 - Math.exp(-dt * 3.2); lean[0] += ((pen.x - 0.5) * 2 * far - lean[0]) * slow; lean[1] += ((0.5 - pen.y) * 2 * far * 0.55 - lean[1]) * slow; const l = me.still >= 1 ? [0, 0] : lean;
      const n = Math.max(1, Math.min(6, Math.round(dt * 120))), mix = (a, b, q) => a + (b - a) * q;
      gl.useProgram(F.p); gl.viewport(0, 0, fw, fh); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(F.u.was, 0); gl.uniform2f(F.u.px, 1 / fw, 1 / fh); gl.uniform1f(F.u.ratio, W / H); gl.uniform1f(F.u.size, S.size * (W < H ? 0.62 : 1)); gl.uniform1f(F.u.pour, ms < me.hold || (idle && (!S.alone || ms < me.wake)) ? 0 : me.pour); gl.uniform1f(F.u.dry, S.dry); gl.uniform1f(F.u.t, t);
      for (let i = 0; i < n; i++) {
        gl.uniform2f(F.u.a, mix(pen.ox, pen.x, i / n), mix(pen.oy, pen.y, i / n)); gl.uniform2f(F.u.b, mix(pen.ox, pen.x, (i + 1) / n), mix(pen.oy, pen.y, (i + 1) / n));
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1 - now]); gl.bindTexture(gl.TEXTURE_2D, tex[now]); gl.drawArrays(gl.TRIANGLES, 0, 3); now = 1 - now;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(D.p); const u = D.u;
      [tex[now], letters, who].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); gl.uniform1i(u.field, 0); gl.uniform1i(u.letters, 1); gl.uniform1i(u.person, 2);
      gl.uniform1f(u.ratio, W / H); gl.uniform1f(u.open, me.open); gl.uniform1f(u.t, t); gl.uniform1f(u.flip, S.flip); gl.uniform1f(u.words, me.words); gl.uniform1f(u.say, me.say); gl.uniform1f(u.cut, cut); gl.uniform1f(u.soft, soft); gl.uniform1f(u.base, base); gl.uniform1f(u.ground, ground); gl.uniform1f(u.melt, S.melt); gl.uniform1f(u.mild, S.mild); gl.uniform1f(u.gap, Math.max(3.6, place[3] / 205)); gl.uniform2fv(u.at, me.from); gl.uniform2fv(u.win, page); gl.uniform2fv(u.lean, l);
      gl.uniform4f(u.box, place[0], place[1] + (ground - place[1]) * 1.02 * (1 - me.up), place[2], place[3]); gl.uniform3fv(u.night, S.night); gl.uniform3fv(u.paper, S.paper);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
    },
  };
  return me;
}
