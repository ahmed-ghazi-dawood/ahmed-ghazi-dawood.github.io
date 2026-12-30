import { liquid } from "./liquid.js";
import { name } from "./name.js";
import { CAP, block, put, row, stand } from "./type.js";

const $ = (s, p = document) => p.querySelector(s), root = document.documentElement, body = document.body, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (v, a, b) => clamp((v - a) / (b - a)), soft = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const ME = "https://ahmed-ghazi-dawood.github.io/", HUB = "https://github.com/ahmed-ghazi-dawood/", HINT = "Every letter is a project.";

// one project for each letter: film, name, sentence, link, words on the button
const WORK = [
  ["sitefilm", "Sitefilm", "Paste a website, get its launch film.", ME + "sitefilm/", "Try it"],
  ["oranges", "Seven Oranges", "A juice brand I invented, and the film that opens it.", ME + "seven-oranges/", "Open it"],
  ["ratingy", "Ratingy", "A movie app for two. You both rate, it tells you how alike you are.", ME + "ratingy/", "Try it"],
  ["arabicsync", "ArabicSync", "Subtitles that fit the exact file you’re playing.", HUB + "arabicsync", "Look at it"],
  ["social", "Social Poster", "Write once, post everywhere.", HUB + "social-poster", "Look at it"],
  ["late", "Late", "A lamp shop that doesn’t exist. Its website does.", ME + "sitefilm/example/", "Visit it"],
  ["subtitle-sync", "Subtitle Sync", "Fixes a subtitle that’s out of sync, in any language.", ME + "subtitle-sync/", "Try it"],
  ["film-kit", "Blender Film Kit", "Makes launch films in Blender, from Python.", HUB + "blender-film-kit", "Look at it"],
  ["loop-gif", "Loop GIF", "Turns a video into a GIF that never jumps.", HUB + "loop-gif", "Look at it"],
  ["this-site", "This website", "You’re looking at it. I made it for my own name.", "#top", "Back to the start"],
];
// the large ones, each with its own two colours
const LARGE = [["sitefilm", "#1c5cf5", "#ffffff"], ["arabicsync", "#04140d", "#55e6a0"], ["social", "#c2f44f", "#151f08"], ["ratingy", "#17100a", "#f4ab3c"], ["oranges", "#2494cf", "#fff7e8"]];
const TEXT = { ratingy: "A movie app for two. You both rate every film, and it tells you how alike your taste is.", sitefilm: "Paste a website, get its launch film. Free, on your own computer.", oranges: "A juice brand I invented: the bottle, the website and the film.", social: "Write once, post everywhere. It edits, captions and posts to five platforms." };

