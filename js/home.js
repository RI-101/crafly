/* ---------- Craftly home page ---------- */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ----- storage ----- */
const STORE_KEY = "craftly:projects";
function loadProjects() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; }
}
function openEditor(params) {
  const q = new URLSearchParams(params);
  location.href = "editor.html?" + q.toString();
}

/* ----- design type bubbles ----- */
const typeRow = $("#typeRow");
for (const t of DESIGN_TYPES.slice(0, 9)) {
  const b = document.createElement("button");
  b.className = "type-item";
  b.innerHTML = `<div class="type-bubble">${t.icon}</div><span>${t.name}</span>`;
  b.addEventListener("click", () => openEditor({ w: t.w, h: t.h, name: t.name }));
  typeRow.appendChild(b);
}
const custom = document.createElement("button");
custom.className = "type-item";
custom.innerHTML = `<div class="type-bubble">✏️</div><span>Custom size</span>`;
custom.addEventListener("click", () => $("#customModal").showModal());
typeRow.appendChild(custom);

/* mobile navigation */
const sidenav = $("#sidenav");
$("#menuBtn").addEventListener("click", () => sidenav.classList.toggle("open"));
$(".content").addEventListener("click", () => sidenav.classList.remove("open"));
$(".sidenav").addEventListener("click", (e) => {
  const item = e.target.closest(".nav-item"); if (!item) return;
  $$(".nav-item").forEach((x) => x.classList.toggle("active", x === item));
  sidenav.classList.remove("open");
  const view = item.dataset.view;
  if (view === "projects") $("#recentSection").scrollIntoView({ behavior: "smooth" });
  else if (view === "templates") $("#tmplGrid").scrollIntoView({ behavior: "smooth" });
  else if (view === "home") scrollTo({ top: 0, behavior: "smooth" });
});

/* ----- create-a-design dropdown ----- */
const createMenu = $("#createMenu");
const sizeList = $("#sizeList");
function renderSizeList(filter = "") {
  sizeList.innerHTML = "";
  DESIGN_TYPES.filter((t) => t.name.toLowerCase().includes(filter.toLowerCase())).forEach((t) => {
    const b = document.createElement("button");
    b.className = "size-item";
    b.innerHTML = `<span class="size-icon">${t.icon}</span><span><div class="size-name">${t.name}</div><div class="size-dims">${t.w} × ${t.h} px</div></span>`;
    b.addEventListener("click", () => openEditor({ w: t.w, h: t.h, name: t.name }));
    sizeList.appendChild(b);
  });
}
renderSizeList();
$("#sizeSearch").addEventListener("input", (e) => renderSizeList(e.target.value));

$("#createBtnTop").addEventListener("click", (e) => {
  e.stopPropagation();
  const r = e.currentTarget.getBoundingClientRect();
  createMenu.style.top = r.bottom + 8 + "px";
  createMenu.style.right = Math.max(8, innerWidth - r.right) + "px";
  createMenu.style.left = "auto";
  createMenu.hidden = !createMenu.hidden;
});
document.addEventListener("click", (e) => {
  if (!createMenu.hidden && !createMenu.contains(e.target)) createMenu.hidden = true;
});

/* custom size modal */
$("#customSizeBtn").addEventListener("click", () => { createMenu.hidden = true; $("#customModal").showModal(); });
$("#cancelCustom").addEventListener("click", () => $("#customModal").close());
$("#makeCustom").addEventListener("click", () => {
  const w = Math.min(8000, Math.max(40, +$("#cw").value || 1080));
  const h = Math.min(8000, Math.max(40, +$("#ch").value || 1080));
  openEditor({ w, h, name: "Custom design" });
});

