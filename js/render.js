/* ---------- Shared element renderer ----------
 * Element model:
 * { id, type, x, y, w, h, rot, opacity, locked, props: {...} }
 *  - text:    { text, font, size, weight, italic, underline, align, color,
 *               spacing, lineHeight, transform, list }
 *  - shape:   { kind, fill, stroke, strokeW, radius }
 *  - line:    { stroke, strokeW, dash, endArrow, startArrow }
 *  - graphic: { svg }               (full <svg> string, viewBox 0 0 100 100)
 *  - image:   { src, fit }
 *  - draw:    { d, stroke, strokeW } (path data in local coords, natural w/h)
 * Page model: { id, bg, elements: [] }
 */

const SHAPE_PATHS = {
  triangle:      "M50 2 L98 98 L2 98 Z",
  "triangle-r":  "M2 2 L98 98 L2 98 Z",
  diamond:       "M50 2 L98 50 L50 98 L2 50 Z",
  pentagon:      "M50 2 L98 38 L79 98 L21 98 L2 38 Z",
  hexagon:       "M26 2 L74 2 L98 50 L74 98 L26 98 L2 50 Z",
  octagon:       "M30 2 L70 2 L98 30 L98 70 L70 98 L30 98 L2 70 L2 30 Z",
  star:          "M50 2 L61.5 36.5 L98 36.5 L68.5 58 L79.5 93 L50 71.5 L20.5 93 L31.5 58 L2 36.5 L38.5 36.5 Z",
  star4:         "M50 2 L60 40 L98 50 L60 60 L50 98 L40 60 L2 50 L40 40 Z",
  heart:         "M50 92 C22 68 4 50 4 30 C4 15 15 4 29 4 C38 4 46 9 50 16 C54 9 62 4 71 4 C85 4 96 15 96 30 C96 50 78 68 50 92 Z",
  "arrow-right": "M2 35 L58 35 L58 14 L98 50 L58 86 L58 65 L2 65 Z",
  "arrow-left":  "M98 35 L42 35 L42 14 L2 50 L42 86 L42 65 L98 65 Z",
  speech:        "M12 4 L88 4 C93.5 4 98 8.5 98 14 L98 60 C98 65.5 93.5 70 88 70 L38 70 L16 94 L18 70 L12 70 C6.5 70 2 65.5 2 60 L2 14 C2 8.5 6.5 4 12 4 Z",
  cross:         "M35 2 L65 2 L65 35 L98 35 L98 65 L65 65 L65 98 L35 98 L35 65 L2 65 L2 35 L35 35 Z",
  parallelogram: "M26 2 L98 2 L74 98 L2 98 Z",
  trapezoid:     "M26 2 L74 2 L98 98 L2 98 Z",
  semicircle:    "M2 98 A48 48 0 0 1 98 98 Z",
  "quarter":     "M2 98 L2 2 A96 96 0 0 1 98 98 Z",
  chevron:       "M2 2 L70 2 L98 50 L70 98 L2 98 L30 50 Z",
  badge:         "M50 2 L62 12 L78 10 L82 26 L96 34 L90 50 L96 66 L82 74 L78 90 L62 88 L50 98 L38 88 L22 90 L18 74 L4 66 L10 50 L4 34 L18 26 L22 10 L38 12 Z",
};

function shapeSvg(p) {
  const fill = p.fill || "#a78bfa";
  const stroke = p.stroke && p.strokeW ? ` stroke="${p.stroke}" stroke-width="${p.strokeW}" stroke-linejoin="round"` : "";
  let inner;
  if (p.kind === "rect" || p.kind === "rounded") {
    const rx = p.kind === "rounded" ? (p.radius ?? 14) : 0;
    inner = `<rect x="1" y="1" width="98" height="98" rx="${rx}" fill="${fill}"${stroke}/>`;
  } else if (p.kind === "circle") {
    inner = `<ellipse cx="50" cy="50" rx="48" ry="48" fill="${fill}"${stroke}/>`;
  } else {
    inner = `<path d="${SHAPE_PATHS[p.kind] || SHAPE_PATHS.star}" fill="${fill}"${stroke}/>`;
  }
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style="display:block">${inner}</svg>`;
}

function lineSvg(p, w, h) {
  const sw = p.strokeW || 4;
  const stroke = p.stroke || "#111827";
  const dash = p.dash ? ` stroke-dasharray="${sw * 2.5} ${sw * 2}"` : "";
  const y = 50;
  let defs = "", m1 = "", m2 = "";
  if (p.endArrow || p.startArrow) {
    defs = `<defs><marker id="ah-${p._mid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${stroke}"/></marker></defs>`;
    if (p.endArrow) m2 = ` marker-end="url(#ah-${p._mid})"`;
    if (p.startArrow) m1 = ` marker-start="url(#ah-${p._mid})"`;
  }
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style="display:block;overflow:visible">${defs}<line x1="2" y1="${y}" x2="98" y2="${y}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" vector-effect="non-scaling-stroke"${dash}${m1}${m2}/></svg>`;
}

