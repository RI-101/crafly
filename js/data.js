/* ---------- Craftly asset & template library (all original assets) ---------- */

const FONTS = [
  "Poppins", "Inter", "Montserrat", "Playfair Display", "Lora", "Oswald",
  "Bebas Neue", "Space Grotesk", "Archivo Black", "DM Serif Display",
  "Pacifico", "Caveat", "Courier Prime", "Quicksand",
];

const PALETTE = [
  "#000000", "#545454", "#737373", "#a6a6a6", "#d9d9d9", "#ffffff",
  "#fe5b52", "#ff8a3d", "#ffc531", "#7ed957", "#00bf63", "#0cc0df",
  "#5ce1e6", "#38b6ff", "#5271ff", "#8c52ff", "#b562f2", "#ff66c4",
  "#ffde59", "#ff914d", "#e4405f", "#c9e265", "#03989e", "#171d54",
];

const DESIGN_TYPES = [
  { name: "Instagram Post",   w: 1080, h: 1080, icon: "📷", cat: "Social media" },
  { name: "Instagram Story",  w: 1080, h: 1920, icon: "📱", cat: "Social media" },
  { name: "Presentation",     w: 1920, h: 1080, icon: "🖥️", cat: "Presentations" },
  { name: "Poster",           w: 1414, h: 2000, icon: "🪧", cat: "Marketing" },
  { name: "Doc",              w: 794,  h: 1123, icon: "📄", cat: "Docs" },
  { name: "Whiteboard",       w: 1920, h: 1080, icon: "🧠", cat: "Whiteboards" },
  { name: "Logo",             w: 500,  h: 500,  icon: "💠", cat: "Marketing" },
  { name: "YouTube Thumbnail",w: 1280, h: 720,  icon: "▶️", cat: "Social media" },
  { name: "Facebook Cover",   w: 1640, h: 924,  icon: "🖼️", cat: "Social media" },
  { name: "Business Card",    w: 1050, h: 600,  icon: "💼", cat: "Marketing" },
  { name: "Flyer",            w: 1414, h: 2000, icon: "📢", cat: "Marketing" },
  { name: "Video",            w: 1920, h: 1080, icon: "🎬", cat: "Videos" },
];