// every film has 60 pictures a second. Computers and tablets get the sharp ones (1080p), as AV1 where the graphics card plays it (a third of the data), else as H.264; phones get the light ones (720p)
const touch = matchMedia("(pointer: coarse)").matches, saving = !!navigator.connection?.saveData, light = saving || (touch && Math.min(screen.width, screen.height) < 700), file = (f) => `films/${light ? "" : "large/"}${f}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), AV1 = { type: "file", video: { contentType: 'video/mp4; codecs="av01.0.09M.10"', width: 1920, height: 1080, bitrate: 3e6, framerate: 60 } };
const modern = light ? null : Promise.race([(async () => (await navigator.mediaCapabilities.decodingInfo(AV1)).powerEfficient)().catch(() => false), wait(900)]);
const films = []; let kind = ".mp4";
const film = (f, more = {}) => { const v = el("video", { muted: true, loop: true, playsInline: true, preload: "none", ...more }); v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); films.push([f, v]); return v; };
const picture = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
const words = (t) => t.split(" ").flatMap((w, i) => { const q = el("span", { textContent: w }); q.style.setProperty("--i", i); return i ? [" ", el("span", { className: "w" }, q)] : [el("span", { className: "w" }, q)]; });

// the sentence at the bottom: the old words leave upwards, the new ones follow from below
let said = "";
function say(t) {
  if (t === said) return; said = t; const box = $("#line");
  for (const p of box.children) { p.className = "out"; setTimeout(() => p.remove(), 420); }
  if (!t) return; const p = el("p", { className: "in" }, ...words(t)); box.append(p); p.getBoundingClientRect(); setTimeout(() => (p.className = ""), 90);
}

// ---- the cover: where its letters and the person are
function cover(text, mid) {
  const W = root.clientWidth, H = $(".pin").clientHeight, d = Math.min(devicePixelRatio || 1, 2), A = block(W, H), rows = text.map((t, r) => row(t, { ...A, h: A.low }, 0).map((l) => ({ ...l, y: A.far[r] }))), c = el("canvas", { width: Math.round(W * d), height: Math.round(H * d) }), g = c.getContext("2d", { alpha: false });
  g.scale(d, d); g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighter"; rows.forEach((r, i) => r.forEach((l) => put(g, l, (g, p) => { g.fillStyle = i ? "#0f0" : "#f00"; g.fill(p); })));
  return { map: c, A, rows, W, H, d, ...stand(W, H, A, rows[1], mid) };
}
const NIGHT = "#0d0b0a", PAPER = "#fbfaf7";
// without WebGL: the same cover as a picture that stands still
const flat = (c, page = PAPER, ink = NIGHT) => ({
  still: 0, step() {}, draw(k, who) {
    c.width = k.W * k.d; c.height = k.H * k.d; const g = c.getContext("2d"), write = (r) => { g.fillStyle = ink; for (const l of r) put(g, l, (g, p) => g.fill(p)); }; g.scale(k.d, k.d); g.fillStyle = page; g.fillRect(0, 0, k.W, k.H);
    write(k.rows[0]); g.save(); g.beginPath(); g.rect(k.cut, 0, k.W, k.base); g.clip(); g.drawImage(who, ...k.box); g.restore(); write(k.rows[1]);
  },
});
const paint = (l, k) => (l.show ? l.show(k.map, face, k.box, k.cut, k.soft, k.base, k.W, k.H) : l.draw(k, face));
const first = liquid($("#first")) || flat($("#first")), last = liquid($("#last"), { flip: 1 }) || flat($("#last"), NIGHT, PAPER);
const n = first.show ? name($("#name"), ["AHMED", "GHAZI"], WORK.map((w) => film(w[0]))) : null; if (n) n.calm = calm; else body.classList.add("plain");

let W = 0, H = 0, face = null;
let size = "", since = 0;
function lay(ms) {
  const w = root.clientWidth, h = $(".pin").clientHeight; if (W === w && H === h) return;
  if (size !== w + "x" + h) { size = w + "x" + h; since = ms; } if (W && ms - since < 140) return;
  W = w; H = h;
  const k = cover(["AHMED", "GHAZI"]), A = k.A, z = cover(["LET’S", "TALK"], A.tall ? 0.5 : 0.44); paint(first, k); paint(last, z); first.from = last.from = [0.5, 1 - (k.box[1] + k.box[3] * 0.3) / H];
  for (const [p, v] of [["--mid", (A.far[0] + A.low + A.far[1]) / 2], ["--left", k.left - A.x - 34], ["--right", W - k.right - A.x - 34], ["--foot", H - k.base]]) root.style.setProperty(p, Math.round(v) + "px");
  const edge = A.x, band = A.tall ? 230 : Math.max(120, H * 0.185); root.style.setProperty("--band", band + "px"); if (n) {
    n.drop = A.tall; n.screen = [edge, edge, W - 2 * edge, H - edge - band];
    if (A.tall) { const top = A.y + 2 * A.h + A.gap + 18; n.screen = [edge, top, W - 2 * edge, Math.min(H - top - 86, (W - 2 * edge) * 0.7)]; $("#go").style.top = n.screen[1] + n.screen[3] + 16 + "px"; }
  }
  root.style.setProperty("--card", Math.round(A.tall ? W - 2 * edge : Math.min(W * 0.8, (H - 98 - Math.max(96, H * 0.15)) * (16 / 9))) + "px");
  squeeze();
}

// ---- the letters as a menu
const ORDER = [3, 0, 2, 4, 6, 1, 8, 5, 7, 9]; let menu = false, from = 0, moved = -1e9, next = 0, walk = -1, busy = false;
// the films load one after the other. What is on the screen has the line for itself; meanwhile nothing else loads. Then comes what is needed next, so that it opens at once and never stops in the middle
const got = new Set(), far = (v) => (v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0), whole = (v) => !!v.error || v.networkState === 3 || (v.readyState > 1 && v.networkState === 1) || (v.readyState === 4 && !v.buffered.length) || (v.duration > 0 && far(v) > v.duration - 0.2); // some browsers never say how much is there
const loading = () => films.some(([, v]) => v.preload === "auto" && !whole(v));
const nearest = () => { const w = $("#work"), u = clamp((y - w.offsetTop) / (w.offsetHeight - H)) * (LARGE.length - 1); return y < w.offsetTop - H * 1.4 ? [] : LARGE.map((l, j) => [l[0], Math.abs(j - u - 0.1)]).sort((a, b) => a[1] - b[1]).map((l) => l[0]); };
let stop = null;
const urgent = (f) => { if (got.has(f)) return; got.add(f); stop?.abort(); };
async function fetchFilms() {
  if (busy || saving) return; busy = true; let missed = 0;
  for (;;) {
    for (let i = 0; i < 60 && loading(); i++) await wait(200);
    const f = [...nearest(), ...ORDER.map((i) => WORK[i][0])].find((f) => !got.has(f)); if (!f) break;
    stop = new AbortController();
    try { await (await fetch(file(f) + kind, { priority: "low", signal: stop.signal })).blob(); got.add(f); }
    catch { if (stop.signal.aborted) continue; if (++missed > 9) break; await wait(3000); } // the line was gone for a moment
  }
  busy = false;
}
const open = (i) => { if (!n) return; if (i >= 0) urgent(WORK[i][0]); n.at = i; body.classList.toggle("dropped", n.drop && i >= 0); if (i >= 0) Object.assign($("#go"), { href: WORK[i][3], textContent: WORK[i][4] }); body.classList.toggle("point", i >= 0); if (menu) say(i < 0 ? HINT : `${WORK[i][1]}. ${WORK[i][2]}`); };
const big = (i) => {
  if (!n) return; n.big = i; body.classList.toggle("big-open", i >= 0); from = scrollY; $("#one").inert = i < 0; if (i < 0) return;
  const [, title, text, link, go] = WORK[i]; $("#one h2").textContent = title; $("#one p").textContent = text; Object.assign($("#one .pill"), { href: link, textContent: go });
};
let mx = -1, my = -1; // some browsers report a move although the mouse stands still
addEventListener("pointermove", (e) => { if (e.clientX === mx && e.clientY === my) return; mx = e.clientX; my = e.clientY; if (!menu || e.pointerType === "touch" || n.big >= 0) return; moved = performance.now(); const i = e.target.id === "name" ? n.hit(e.clientX, e.clientY - $("#top .pin").getBoundingClientRect().top) : -1; if (i !== n.at) open(i); }, { passive: true });
document.addEventListener("pointerleave", () => { if (menu && n.big < 0) open(-1); });
$("#name").addEventListener("click", (e) => { if (!menu) return; const i = n.hit(e.clientX, e.clientY - $("#top .pin").getBoundingClientRect().top); moved = performance.now(); if (i < 0) return; if (n.at !== i) return open(i); n.drop ? window.open(WORK[i][3], "_blank", "noopener") : big(i); });
$("#back").addEventListener("click", () => { big(-1); moved = performance.now(); }); addEventListener("keydown", (e) => e.key === "Escape" && big(-1)); addEventListener("scroll", () => { if (n?.big >= 0 && Math.abs(scrollY - from) > 40) big(-1); }, { passive: true });
// the same ten projects as links, for the keyboard and for screen readers
$("#all").append(...WORK.map((w, i) => { const a = el("a", { href: w[3], target: "_blank", rel: "noopener", textContent: `${w[1]}. ${w[2]}` }); a.addEventListener("focus", () => { scrollTo({ top: H * 2.2, behavior: "instant" }); moved = performance.now() + 6000; setTimeout(() => open(i), 60); }); return el("li", {}, a); }));

// ---- the large works
const cards = LARGE.map(([f, back, front]) => {
  const w = WORK.find((x) => x[0] === f), v = film(f, { poster: `${file(f)}.jpg` }), a = el("a", { className: "film", href: w[3], target: "_blank", rel: "noopener", ariaLabel: w[1] }, v), h = el("h2", { textContent: w[1] }), go = el("a", { className: "pill", href: w[3], target: "_blank", rel: "noopener", textContent: w[4] });
  const words = el("div", { className: "words" }, h, el("p", { textContent: TEXT[f] || w[2] }), go), card = el("article", {}, a, words); card.style.setProperty("--head", front); card.style.setProperty("--behind", back); card.style.color = front; $("#track").append(card);
  return { f, card, v, words, back, front };
});
// a large film waits on its first picture until it can run through (at most six seconds). Phones only load a film when it plays
const ready = (c, ms) => (c.go ||= touch || (c.v.readyState === 4 && (whole(c.v) || far(c.v) > 1.5)) || (c.v.readyState > 2 && ms - (c.asked ??= ms) > 6000));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => `rgb(${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t))})`;

// ---- two numbers that change places: the new one squeezes the old one together
const SIDE = { 3: [0.0181, 0.0242, 0.0422, 0.0428, 0.0424, 0.0428], 5: [0.0218, 0.0227, 0.0396, 0.043, 0.0399, 0.0427], 1: [0.0216, 0.0055, 0.1043, 0.0429, 0.0705, 0.02], 2: [0.0255, 0.0226, 0.0492, 0.0482, 0.0495, 0.0489], s: [0.0208, 0.0199, 0.0345, 0.0348, 0.0345, 0.0351], K: [0.0411, -0.0042, 0.0742, 0.0142, 0.0761, 0.0213] }; // the empty edges of these characters, so that a number begins exactly at the margin
const NATURAL = [62, 100, 125], rows = [...document.querySelectorAll(".squeeze")].map((s) => { const box = $("div", s), [a, b] = ["old", "new"].map((k) => { const e = el("b", { textContent: s.dataset[k] }); box.append(e); return e; }); return { s, box, a, b, u: 0 }; });
const wide = (e, w, x) => { const m = e.m, k = w <= m[1] ? (w - m[0]) / (m[1] - m[0]) : 1 + (w - m[1]) / (m[2] - m[1]), i = clamp(k, 0, 2), at = (q) => q[0] + (q[1] - q[0]) * Math.min(1, i) + (q[2] - q[1]) * Math.max(0, i - 1), z = w / at(m); e.style.fontStretch = (i <= 1 ? 62 + 38 * i : 100 + 25 * (i - 1)) + "%"; return `translate(${x - at(e.l) * z}px, ${e.lift}px) scaleX(${z})`; };
function squeeze() {
  for (const r of rows) {
    const room = r.box.clientWidth; for (const e of [r.a, r.b]) { e.style.transform = "none"; e.style.fontSize = "100px"; const t = e.textContent, a = SIDE[t[0]], b = SIDE[t.at(-1)]; e.l = [0, 1, 2].map((i) => a[i * 2] * 100); e.m = NATURAL.map((w, i) => { e.style.fontStretch = w + "%"; return e.offsetWidth - e.l[i] - b[i * 2 + 1] * 100; }); }
    // as large as the page allows: the new number fills the row in its widest letters, or as high as fits
    const size = Math.min((room / r.b.m[2]) * 100, (H * 0.40) / CAP, (room / r.b.m[0]) * 100 * 1.02); r.size = size; for (const e of [r.a, r.b]) { e.m = e.m.map((v) => (v * size) / 100); e.l = e.l.map((v) => (v * size) / 100); e.lift = -(size * (1 - CAP)) * 0.56; e.style.fontSize = size + "px"; }
    r.box.style.height = Math.round(size * CAP * 1.04) + "px"; r.room = room; r.u = -1;
  }
}
function numbers() {
  for (const r of rows) {
    const q = r.box.getBoundingClientRect(); if (q.bottom < -50 || q.top > H + 50) continue;
    const u = soft(part(H - q.top - q.height * 0.5, H * 0.30, H * 0.80)); if (u === r.u) continue; r.u = u;
    const gap = r.size * 0.05 * part(1 - u, 0, 0.06), first = Math.min(r.room, r.a.m[2]), left = first * (1 - u), right = Math.max(1, r.room - left - gap);
    r.a.style.transform = wide(r.a, Math.max(1, left), 0); r.a.style.visibility = left < 3 ? "hidden" : "";
    // the new one starts outside and pushes in
    const x = left + gap + (r.room - left - gap) * (1 - out(part(u, 0, 0.35))); r.b.style.transform = wide(r.b, Math.max(r.b.m[0] * 0.2, right), x); r.b.style.visibility = x > r.room - 2 ? "hidden" : "";
  }
}

// a very fine screen may get fewer pixels when the computer is busy, but never less than one for each point of the page: the portrait stays clear. Only where nothing moves anymore (no graphics card) it goes lower
let heavy = 0, sharp = 1, then = 0;
function pace(ms) {
  const gap = ms - then; then = ms; if (gap > 250 || ms - born < 2500 || !(first.on || last.on || n?.on)) return;
  const least = 1 / Math.min(devicePixelRatio || 1, 2), slow = sharp > least ? 25 : 85;
  heavy += ((gap > slow ? 1 : 0) - heavy) * 0.04; if (heavy < 0.65 || sharp < 0.5) return;
  heavy = 0; sharp = sharp > least ? Math.max(least, sharp * 0.7) : sharp * 0.6; for (const x of [first, last, n]) x?.sharp?.(sharp);
}

// ---- scrolling moves everything; it follows a little softer than the wheel
let y = scrollY, before = 0, born = 0, head = "", lastY = scrollY, up = false, fetched = false;
function frame(ms) {
  requestAnimationFrame(frame);
  if (document.hidden || innerWidth < 40 || innerHeight < 40) return;
  const dt = Math.min(0.05, (ms - before) / 1000 || 0.016); before = ms; lay(ms); pace(ms);
  y += (scrollY - y) * (calm ? 1 : 1 - Math.exp(-dt * 12)); if (Math.abs(scrollY - y) < 0.4) y = scrollY;
  const s = y / H; if (!born) { born = ms; first.wake = ms + 3600; first.hold = ms + 1500; }

  // the person rises behind the name; then the liquid turns the page, the person sinks again, and the name comes together: now it is the menu
  const rise = calm ? 1 : out(part(ms - born, 260, 1500)), dark = !!n && s > 1.5; first.open = part(s, 0.03, 0.92); first.pour = 1 - part(s, 0.5, 0.9); first.still = part(s, 0.45, 0.9); first.up = rise * (1 - soft(part(s, 0.98, 1.5))); first.words = dark ? 0 : 1; first.on = s < 1.56;
  $("#dark").style.visibility = dark ? "visible" : "hidden"; body.classList.toggle("start", s < 0.5 && ms - born > 900);
  const was = menu; menu = !!n && s > 1.84 && s < 3.4; if (n) { n.apart = 1 - soft(part(s, 1.5, 1.88)); n.on = s > 1.2 && s < 3.95; n.step(ms); }
  if (was !== menu) { body.classList.toggle("menu", menu); if (menu) { say(HINT); next = ms + 1500; walk = -1; fetchFilms(); } else open(-1); }
  if (!menu && said && s < 1.84) say(""); // its sentence belongs to the menu only
  if (menu && !calm && n.big < 0 && ms - moved > 2600 && ms > next && body.dataset.still === undefined) { next = ms + 2600; walk = (walk + 1) % (ORDER.length + 1); open(walk === ORDER.length ? -1 : ORDER[walk]); }
  if (n) n.warm = ms - born > 2300; first.step(ms); if (!light && !fetched && ms - born > 1700) { fetched = true; fetchFilms(); }

  // sideways
  const work = $("#work"), t0 = work.offsetTop, u = clamp((y - t0) / (work.offsetHeight - H)) * (cards.length - 1), near = y > t0 - H * 1.2 && y < t0 + work.offsetHeight + H * 0.2;
  if (near) {
    const step = cards[1].card.offsetLeft - cards[0].card.offsetLeft, i = Math.min(cards.length - 2, Math.floor(u)), f = soft(part(u - i, 0.25, 0.75));
    $("#track").style.transform = `translateX(${(W - cards[0].card.offsetWidth) / 2 - u * step}px)`; const pin = $("#work .pin"); pin.style.setProperty("--behind", blend(cards[i].back, cards[i + 1].back, f));
    cards.forEach((c, j) => { const d = j - u; if (c.v.preload === "none" && (Math.abs(d) < 0.6 || (Math.abs(d) < 1.7 && !loading()))) { urgent(c.f); c.v.preload = "auto"; } const k = clamp(d, -1, 1); c.v.style.transform = `translateX(${k * -9}%) scale(${1 + Math.abs(k) * 0.2})`; c.words.style.transform = `translateX(${d * 7}vw)`; if (Math.abs(d) < 1.15 && !calm) { if (c.v.paused && ready(c, ms)) c.v.play().catch(() => {}); } else if (!c.v.paused) c.v.pause(); });
  } else for (const c of cards) if (!c.v.paused) c.v.pause();
  numbers();
  const end = $("#contact"), e = end.offsetTop - y; if (e < H && !last.on) last.wake = ms + 2600; last.on = e < H; last.up = calm ? 1 : out(part(H - e, H * 0.55, H)); last.still = 0; last.step(ms);

  // the header takes the colours of what lies under it
  const c = cards[Math.round(u)], turn = e < 40 || (t0 - y >= 40 && s < 1.5), look = turn ? ["#fff", "#000"] : $("#about").offsetTop - y < 40 ? ["#0e0e10", PAPER] : t0 - y < 40 ? [c.front, c.back] : [PAPER, NIGHT];
  if (Math.abs(scrollY - lastY) > 6) { up = scrollY < lastY; lastY = scrollY; }
  const paper = look[1] === PAPER; body.classList.toggle("blend", turn); body.classList.toggle("tuck", paper && !up); body.classList.toggle("bar", paper && up);
  if (look.join() !== head) { head = look.join(); root.style.setProperty("--head", look[0]); root.style.setProperty("--behind", look[1]); }
}

// paragraphs that rise when they come into view
for (const p of document.querySelectorAll(".rise")) { const t = p.textContent; p.replaceChildren(...words(t)); p.classList.add("in"); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { p.classList.remove("in"); o.disconnect(); } }, { threshold: 0.25 }).observe(p); }

for (const p of document.querySelectorAll(".speak")) p.replaceChildren(...words(p.textContent));
let av1; [face, , av1] = await Promise.all([picture("me.webp"), document.fonts.load("700 40px Archivo"), modern]); if (av1) kind = ".av1.mp4"; for (const [f, v] of films) v.src = file(f) + kind;
requestAnimationFrame(frame);
Object.assign(window, { n, big, openLetter: open });