/* Renders the visual content of an element into a container-filling node. */
function renderElementContent(el) {
  const d = document.createElement("div");
  d.className = "el-content";
  d.style.cssText = "width:100%;height:100%;pointer-events:none;";
  const p = el.props;

  if (el.type === "shape") {
    d.innerHTML = shapeSvg(p);
  } else if (el.type === "line") {
    p._mid = el.id;
    d.innerHTML = lineSvg(p, el.w, el.h);
  } else if (el.type === "graphic") {
    d.innerHTML = p.svg;
    const svg = d.querySelector("svg");
    if (svg) { svg.setAttribute("width", "100%"); svg.setAttribute("height", "100%"); svg.style.display = "block"; }
  } else if (el.type === "image") {
    const img = document.createElement("img");
    img.src = p.src;
    img.draggable = false;
    img.style.cssText = `width:100%;height:100%;object-fit:${p.fit || "cover"};display:block;border-radius:${p.radius || 0}px;filter:brightness(${p.brightness ?? 1}) contrast(${p.contrast ?? 1}) saturate(${p.saturation ?? 1}) blur(${p.blur || 0}px);`;
    d.appendChild(img);
  } else if (el.type === "draw") {
    d.innerHTML = `<svg viewBox="0 0 ${el.w} ${el.h}" width="100%" height="100%" style="display:block;overflow:visible"><path d="${p.d}" fill="none" stroke="${p.stroke}" stroke-width="${p.strokeW}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  } else if (el.type === "text") {
    const t = document.createElement("div");
    t.className = "el-text";
    t.style.cssText = [
      "width:100%", "min-height:100%",
      `font-family:'${p.font}',sans-serif`,
      `font-size:${p.size}px`,
      `font-weight:${p.weight || 400}`,
      `font-style:${p.italic ? "italic" : "normal"}`,
      `text-decoration:${p.underline ? "underline" : "none"}`,
      `text-align:${p.align || "left"}`,
      `color:${p.color || "#111827"}`,
      `letter-spacing:${p.spacing || 0}em`,
      `line-height:${p.lineHeight || 1.25}`,
      `text-transform:${p.transform || "none"}`,
      "white-space:pre-wrap", "word-break:break-word", "overflow-wrap:break-word",
    ].join(";");
    if (p.list === "bullet") {
      t.innerHTML = p.text.split("\n").map((l) => `<div>&bull;&nbsp;${escapeHtml(l)}</div>`).join("");
    } else {
      t.textContent = p.text;
    }
    d.appendChild(t);
  }
  return d;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Renders a static (non-interactive) page preview scaled to targetW px wide. */
function renderPagePreview(page, size, targetW) {
  const scale = targetW / size.w;
  const outer = document.createElement("div");
  outer.style.cssText = `width:${targetW}px;height:${size.h * scale}px;overflow:hidden;position:relative;border-radius:inherit;`;
  const pg = document.createElement("div");
  pg.style.cssText = `width:${size.w}px;height:${size.h}px;background:${page.bg || "#fff"};position:absolute;top:0;left:0;transform:scale(${scale});transform-origin:0 0;`;
  for (const el of page.elements) {
    const wrap = document.createElement("div");
    wrap.style.cssText = `position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;transform:rotate(${el.rot || 0}deg);opacity:${el.opacity ?? 1};`;
    wrap.appendChild(renderElementContent(el));
    pg.appendChild(wrap);
  }
  outer.appendChild(pg);
  return outer;
}

let __uid = 0;
function uid() { return "e" + Date.now().toString(36) + (__uid++).toString(36); }
