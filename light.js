// the phone page. Nothing in here runs all the time: the graphics chip moves the liquid, one film runs at a time, and the two numbers move once
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, saving = !!navigator.connection?.saveData;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (v, a, b) => clamp((v - a) / (b - a)), soft = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// ---- the liquid. It is a window in the shape of a drop, and behind it stands the other side of the page: night instead of paper, the drawing instead of the photo.
// The window wanders, and the page behind it moves back by exactly the same amount, so it stands still. Both ways are worked out once; then the graphics chip plays them, also while the page scrolls.
// Its outline is drawn once too: to be born and to turn the page, the window is only enlarged, and the page behind it made smaller by as much
const ROUND = 24000, STEPS = 144, EDGE = 84;
function liquid(box, picture) {
  const world = $(".world", box), other = world.cloneNode(true), back = el("div", {}, other), pane = el("div", {}, back), drop = el("div", { className: "drop", inert: true, hidden: true }, pane); drop.setAttribute("aria-hidden", "true"); other.classList.add("other"); $("img", other).removeAttribute("src"); there.then(() => { $("img", other).src = picture; }); box.append(drop);
  let W = 0, H = 0, moves = [], born = 0, wide = 0, full = 1, size = 0, runs = false;
  const lay = () => {
    const w = world.offsetWidth, h = world.offsetHeight; if (!w || (w === W && h === H)) return; W = w; H = h; const R = Math.min(w * 0.275, h * 0.3); Object.assign(other.style, { width: w + "px", height: h + "px" });
    const [one, two] = $$(".row", world), top = one.offsetTop, tall = two.offsetTop - top + two.offsetHeight * (W > H ? 1 : box === talk ? 1.24 : 1.9), mid = top + tall / 2, X = W * 0.6, Y = Math.max(tall * 0.42, R * 0.5), now = moves[0]?.currentTime || 0, a = [], b = [], p = []; let was = null;
    for (let i = 0; i <= STEPS; i++) {
      const t = (i / STEPS) * Math.PI * 2, x = W / 2 - X * Math.cos(2 * t), y = mid - Y * Math.sin(3 * t + 0.6), vx = 2 * X * Math.sin(2 * t), vy = -3 * Y * Math.cos(3 * t + 0.6), v = Math.hypot(vx, vy) / Math.hypot(2 * X, 3 * Y); let q = Math.atan2(vy, vx);
      if (was !== null) { while (q - was > Math.PI) q -= 2 * Math.PI; while (was - q > Math.PI) q += 2 * Math.PI; } was = q;
      const long = 0.84 + 0.34 * v, slim = 1.06 - 0.2 * v; // the faster, the longer
      a.push({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${q.toFixed(4)}rad) scale(${long.toFixed(4)}, ${slim.toFixed(4)})` });
      b.push({ transform: `scale(${(1 / long).toFixed(5)}, ${(1 / slim).toFixed(5)}) rotate(${(-q).toFixed(4)}rad) translate(${(-x).toFixed(2)}px, ${(-y).toFixed(2)}px)` });
    }
    // the outline: round in front, its tail runs out behind
    for (let i = 0; i < EDGE; i++) { const t = (i / EDGE) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), tail = Math.max(0, -c), r = R * (1 + 0.05 * Math.sin(3 * t + 1) + 0.035 * Math.sin(5 * t + 2.2)); p.push(`${(r * c * (1 + 0.78 * tail)).toFixed(1)}px ${(r * (s * (1 - 0.42 * tail ** 1.4) + 0.2 * tail * tail)).toFixed(1)}px`); }
    pane.style.clipPath = `polygon(${p.join()})`; full = (Math.hypot(W * 1.1, H) / (R * 0.5)); size = 0; // so large it has to be to cover the whole page from anywhere
    moves.forEach((m) => m.cancel()); moves = [[drop, a], [other, b]].map(([e, k]) => { const m = e.animate(k, { duration: ROUND, iterations: Infinity }); m.pause(); m.currentTime = now; return m; }); if (runs) moves.forEach((m) => m.play()); grow();
  };
  const grow = () => { const k = Math.max(0.001, born * (1 + (full - 1) * wide * wide)); if (k === size) return; size = k; pane.style.transform = `scale(${k.toFixed(4)})`; back.style.transform = `scale(${(1 / k).toFixed(6)})`; };
  // the film on the first screen: fog, veil and camera, the same on both sides of the liquid. They run and rest together with the drop; made anew each time the drop appears, because Chrome forgets them on what was hidden
  let film = []; const roll = () => { if (box !== cover || calm) return; const at = film.map((m) => m.currentTime); film.forEach((m) => m.cancel()); const drift = { transform: ["translateX(0)", "translateX(-50%)"] };
    film = [world, other].flatMap((w) => [[$(".who", w), "::before", drift, { duration: 46000 }], [$(".lock", w), "::after", drift, { duration: 30000 }], [$(".who img", w), null, { scale: ["1", "1.05"] }, { duration: 14000, direction: "alternate", easing: "ease-in-out" }]]).map(([e, pseudoElement, k, o], i) => { const m = e.animate(k, { iterations: Infinity, pseudoElement, ...o }); m.currentTime = at[i % 3] ?? 0; return m; }); };
  const run = (on) => { if (!on) film.forEach((m) => m.pause()); if (on === runs || calm) return; runs = on; drop.hidden = !on; if (on) lay(), roll(); for (const m of [...moves, ...film]) on ? m.play() : m.pause(); if (on && !born) { const t0 = performance.now(), up = (t) => { const k = part(t, t0, t0 + 1100); born = Math.max(0.001, out(k)); grow(); if (k < 1) requestAnimationFrame(up); }; requestAnimationFrame(up); } };
  return { run, lay, roll, open: (v) => { if (v !== wide) { wide = v; grow(); } } };
}
// the photo comes first, the drawing after it. Both are written as lazy in the page, so that computers don't fetch the phone's pictures
const cover = $(".cover"), talk = $(".talk"), photo = $(".who img", cover), ink = $(".who img", talk);
const shown = (i) => { const over = i.complete; i.loading = "eager"; return over ? Promise.resolve() : new Promise((done) => { for (const e of ["load", "error"]) i.addEventListener(e, done, { once: true }); }); };
const there = shown(photo), drawn = there.then(() => shown(ink)); there.then(() => cover.classList.remove("wait"));
const first = liquid(cover, "me-ink.webp"), last = liquid(talk, "me-film.webp"); let awake = false;

// how fast somebody scrolls, in points per millisecond
let speed = 0, at = scrollY, when = 0, pausing = 0;
const settled = () => { speed = 0; if (now?.paused && !calm && !document.hidden) run(now); ahead(); };
const pace = () => { const t = performance.now(), ms = Math.max(8, t - when); speed += (Math.abs(scrollY - at) / ms - speed) * Math.min(1, ms / 180); at = scrollY; when = t; clearTimeout(pausing); pausing = setTimeout(settled, 160); if (speed < 0.25 && now?.paused) settled(); };

// ---- films: one loads when its project comes near, runs while it's on the screen, one at a time, and stops when it has gone
// At the short address they come from GitHub: Cloudflare can't send a film in pieces, and iPhones need that
const all = $$(".phone video"), store = /\.(web\.app|firebaseapp\.com|pages\.dev)$/.test(location.hostname) ? "https://ahmed-ghazi-dawood.github.io/" : ""; let now = null;
const load = (v) => { if (v && !v.src) { v.preload = "auto"; v.src = store + v.dataset.film; } }, run = (v) => { load(v); v.play().catch(() => {}); };
// always two films ahead of the place somebody is at, one after the other: what nobody gets to isn't loaded
const ahead = () => { if (saving || speed > 0.25) return; const at = Math.max(0, all.indexOf(now)), next = all.slice(at, at + 3).find((v) => !v.src); if (next && !all.some((v) => v.src && v.readyState < 4 && !v.error)) load(next); };
for (const v of all) { v.addEventListener("playing", () => v.classList.add("on")); v.addEventListener("canplaythrough", ahead); }
// how much of a film can be seen: the next sheet may already lie over it
const seen = (v) => { const r = v.getBoundingClientRect(), next = v.closest("article")?.nextElementSibling; return (Math.min(r.bottom, innerHeight, next ? next.getBoundingClientRect().top : 1e9) - Math.max(r.top, 0)) / r.height; };
const watch = new IntersectionObserver(() => {
  let top = null, most = 0.4; for (const v of all) { const k = seen(v); if (k > most + 0.02) { most = k; top = v; } } if (top === now) return;
  now?.pause(); now = top; if (speed < 0.25) settled(); // who hurries past sees the still picture; the film starts as soon as the scrolling slows down
}, { threshold: [0, 0.25, 0.5, 0.75, 1] });
for (const v of all) watch.observe(v);
document.addEventListener("visibilitychange", () => { if (now && !calm) document.hidden ? now.pause() : run(now); });

// ---- two numbers that change as soon as they are well in view, once and never half-way (light.css moves the letters). The empty edge of the first character is taken off, so that a number begins exactly at the margin
const LEFT_GAP = { 1: 0.0705, 2: 0.0495, 3: 0.0424, 4: 0.0231, 5: 0.0399, 6: 0.0421, 7: 0.02, 8: 0.0391, 9: 0.0371 }, RIGHT_GAP = { s: 0.0351, K: 0.0213 };
const rows = $$(".number").map((s) => {
  const box = $("div", s), { old, next } = s.dataset, count = /^\d+K$/.test(old), word = (t, name) => { const w = el("span", { className: name }, ...[...t].map((c) => el("i", { textContent: c }))); w.style.left = -LEFT_GAP[t[0]] + "em"; box.append(w); return w; };
  if (!count) { word(old, "old"); return { s, box, word: word(next, "new") }; }
  const from = parseInt(old), to = parseInt(next), wheel = el("i", { className: "wheel" }, ...Array.from({ length: to - from + 1 }, (_, n) => { const e = el("b", { textContent: from + n }); e.style.setProperty("--n", n); e.style.left = LEFT_GAP[next[0]] - LEFT_GAP[(from + n + "")[0]] + "em"; return e; })), w = el("span", { className: "count" }, wheel, el("i", { className: "k", textContent: "K" }));
  w.style.left = -LEFT_GAP[next[0]] + "em"; box.append(w); return { s, box, word: w, wheel };
});
function sizes() { // as large as the row allows
  for (const { box, word, wheel } of rows) {
    const room = box.parentNode.clientWidth; if (!room) continue; box.style.fontSize = "100px"; if (wheel) { const w = (b) => b.getBoundingClientRect().width / 100, f = w(wheel.firstChild), l = w(wheel.lastChild); wheel.style.width = l + "em"; word.style.setProperty("--from", f - l + "em"); }
    else for (const e of box.querySelectorAll("i")) e.style.setProperty("--x", (e.offsetLeft + e.offsetWidth / 2) / 100); // the wave runs from left to right
    const t = word.textContent, wide = word.offsetWidth / 100 - LEFT_GAP[wheel ? 1 : t[0]] - RIGHT_GAP[t.at(-1)]; box.style.fontSize = Math.min(room / wide, (innerHeight * 0.4) / 0.686) + "px";
  }
}
const turn = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) e.target.parentNode.classList.add("on"); }, { rootMargin: "0px 0px -36% 0px", threshold: 1 }), away = new IntersectionObserver((es) => { for (const e of es) if (!e.isIntersecting && e.boundingClientRect.top > 0) e.target.parentNode.classList.remove("on"); });
for (const { s, box } of rows) if (calm) s.classList.add("on"); else { turn.observe(box); away.observe(box); }

// words that rise when they come into view
for (const p of $$(".phone .rise")) { p.replaceChildren(...p.textContent.split(" ").flatMap((w, i) => { const q = el("span", { textContent: w }); q.style.setProperty("--i", i); return [i ? " " : "", el("span", { className: "w" }, q)]; })); p.classList.add("in"); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { p.classList.remove("in"); o.disconnect(); } }, { threshold: 0.25 }).observe(p); }

// ---- the header comes back when somebody scrolls up, in the colours of the sheet below it
const again = $(".again"), zones = $$(".phone article, .small, .paper"); let mark = scrollY, quiet = 0, under = null;
function bar() {
  const d = scrollY - mark; if (Math.abs(d) < 10) return; mark = scrollY;
  const z = d < 0 && performance.now() > quiet && talk.getBoundingClientRect().top > 70 ? zones.filter((z) => z.getBoundingClientRect().top < 20).at(-1) : null;
  if (z && z !== under) { const night = "var(--night)", paper = "var(--paper)", dark = z.matches(".small"); again.style.setProperty("--page", z.style.getPropertyValue("--a") || (dark ? night : paper)); again.style.setProperty("--ink", z.style.getPropertyValue("--b") || (dark ? paper : night)); }
  under = z; root.classList.toggle("up", !!z);
}
for (const a of $$('.phone a[href^="#"]')) a.addEventListener("click", () => { quiet = performance.now() + 1600; root.classList.remove("up"); });

// ---- scrolling: the liquid grows over the whole first screen, and everything rests that can't be seen
let due = false;
function scrolled() {
  due = false; pace(); const H = cover.offsetHeight, p = scrollY / H; if (awake) { first.run(p < 1); if (p < 1) first.open(part(p, 0.02, 0.62)); }
  bar();
}
addEventListener("scroll", () => { if (!due) { due = true; requestAnimationFrame(scrolled); } }, { passive: true });
new IntersectionObserver(([e]) => last.run(e.isIntersecting), { threshold: 0.12 }).observe(talk);
new IntersectionObserver(([e]) => { root.classList.toggle("down", !e.isIntersecting); }).observe(cover); // the colour behind the page, seen when it bounces at its two ends
let was = 0; const fit = () => { first.lay(); last.lay(); if (was !== root.clientWidth) { was = root.clientWidth; sizes(); } }; addEventListener("resize", fit);
// the letters are measured when their font is there. Over a slow line Safari starts this file before the style sheet that names the font
const css = $('link[href="light.css"]'), styled = css.sheet ? Promise.resolve() : new Promise((done) => css.addEventListener("load", done, { once: true })); styled.then(() => document.fonts.load("880 40px Archivo")).then(() => { was = 0; fit(); });

// fog and camera start with the photo (its entrance does too, see the line of script behind it in the page), the liquid wakes up when its drawing is there, the first film loads when everything is
Promise.all([there, styled]).then(() => first.roll()); Promise.all([drawn, styled]).then(() => setTimeout(() => { awake = true; scrolled(); }, 1200));
const start = () => { if (!saving) setTimeout(() => load(all[0]), 400); }; document.readyState === "complete" ? start() : addEventListener("load", start);
