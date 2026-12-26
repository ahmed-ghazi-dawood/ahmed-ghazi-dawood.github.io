// Big letters that always fill the page: the outlines exist narrow, normal and wide, and every width in between is made from them.
import { CAP, LETTERS, WIDTHS } from "./letters.js";

export function glyph(c, w) {
  const g = LETTERS[c], [a, b, i] = w <= WIDTHS[1] ? [0, 1, (w - WIDTHS[0]) / (WIDTHS[1] - WIDTHS[0])] : [1, 2, (w - WIDTHS[1]) / (WIDTHS[2] - WIDTHS[1])];
  const v = (n) => g.at[a][n] + (g.at[b][n] - g.at[a][n]) * i, p = new Path2D();
  let n = 0, x0 = 1e9, x1 = -1e9;
  const next = () => { const x = v(n), y = v(n + 1); n += 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); return [x, y]; };
  for (const o of g.ops) o === "M" ? p.moveTo(...next()) : o === "L" ? p.lineTo(...next()) : o === "Q" ? p.quadraticCurveTo(...next(), ...next()) : p.closePath();
  return { c, p, x0, w: x1 - x0 };
}

// the place of two rows of letters on a page: together (the menu), and apart (the cover, with the face between them: far = their tops, low = their height)
export function block(W, H) {
  const e = Math.max(18, Math.min(44, W * 0.026)), tall = W < H * 1.02, k = 0.011 * W;
  if (tall) { const h = Math.min(W * 0.46, H * 0.2); return { x: e, y: 146, w: W - 2 * e, h, gap: 6, k, tall, low: h, far: [74, H - h - Math.max(92, H * 0.11)] }; }
  const top = Math.max(72, H * 0.105), foot = Math.max(104, H * 0.155), gap = Math.max(6, W * 0.0085), room = H - top - foot - gap, h = Math.min(room / 2, W * 0.36), low = Math.min(h, H * 0.31);
  return { x: e, y: top + (room - h * 2) / 2, w: W - 2 * e, h, gap, k, tall, low, far: [top, H - low - Math.max(20, H * 0.034) * 1.1] };
}

// where the person stands on the cover. In the picture: the chin, the middle of the head, the hair on the left and on the right, width by height
const ME = { chin: 0.4667, mid: 0.6299, left: 0.34, right: 0.921, shape: 0.789 };
export function stand(W, H, A, front, mid = 0.5) {
  const chin = A.far[1] - Math.min(H * 0.03, A.low * 0.1), over = (part) => (chin - A.far[0] - A.low * part) / ME.chin, broad = (part) => (W * part) / ((ME.right - ME.left) * ME.shape);
  // the hair covers the two narrow gaps of the M, or it only touches the feet of the letters: anything in between looks like horns
  let h = A.tall ? Math.min(over(0.27), broad(0.88)) : Math.max(over(0.25), Math.min((H * 0.47) / ME.chin, broad(0.28))); const top = (chin - h * ME.chin - A.far[0]) / A.low; if (top > 0.34 && top < 0.87) h = over(0.87);
  const w = h * ME.shape, x = W * mid - w * ME.mid;
  // the arm on the left ends at the edge of the photo: that edge hides behind the first upright of the H; without an H it fades (soft = how far)
  const post = front[1].x + front[1].w * 0.148, end = front[1].x + front[1].w * 0.27, hidden = front[1].c === "H" && x < end;
  return { box: [x, chin - h * ME.chin, w, h], cut: x < -4 ? -9 : hidden ? Math.max(x, post) : x, soft: x < -4 || hidden ? 1 : w * 0.24, base: A.far[1] + A.low, left: x + w * ME.left, right: x + w * ME.right };
}

// one row: the letters in the width that fills it exactly, and where each of them stands
export function row(text, A, j) {
  const s = [...text], room = A.w - A.k * (s.length - 1), em = A.h / CAP;
  let lo = WIDTHS[0], hi = WIDTHS[2];
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; s.reduce((n, c) => n + glyph(c, m).w, 0) * em > room ? (hi = m) : (lo = m); }
  const g = s.map((c) => glyph(c, lo)), z = room / g.reduce((n, l) => n + l.w, 0);
  let x = A.x;
  return g.map((l) => { const w = l.w * z, o = { ...l, w, em, sx: z, x, y: A.y + j * (A.h + A.gap), h: A.h, raw: l.w }; x += w + A.k; return o; });
}
export function put(g, l, how) { g.save(); g.translate(l.x, l.y + l.h); g.scale(l.sx, -l.em); g.translate(-l.x0, 0); how(g, l.p, Math.sqrt(l.sx * l.em)); g.restore(); }
export { CAP };