/* ---------- graphics stickers (viewBox 0 0 100 100) ---------- */
const GRAPHICS = [
  { name: "Blob", svg: `<svg viewBox="0 0 100 100"><path d="M83 22C93 34 96 52 89 66 82 80 65 90 48 90 31 90 13 80 7 65 1 50 7 30 19 19 31 8 49 6 62 9 70 11 77 15 83 22Z" fill="#8c52ff"/></svg>` },
  { name: "Sparkle", svg: `<svg viewBox="0 0 100 100"><path d="M50 4 C54 30 58 34 84 38 58 42 54 46 50 72 46 46 42 42 16 38 42 34 46 30 50 4Z" fill="#ffc531"/><path d="M76 60 C78 72 80 74 92 76 80 78 78 80 76 92 74 80 72 78 60 76 72 74 74 72 76 60Z" fill="#ffc531"/></svg>` },
  { name: "Sun", svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="22" fill="#ffb628"/><g stroke="#ffb628" stroke-width="6" stroke-linecap="round"><line x1="50" y1="4" x2="50" y2="16"/><line x1="50" y1="84" x2="50" y2="96"/><line x1="4" y1="50" x2="16" y2="50"/><line x1="84" y1="50" x2="96" y2="50"/><line x1="18" y1="18" x2="26" y2="26"/><line x1="74" y1="74" x2="82" y2="82"/><line x1="18" y1="82" x2="26" y2="74"/><line x1="74" y1="26" x2="82" y2="18"/></g></svg>` },
  { name: "Moon", svg: `<svg viewBox="0 0 100 100"><path d="M66 8A44 44 0 1 0 92 66 36 36 0 0 1 66 8Z" fill="#f6d365"/></svg>` },
  { name: "Cloud", svg: `<svg viewBox="0 0 100 100"><path d="M28 76a18 18 0 0 1-2-35.9A26 26 0 0 1 76 44a16 16 0 0 1-2 32Z" fill="#9adcff"/></svg>` },
  { name: "Bolt", svg: `<svg viewBox="0 0 100 100"><path d="M56 4 20 58h20L40 96 80 40H58Z" fill="#ffde59"/></svg>` },
  { name: "Rainbow arc", svg: `<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round"><path d="M10 84a40 40 0 0 1 80 0" stroke="#fe5b52" stroke-width="8"/><path d="M22 84a28 28 0 0 1 56 0" stroke="#ffc531" stroke-width="8"/><path d="M34 84a16 16 0 0 1 32 0" stroke="#0cc0df" stroke-width="8"/></g></svg>` },
  { name: "Leaf", svg: `<svg viewBox="0 0 100 100"><path d="M84 12C48 14 18 34 16 70c-1 12 4 18 4 18s2-26 34-44C28 66 26 88 26 88s8 4 20 2c36-6 42-46 38-78Z" fill="#00bf63"/></svg>` },
  { name: "Flower", svg: `<svg viewBox="0 0 100 100"><g fill="#ff66c4"><circle cx="50" cy="24" r="15"/><circle cx="76" cy="42" r="15"/><circle cx="66" cy="72" r="15"/><circle cx="34" cy="72" r="15"/><circle cx="24" cy="42" r="15"/></g><circle cx="50" cy="50" r="13" fill="#ffde59"/></svg>` },
  { name: "Smiley", svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#ffde59"/><circle cx="35" cy="40" r="6" fill="#1f2430"/><circle cx="65" cy="40" r="6" fill="#1f2430"/><path d="M30 62a22 22 0 0 0 40 0" fill="none" stroke="#1f2430" stroke-width="6" stroke-linecap="round"/></svg>` },
  { name: "Heart burst", svg: `<svg viewBox="0 0 100 100"><path d="M50 84C28 66 14 52 14 37 14 25 23 17 34 17c7 0 13 4 16 9 3-5 9-9 16-9 11 0 20 8 20 20 0 15-14 29-36 47Z" fill="#fe5b52"/><g stroke="#fe5b52" stroke-width="5" stroke-linecap="round"><line x1="50" y1="4" x2="50" y2="10"/><line x1="20" y1="10" x2="24" y2="16"/><line x1="80" y1="10" x2="76" y2="16"/></g></svg>` },
  { name: "Star badge", svg: `<svg viewBox="0 0 100 100"><path d="M50 2 62 12 78 10 82 26 96 34 90 50 96 66 82 74 78 90 62 88 50 98 38 88 22 90 18 74 4 66 10 50 4 34 18 26 22 10 38 12Z" fill="#38b6ff"/><path d="M50 26 57 42 74 44 61 56 65 73 50 64 35 73 39 56 26 44 43 42Z" fill="#fff"/></svg>` },
  { name: "Arrow scribble", svg: `<svg viewBox="0 0 100 100"><path d="M10 78C30 64 34 40 24 30c-8-8-18 2-10 10 10 10 38 4 58-18" fill="none" stroke="#1f2430" stroke-width="6" stroke-linecap="round"/><path d="M60 12l14 8-4 16" fill="none" stroke="#1f2430" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { name: "Location pin", svg: `<svg viewBox="0 0 100 100"><path d="M50 4C31 4 16 19 16 38c0 26 34 58 34 58s34-32 34-58C84 19 69 4 50 4Z" fill="#fe5b52"/><circle cx="50" cy="38" r="13" fill="#fff"/></svg>` },
  { name: "Music note", svg: `<svg viewBox="0 0 100 100"><path d="M38 78V18l44-10v52" fill="none" stroke="#8c52ff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="27" cy="79" rx="12" ry="9" fill="#8c52ff"/><ellipse cx="71" cy="69" rx="12" ry="9" fill="#8c52ff"/></svg>` },
  { name: "Crown", svg: `<svg viewBox="0 0 100 100"><path d="M12 76 6 30l24 16L50 16l20 30 24-16-6 46Z" fill="#ffc531"/><rect x="12" y="80" width="76" height="10" rx="4" fill="#ffc531"/></svg>` },
  { name: "Check badge", svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#00bf63"/><path d="M30 52l14 14 28-30" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { name: "Confetti", svg: `<svg viewBox="0 0 100 100"><g><rect x="14" y="16" width="10" height="10" rx="2" fill="#ff66c4" transform="rotate(20 19 21)"/><rect x="70" y="12" width="10" height="10" rx="2" fill="#0cc0df" transform="rotate(-15 75 17)"/><circle cx="46" cy="30" r="5" fill="#ffde59"/><circle cx="86" cy="46" r="5" fill="#7ed957"/><rect x="26" y="58" width="10" height="10" rx="2" fill="#8c52ff" transform="rotate(30 31 63)"/><circle cx="60" cy="66" r="5" fill="#fe5b52"/><rect x="78" y="74" width="10" height="10" rx="2" fill="#ffc531" transform="rotate(-25 83 79)"/><circle cx="18" cy="84" r="5" fill="#38b6ff"/></g></svg>` },
  { name: "Wave", svg: `<svg viewBox="0 0 100 100"><path d="M0 62c12-16 24-16 36 0s24 16 36 0 20-12 28-4V100H0Z" fill="#0cc0df"/><path d="M0 74c12-12 24-12 36 0s24 12 36 0 20-8 28-2V100H0Z" fill="#38b6ff" opacity=".85"/></svg>` },
];

/* Expanded editable vector library. These remain sharp at every export size. */
GRAPHICS.push(
  { name: "Trophy", svg: `<svg viewBox="0 0 100 100"><path d="M30 10h40v18c0 18-9 30-20 30S30 46 30 28Z" fill="#f4b942"/><path d="M30 18H14v8c0 13 8 22 20 23M70 18h16v8c0 13-8 22-20 23" fill="none" stroke="#d99a21" stroke-width="7"/><path d="M45 57h10v16h16v12H29V73h16Z" fill="#d99a21"/></svg>` },
  { name: "Megaphone", svg: `<svg viewBox="0 0 100 100"><path d="M16 40h23L79 18v64L39 60H16Z" fill="#ff5b57"/><path d="m27 60 8 27h18L43 60" fill="#d93b43"/><path d="M85 37v26" stroke="#ffbd59" stroke-width="8" stroke-linecap="round"/></svg>` },
  { name: "Camera", svg: `<svg viewBox="0 0 100 100"><rect x="8" y="25" width="84" height="62" rx="13" fill="#232946"/><path d="m30 25 8-13h24l8 13" fill="#596080"/><circle cx="50" cy="56" r="21" fill="#fff"/><circle cx="50" cy="56" r="14" fill="#38b6ff"/><circle cx="79" cy="38" r="5" fill="#ffde59"/></svg>` },
  { name: "Paper plane", svg: `<svg viewBox="0 0 100 100"><path d="M7 45 91 8 68 91 47 61 7 45Z" fill="#5271ff"/><path d="m47 61 44-53-58 45" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>` },
  { name: "Chat bubbles", svg: `<svg viewBox="0 0 100 100"><path d="M8 13h62v45H34L16 74l4-16H8Z" fill="#8c52ff"/><path d="M42 43h50v37H75L61 91l3-11H42Z" fill="#ff66c4"/><g fill="#fff"><circle cx="27" cy="35" r="4"/><circle cx="39" cy="35" r="4"/><circle cx="51" cy="35" r="4"/></g></svg>` },
  { name: "Calendar", svg: `<svg viewBox="0 0 100 100"><rect x="10" y="16" width="80" height="74" rx="10" fill="#fff" stroke="#5271ff" stroke-width="6"/><path d="M10 38h80" stroke="#5271ff" stroke-width="6"/><path d="M29 9v18M71 9v18" stroke="#232946" stroke-width="7" stroke-linecap="round"/><path d="M31 53h10v10H31zm28 0h10v10H59zM31 71h10v10H31zm28 0h10v10H59z" fill="#ff66c4"/></svg>` },
  { name: "Target", svg: `<svg viewBox="0 0 100 100"><circle cx="48" cy="52" r="40" fill="#ffefef" stroke="#fe5b52" stroke-width="8"/><circle cx="48" cy="52" r="24" fill="none" stroke="#fe5b52" stroke-width="8"/><circle cx="48" cy="52" r="8" fill="#fe5b52"/><path d="m51 49 35-35m-16 0h16v16" stroke="#232946" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { name: "Rocket", svg: `<svg viewBox="0 0 100 100"><path d="M35 66C26 52 31 28 72 7c7 33-5 53-22 62Z" fill="#5271ff"/><circle cx="58" cy="31" r="9" fill="#dff6ff"/><path d="M35 57 17 65l2 17 21-13m10 0 2 22 15-11-7-19" fill="#8c52ff"/><path d="M29 73c-10 2-17 9-20 20 12-2 20-8 23-17Z" fill="#ff914d"/></svg>` },
  { name: "Organic arch", svg: `<svg viewBox="0 0 100 100"><path d="M12 92V50C12 23 29 8 50 8s38 15 38 42v42H68V51c0-15-7-23-18-23s-18 8-18 23v41Z" fill="#ff914d"/></svg>` },
  { name: "Doodle star", svg: `<svg viewBox="0 0 100 100"><path d="m50 6 10 31 33-6-26 22 22 25-32-10-13 27-2-31-34 3 28-20-19-27 31 12Z" fill="none" stroke="#111827" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { name: "Abstract rings", svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#0cc0df" stroke-width="13"/><circle cx="50" cy="50" r="22" fill="none" stroke="#8c52ff" stroke-width="10"/><circle cx="50" cy="50" r="7" fill="#ff66c4"/></svg>` },
  { name: "Botanical sprig", svg: `<svg viewBox="0 0 100 100"><path d="M24 92C35 65 46 39 75 11" fill="none" stroke="#276749" stroke-width="5" stroke-linecap="round"/><path d="M42 61C20 62 15 48 15 48c19-3 28 5 27 13Zm12-20C36 34 38 19 38 19c19 5 22 14 16 22Zm12-14c1-18 17-22 17-22 3 19-5 27-17 22ZM33 76c18-5 27 6 27 6-17 11-28 4-27-6Z" fill="#62b67f"/></svg>` }
);

const BACKGROUNDS = [
  { name:"Violet dusk", value:"linear-gradient(135deg,#171d54,#8c52ff)" },
  { name:"Ocean glow", value:"linear-gradient(135deg,#0cc0df,#5271ff)" },
  { name:"Sunset pop", value:"linear-gradient(135deg,#ff914d,#ff66c4)" },
  { name:"Lemon mint", value:"linear-gradient(135deg,#ffde59,#7ed957)" },
  { name:"Midnight", value:"linear-gradient(145deg,#090b1a,#25305f)" },
  { name:"Paper", value:"#f7f3ec" }, { name:"Ink", value:"#171923" },
  { name:"Lavender", value:"#eee8ff" }, { name:"Sky", value:"#e5f8ff" },
  { name:"Peach", value:"#fff0e6" }, { name:"Blush", value:"#ffe9f2" },
  { name:"Grid", value:"repeating-linear-gradient(0deg,transparent 0 39px,#dce2ee 40px),repeating-linear-gradient(90deg,#fff 0 39px,#dce2ee 40px)" }
];

/* ---------- generated SVG "photos" ---------- */
function _photo(defs, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">${defs}${body}</svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
const PHOTOS = [
  { name: "Sunset peaks", src: _photo(
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a62"/><stop offset=".55" stop-color="#ff5e7a"/><stop offset="1" stop-color="#7b2ff7"/></linearGradient></defs>`,
    `<rect width="800" height="600" fill="url(#s)"/><circle cx="400" cy="330" r="90" fill="#ffe29a"/><path d="M0 600 200 340 340 520 480 300 640 500 800 380V600Z" fill="#3b1f66"/><path d="M0 600 140 460 300 600Z" fill="#2a1548"/>`) },
  { name: "Ocean day", src: _photo(
    `<defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9adcff"/><stop offset=".5" stop-color="#38b6ff"/><stop offset="1" stop-color="#0a6ebd"/></linearGradient></defs>`,
    `<rect width="800" height="600" fill="url(#o)"/><circle cx="640" cy="120" r="60" fill="#fff7d6"/><g fill="none" stroke="#e8f7ff" stroke-width="10" stroke-linecap="round" opacity=".7"><path d="M60 420q60-30 120 0t120 0"/><path d="M420 480q60-30 120 0t120 0"/><path d="M160 540q60-30 120 0t120 0"/></g>`) },
  { name: "Night sky", src: _photo(
    `<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset="1" stop-color="#2b2e6b"/></linearGradient></defs>`,
    `<rect width="800" height="600" fill="url(#n)"/><circle cx="620" cy="140" r="54" fill="#f6ecc9"/><g fill="#fff"><circle cx="90" cy="90" r="3"/><circle cx="220" cy="60" r="2"/><circle cx="330" cy="150" r="3"/><circle cx="480" cy="80" r="2"/><circle cx="150" cy="230" r="2"/><circle cx="410" cy="240" r="3"/><circle cx="700" cy="300" r="2"/><circle cx="260" cy="330" r="2"/><circle cx="560" cy="380" r="3"/><circle cx="120" cy="430" r="2"/></g><path d="M0 600 240 420 420 560 600 440 800 560V600Z" fill="#141a3d"/>`) },
  { name: "Meadow", src: _photo(
    `<defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bdf0ff"/><stop offset="1" stop-color="#e8fbff"/></linearGradient></defs>`,
    `<rect width="800" height="600" fill="url(#m)"/><circle cx="150" cy="120" r="56" fill="#ffd76a"/><ellipse cx="400" cy="620" rx="560" ry="220" fill="#7ed957"/><ellipse cx="120" cy="640" rx="360" ry="180" fill="#57c243"/><g fill="#ff66c4"><circle cx="240" cy="480" r="12"/><circle cx="420" cy="520" r="12"/><circle cx="600" cy="470" r="12"/></g>`) },
  { name: "Dunes", src: _photo(
    `<defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset="1" stop-color="#ff9d5c"/></linearGradient></defs>`,
    `<rect width="800" height="600" fill="url(#d)"/><circle cx="580" cy="150" r="70" fill="#fff1cf"/><path d="M0 600 260 360q80 120 240 90t300 60V600Z" fill="#e0692c"/><path d="M0 600V430q180-60 340 40t460 40V600Z" fill="#b84a1d"/>`) },
  { name: "Aurora", src: _photo(
    `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#031227"/><stop offset="1" stop-color="#0b2b3d"/></linearGradient><linearGradient id="a2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#26f2c3"/><stop offset="1" stop-color="#8c52ff"/></linearGradient></defs>`,
    `<rect width="800" height="600" fill="url(#a)"/><path d="M60 80q120 200 60 420l90 20Q280 300 180 60Z" fill="url(#a2)" opacity=".8"/><path d="M320 40q140 240 70 480l100 20Q560 300 440 20Z" fill="url(#a2)" opacity=".6"/><path d="M600 100q90 200 40 400l90 20Q800 320 700 80Z" fill="url(#a2)" opacity=".45"/>`) },
  { name: "Abstract pop", src: _photo(
    ``,
    `<rect width="800" height="600" fill="#ffde59"/><circle cx="200" cy="180" r="130" fill="#ff66c4"/><rect x="420" y="80" width="280" height="280" rx="40" fill="#0cc0df" transform="rotate(12 560 220)"/><path d="M120 600 320 380 520 600Z" fill="#8c52ff"/><circle cx="640" cy="470" r="90" fill="#fe5b52"/>`) },
  { name: "City dusk", src: _photo(
    `<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8ba0"/><stop offset="1" stop-color="#5b3df5"/></linearGradient></defs>`,
    `<rect width="800" height="600" fill="url(#c)"/><g fill="#221a4d"><rect x="40" y="300" width="90" height="300"/><rect x="150" y="220" width="110" height="380"/><rect x="290" y="330" width="80" height="270"/><rect x="390" y="180" width="120" height="420"/><rect x="540" y="280" width="90" height="320"/><rect x="650" y="230" width="110" height="370"/></g><g fill="#ffd76a"><rect x="170" y="250" width="14" height="14"/><rect x="210" y="290" width="14" height="14"/><rect x="410" y="220" width="14" height="14"/><rect x="460" y="300" width="14" height="14"/><rect x="670" y="270" width="14" height="14"/><rect x="700" y="330" width="14" height="14"/></g>`) },
];

/* ---------- template helpers ---------- */
let _tid = 0;
function _e(type, x, y, w, h, props, extra = {}) {
  return { id: "t" + (_tid++), type, x, y, w, h, rot: extra.rot || 0, opacity: extra.opacity ?? 1, locked: false, props };
}
function T(text, x, y, w, o = {}) {
  return _e("text", x, y, w, o.h || Math.ceil((o.size || 32) * (o.lineHeight || 1.25) * ((text.match(/\n/g) || []).length + 1)) + 8, {
    text, font: o.font || "Poppins", size: o.size || 32, weight: o.weight || 400,
    italic: !!o.italic, underline: false, align: o.align || "left", color: o.color || "#111827",
    spacing: o.spacing || 0, lineHeight: o.lineHeight || 1.25, transform: o.transform || "none",
  }, o);
}
function S(kind, x, y, w, h, o = {}) {
  return _e("shape", x, y, w, h, { kind, fill: o.fill || "#8c52ff", stroke: o.stroke || null, strokeW: o.strokeW || 0, radius: o.radius ?? 14 }, o);
}
function G(name, x, y, w, h, o = {}) {
  const g = GRAPHICS.find((g) => g.name === name);
  return _e("graphic", x, y, w, h, { svg: g.svg }, o);
}
function I(name, x, y, w, h, o = {}) {
  const ph = PHOTOS.find((p) => p.name === name);
  return _e("image", x, y, w, h, { src: ph.src, fit: "cover", radius: o.radius || 0 }, o);
}
function L(x, y, w, o = {}) {
  return _e("line", x, y, w, o.h || 24, { stroke: o.stroke || "#111827", strokeW: o.strokeW || 4, dash: !!o.dash, endArrow: !!o.endArrow, startArrow: false }, o);
}

/* ---------- templates (original designs) ---------- */
const TEMPLATES = [
  {
    name: "Summer Sale", cat: "Instagram Post", size: { w: 1080, h: 1080 },
    pages: [{ bg: "#ffde59", elements: [
      S("circle", -220, -220, 620, 620, { fill: "#ff914d" }),
      S("circle", 760, 740, 560, 560, { fill: "#ff66c4" }),
      G("Sun", 830, 90, 170, 170),
      T("SUMMER", 90, 330, 900, { font: "Archivo Black", size: 150, align: "center", color: "#1f2430" }),
      T("MEGA SALE", 90, 500, 900, { font: "Archivo Black", size: 88, align: "center", color: "#ffffff" }),
      S("rounded", 340, 660, 400, 110, { fill: "#1f2430", radius: 60 }),
      T("UP TO 50% OFF", 340, 692, 400, { font: "Poppins", size: 36, weight: 700, align: "center", color: "#ffde59" }),
      T("June 1 — June 30  ·  craftly.shop", 90, 860, 900, { size: 30, align: "center", color: "#1f2430", weight: 500 }),
    ]}],
  },
  {
    name: "Minimal Quote", cat: "Instagram Post", size: { w: 1080, h: 1080 },
    pages: [{ bg: "#f6f3ee", elements: [
      S("rect", 70, 70, 940, 940, { fill: "transparent", stroke: "#1f2430", strokeW: 2 }),
      T("“", 120, 150, 200, { font: "DM Serif Display", size: 220, color: "#c9a24b" }),
      T("Create the things\nyou wish existed.", 140, 380, 800, { font: "DM Serif Display", size: 76, align: "center", color: "#1f2430", lineHeight: 1.3 }),
      L(440, 660, 200, { stroke: "#c9a24b", strokeW: 3 }),
      T("— DAILY DOSE OF DESIGN", 140, 720, 800, { size: 26, align: "center", color: "#6b6257", spacing: 0.25, weight: 600 }),
    ]}],
  },
  {
    name: "Pitch Deck", cat: "Presentation", size: { w: 1920, h: 1080 },
    pages: [
      { bg: "#171d54", elements: [
        S("circle", 1450, -260, 800, 800, { fill: "#5271ff", opacity: 0.55 }),
        S("circle", -300, 640, 720, 720, { fill: "#8c52ff", opacity: 0.5 }),
        T("NOVA LABS", 160, 200, 800, { size: 34, weight: 700, color: "#9adcff", spacing: 0.3 }),
        T("The future of\nteam workflows", 150, 300, 1300, { font: "Space Grotesk", size: 130, weight: 700, color: "#ffffff", lineHeight: 1.1 }),
        T("Series A pitch  ·  2026", 160, 730, 700, { size: 36, color: "#b9c4ff" }),
        G("Sparkle", 1560, 760, 180, 180),
      ]},
      { bg: "#ffffff", elements: [
        T("The problem", 160, 140, 900, { font: "Space Grotesk", size: 88, weight: 700, color: "#171d54" }),
        S("rounded", 160, 340, 500, 460, { fill: "#eef1ff", radius: 28 }),
        S("rounded", 710, 340, 500, 460, { fill: "#eef1ff", radius: 28 }),
        S("rounded", 1260, 340, 500, 460, { fill: "#eef1ff", radius: 28 }),
        T("73%", 220, 420, 380, { font: "Space Grotesk", size: 90, weight: 700, color: "#5271ff" }),
        T("of teams juggle 5+ tools every day", 220, 560, 380, { size: 34, color: "#3a4066", lineHeight: 1.4 }),
        T("12 hrs", 770, 420, 380, { font: "Space Grotesk", size: 90, weight: 700, color: "#8c52ff" }),
        T("lost per week to context switching", 770, 560, 380, { size: 34, color: "#3a4066", lineHeight: 1.4 }),
        T("$40k", 1320, 420, 380, { font: "Space Grotesk", size: 90, weight: 700, color: "#ff66c4" }),
        T("wasted yearly per 10-person team", 1320, 560, 380, { size: 34, color: "#3a4066", lineHeight: 1.4 }),
      ]},
    ],
  },
  {
    name: "Music Festival", cat: "Poster", size: { w: 1414, h: 2000 },
    pages: [{ bg: "#0b1026", elements: [
      I("Aurora", 0, 0, 1414, 900),
      S("rect", 0, 820, 1414, 1180, { fill: "#0b1026" }),
      T("MIDNIGHT", 107, 880, 1200, { font: "Bebas Neue", size: 250, align: "center", color: "#26f2c3", spacing: 0.04 }),
      T("FREQUENCIES", 107, 1120, 1200, { font: "Bebas Neue", size: 250, align: "center", color: "#ffffff", spacing: 0.02 }),
      T("AUG 14–16 · RIVERSIDE PARK", 107, 1430, 1200, { size: 44, align: "center", color: "#8c52ff", weight: 700, spacing: 0.15 }),
      L(307, 1540, 800, { stroke: "#26f2c3", strokeW: 3 }),
      T("LUNA REY  ·  THE PARALLELS  ·  DJ ORBIT\nSOFT STATIC  ·  NEON PINES  ·  ECHO BLOOM", 157, 1600, 1100, { size: 38, align: "center", color: "#dfe6ff", lineHeight: 1.7 }),
      T("tickets at midnightfreq.live", 107, 1840, 1200, { size: 32, align: "center", color: "#7d87b8" }),
    ]}],
  },
  {
    name: "Business Card", cat: "Business Card", size: { w: 1050, h: 600 },
    pages: [{ bg: "#1f2430", elements: [
      S("circle", 780, -150, 500, 500, { fill: "#0cc0df", opacity: 0.9 }),
      S("circle", 900, 320, 380, 380, { fill: "#8c52ff", opacity: 0.85 }),
      T("Maya Okafor", 90, 180, 600, { font: "Space Grotesk", size: 64, weight: 700, color: "#ffffff" }),
      T("PRODUCT DESIGNER", 90, 280, 600, { size: 26, color: "#0cc0df", weight: 600, spacing: 0.2 }),
      T("maya@studio-north.co\n+1 (555) 010-2288\nstudio-north.co", 90, 380, 600, { size: 28, color: "#c3c9d9", lineHeight: 1.7 }),
    ]}],
  },
  {
    name: "Coffee Flyer", cat: "Flyer", size: { w: 1414, h: 2000 },
    pages: [{ bg: "#f3e8d7", elements: [
      S("semicircle", 207, 120, 1000, 500, { fill: "#7a4a21" }),
      S("rect", 207, 620, 1000, 500, { fill: "#7a4a21" }),
      T("GRAND\nOPENING", 307, 260, 800, { font: "Archivo Black", size: 120, align: "center", color: "#f3e8d7", lineHeight: 1.05 }),
      T("THE DAILY GRIND", 207, 1220, 1000, { font: "Bebas Neue", size: 130, align: "center", color: "#3d2410" }),
      T("Espresso · Pour-over · Pastries", 207, 1400, 1000, { size: 44, align: "center", color: "#7a4a21", weight: 600 }),
      S("rounded", 457, 1540, 500, 110, { fill: "#e0692c", radius: 60 }),
      T("FIRST COFFEE FREE", 457, 1572, 500, { size: 38, weight: 700, align: "center", color: "#fff" }),
      T("Sat, March 7 · 8am — 44 Maple Street", 207, 1740, 1000, { size: 34, align: "center", color: "#5c4632" }),
      G("Confetti", 180, 1160, 200, 200),
      G("Confetti", 1040, 1160, 200, 200),
    ]}],
  },
  {
    name: "New Arrival", cat: "Instagram Story", size: { w: 1080, h: 1920 },
    pages: [{ bg: "#171d54", elements: [
      I("Abstract pop", 90, 300, 900, 900, { radius: 24 }),
      T("NEW ARRIVAL", 90, 160, 900, { size: 40, align: "center", color: "#5ce1e6", weight: 700, spacing: 0.3 }),
      T("The Studio\nCollection", 90, 1280, 900, { font: "DM Serif Display", size: 110, align: "center", color: "#ffffff", lineHeight: 1.15 }),
      S("rounded", 340, 1600, 400, 110, { fill: "#5ce1e6", radius: 60 }),
      T("SHOP NOW", 340, 1634, 400, { size: 38, weight: 700, align: "center", color: "#171d54" }),
      T("Swipe up ↑", 90, 1790, 900, { size: 30, align: "center", color: "#8a93c9" }),
    ]}],
  },
  {
    name: "Gaming Thumbnail", cat: "YouTube Thumbnail", size: { w: 1280, h: 720 },
    pages: [{ bg: "#12081f", elements: [
      I("Night sky", 640, 0, 640, 720),
      S("parallelogram", -60, 0, 780, 720, { fill: "#8c52ff" }),
      S("parallelogram", -60, 0, 740, 720, { fill: "#12081f" }),
      T("I SURVIVED", 70, 160, 620, { font: "Archivo Black", size: 92, color: "#ffffff" }),
      T("100 DAYS", 70, 290, 620, { font: "Archivo Black", size: 120, color: "#ffde59" }),
      T("...in the void update", 70, 470, 600, { font: "Poppins", size: 40, weight: 600, italic: true, color: "#b9a7ff" }),
      G("Bolt", 620, 60, 140, 140, { rot: 15 }),
      S("rounded", 70, 580, 260, 70, { fill: "#fe5b52", radius: 12 }),
      T("EP. 12", 70, 598, 260, { size: 34, weight: 800, align: "center", color: "#fff" }),
    ]}],
  },
  {
    name: "Monogram Logo", cat: "Logo", size: { w: 500, h: 500 },
    pages: [{ bg: "#ffffff", elements: [
      S("circle", 60, 60, 380, 380, { fill: "transparent", stroke: "#1f2430", strokeW: 3 }),
      T("N&Co", 60, 190, 380, { font: "DM Serif Display", size: 96, align: "center", color: "#1f2430" }),
      T("EST. 2026", 60, 330, 380, { size: 20, align: "center", color: "#c9a24b", spacing: 0.35, weight: 600 }),
    ]}],
  },
  {
    name: "Wedding Invite", cat: "Invitation", size: { w: 1080, h: 1528 },
    pages: [{ bg: "#fbf7f1", elements: [
      S("rect", 60, 60, 960, 1408, { fill: "transparent", stroke: "#c9a24b", strokeW: 2 }),
      G("Flower", 490, 120, 100, 100),
      T("TOGETHER WITH THEIR FAMILIES", 140, 300, 800, { size: 26, align: "center", color: "#8d8579", spacing: 0.25, weight: 500 }),
      T("Amara & Theo", 140, 420, 800, { font: "Pacifico", size: 110, align: "center", color: "#1f2430" }),
      T("INVITE YOU TO CELEBRATE THEIR WEDDING", 140, 680, 800, { size: 26, align: "center", color: "#8d8579", spacing: 0.2, weight: 500 }),
      L(440, 790, 200, { stroke: "#c9a24b", strokeW: 2 }),
      T("SATURDAY, SEPTEMBER 12TH\nAT HALF PAST FOUR", 140, 860, 800, { font: "Lora", size: 40, align: "center", color: "#1f2430", lineHeight: 1.6 }),
      T("The Glasshouse Gardens\n11 Willow Lane, Riverdale", 140, 1080, 800, { font: "Lora", size: 32, align: "center", color: "#6b6257", lineHeight: 1.6, italic: true }),
      T("DINNER & DANCING TO FOLLOW", 140, 1300, 800, { size: 24, align: "center", color: "#c9a24b", spacing: 0.25, weight: 600 }),
    ]}],
  },
  {
    name: "Travel Cover", cat: "Facebook Cover", size: { w: 1640, h: 924 },
    pages: [{ bg: "#0a6ebd", elements: [
      I("Sunset peaks", 0, 0, 1640, 924),
      S("rect", 0, 0, 1640, 924, { fill: "#1a0f3d", opacity: 0.35 }),
      T("WANDER OFTEN", 120, 330, 1400, { font: "Bebas Neue", size: 190, align: "center", color: "#ffffff", spacing: 0.05 }),
      T("Stories from 47 countries and counting", 120, 570, 1400, { size: 42, align: "center", color: "#ffd9a0", weight: 500 }),
    ]}],
  },
  {
    name: "Weekly Planner", cat: "Doc", size: { w: 794, h: 1123 },
    pages: [{ bg: "#ffffff", elements: [
      S("rect", 0, 0, 794, 150, { fill: "#7ed957" }),
      T("Weekly Planner", 60, 45, 500, { font: "Space Grotesk", size: 48, weight: 700, color: "#173a10" }),
      T("Week of ______", 560, 62, 200, { size: 22, color: "#173a10" }),
      ...["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].flatMap((day, i) => [
        T(day, 60, 210 + i * 165, 200, { size: 26, weight: 700, color: "#1f2430" }),
        L(60, 250 + i * 165, 674, { stroke: "#d9d9d9", strokeW: 2 }),
        L(60, 300 + i * 165, 674, { stroke: "#d9d9d9", strokeW: 2 }),
      ]),
      S("rounded", 60, 1020, 674, 70, { fill: "#eefbe6", radius: 12 }),
      T("Top priority this week:", 84, 1042, 620, { size: 24, weight: 600, color: "#2f6b22" }),
    ]}],
  },
];

const TEMPLATE_CATS = ["For you", "Instagram Post", "Presentation", "Poster", "Instagram Story", "Flyer", "Logo", "Doc", "Business Card", "YouTube Thumbnail", "Invitation", "Facebook Cover"];