/* ----- recent designs ----- */
function renderRecents() {
  const projects = loadProjects().sort((a, b) => b.updated - a.updated);
  const sec = $("#recentSection");
  const row = $("#recentRow");
  row.innerHTML = "";
  if (!projects.length) { sec.hidden = true; return; }
  sec.hidden = false;
  for (const p of projects.slice(0, 10)) {
    const card = document.createElement("button");
    card.className = "recent-card";
    const thumb = document.createElement("div");
    thumb.className = "recent-thumb";
    const scale = Math.min(198 / p.size.w, 148 / p.size.h);
    thumb.appendChild(renderPagePreview(p.pages[0], p.size, p.size.w * scale));
    const meta = document.createElement("div");
    meta.className = "tmpl-meta";
    meta.innerHTML = `<div class="tmpl-name">${escapeHtml(p.name)}</div><div class="tmpl-cat">${p.size.w} × ${p.size.h} px · ${timeAgo(p.updated)}</div>`;
    card.append(thumb, meta);
    card.addEventListener("click", () => openEditor({ id: p.id }));
    row.appendChild(card);
  }
}
$("#clearRecent").addEventListener("click", () => {
  if (confirm("Delete all saved designs? This can't be undone.")) {
    localStorage.removeItem(STORE_KEY);
    renderRecents();
  }
});
function timeAgo(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + " min ago";
  if (s < 86400) return Math.floor(s / 3600) + " hr ago";
  return Math.floor(s / 86400) + " days ago";
}

/* ----- template gallery ----- */
const chipRow = $("#chipRow");
const grid = $("#tmplGrid");
let activeCat = "For you";
let searchTerm = "";

for (const c of TEMPLATE_CATS) {
  const chip = document.createElement("button");
  chip.className = "chip" + (c === activeCat ? " active" : "");
  chip.textContent = c;
  chip.addEventListener("click", () => {
    activeCat = c;
    $$(".chip", chipRow).forEach((x) => x.classList.toggle("active", x === chip));
    renderGallery();
  });
  chipRow.appendChild(chip);
}

function renderGallery() {
  grid.innerHTML = "";
  let list = TEMPLATES;
  if (activeCat !== "For you") list = list.filter((t) => t.cat === activeCat);
  if (searchTerm) list = list.filter((t) => (t.name + " " + t.cat).toLowerCase().includes(searchTerm));
  $("#galleryTitle").textContent = searchTerm
    ? `Results for “${searchTerm}”`
    : activeCat === "For you" ? "You might want to try…" : activeCat + " templates";
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">🔎</div><strong>No templates found</strong><p>Try a broader term or explore all templates.</p><button class="btn primary" id="resetSearch">Show all templates</button></div>`;
    $("#resetSearch").addEventListener("click", () => { searchTerm = ""; $("#heroSearch").value = ""; $("#topSearch").value = ""; renderGallery(); });
    return;
  }
  for (const t of list) {
    const card = document.createElement("button");
    card.className = "tmpl-card";
    const thumb = document.createElement("div");
    thumb.className = "tmpl-thumb";
    thumb.appendChild(renderPagePreview(t.pages[0], t.size, 260));
    thumb.insertAdjacentHTML("beforeend", `<div class="tmpl-hover"><span>Customize this template</span></div>`);
    const meta = document.createElement("div");
    meta.className = "tmpl-meta";
    meta.innerHTML = `<div class="tmpl-name">${escapeHtml(t.name)}</div><div class="tmpl-cat">${t.cat} · ${t.size.w} × ${t.size.h} px</div>`;
    card.append(thumb, meta);
    card.addEventListener("click", () => openEditor({ tmpl: t.name }));
    grid.appendChild(card);
  }
}
renderGallery();

/* search wiring */
function applySearch(v) { searchTerm = v.trim().toLowerCase(); renderGallery(); }
$("#topSearch").addEventListener("input", (e) => applySearch(e.target.value));
$("#heroSearch").addEventListener("input", (e) => applySearch(e.target.value));

/* thumbs need fonts — re-render once loaded so previews measure correctly */
if (document.fonts?.ready) document.fonts.ready.then(() => { renderGallery(); renderRecents(); });
renderRecents();
