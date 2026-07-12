/* ══════════════════════════ Craftly editor engine ══════════════════════════ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const deepClone = (o) => JSON.parse(JSON.stringify(o));
const STORE_KEY = "craftly:projects";
const ASSET_DB = "craftly-assets";
const ASSET_STORE = "generated";
let generatedDrafts = [];

function openAssetDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(ASSET_DB, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(ASSET_STORE, { keyPath: "id" });
      store.createIndex("created", "created"); store.createIndex("prompt", "prompt");
    };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
async function saveGeneratedAsset(asset) {
  const db = await openAssetDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, "readwrite"); tx.objectStore(ASSET_STORE).put(asset);
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
  });
  db.close();
}
async function listGeneratedAssets() {
  const db = await openAssetDb();
  const rows = await new Promise((resolve, reject) => {
    const req = db.transaction(ASSET_STORE).objectStore(ASSET_STORE).getAll();
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
  db.close(); return rows.sort((a, b) => b.created - a.created).slice(0, 100);
}

async function cutGeneratedSheet(src, prompt, model) {
  const img = new Image(); img.src = src; await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
  const assets = [], batch = "g" + Date.now().toString(36);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    const c = document.createElement("canvas"); c.width = img.naturalWidth / 2; c.height = img.naturalHeight / 2;
    c.getContext("2d").drawImage(img, col * c.width, row * c.height, c.width, c.height, 0, 0, c.width, c.height);
    assets.push({ id: `${batch}-${row * 2 + col + 1}`, batch, prompt, model, created: Date.now(), width: c.width, height: c.height, src: c.toDataURL("image/png"), origin: "generated", selected: false });
  }
  return assets;
}

function addLibraryAsset(asset) {
  const w = Math.min(doc.size.w, doc.size.h) * 0.46;
  addElement({ type: "image", x: 0, y: 0, w, h: w * asset.height / asset.width, rot: 0, opacity: 1, locked: false,
    props: { src: asset.src, fit: "contain", radius: 0, assetId: asset.id, prompt: asset.prompt } });
}
async function importLibraryFiles(files, onDone) {
  const accepted = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
  let imported = 0;
  for (const file of [...files].slice(0, 20)) {
    if (!accepted.includes(file.type) || file.size > 5 * 1024 * 1024) continue;
    const src = await new Promise((resolve, reject) => { const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file); });
    const dims = await new Promise((resolve, reject) => { const i=new Image();i.onload=()=>resolve([i.naturalWidth,i.naturalHeight]);i.onerror=reject;i.src=src; });
    await saveGeneratedAsset({ id:"i"+Date.now().toString(36)+Math.random().toString(36).slice(2,7), batch:null, prompt:file.name, model:null, created:Date.now(), width:dims[0], height:dims[1], src, origin:"imported", provenance:{ filename:file.name, license:"user-provided", source:null } });
    imported++;
  }
  onDone(imported);
}

/* ────────── document state ────────── */
const doc = {
  id: null,
  name: "Untitled design",
  size: { w: 1080, h: 1080 },
  pages: [{ id: uid(), bg: "#ffffff", elements: [], notes: "" }],
};
const ui = {
  zoom: 1,
  page: 0,               // current page index
  sel: [],               // selected element ids
  panel: "design",
  drawMode: null,        // null | {tool, color, width}
  editingText: null,     // element id being text-edited
  clipboard: null,
};

/* ────────── storage ────────── */
function loadProjects() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; } }
function saveProjects(list) { localStorage.setItem(STORE_KEY, JSON.stringify(list)); }

let saveTimer = null;
function autosave() {
  $("#saveState").classList.add("saving");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!doc.id) doc.id = "d" + Date.now().toString(36);
    const list = loadProjects().filter((p) => p.id !== doc.id);
    list.push({ id: doc.id, name: doc.name, size: doc.size, pages: doc.pages, updated: Date.now() });
    saveProjects(list.slice(-40));
    $("#saveState").classList.remove("saving");
  }, 400);
}

/* ────────── history ────────── */
const history = { stack: [], idx: -1 };
function commit() {
  history.stack = history.stack.slice(0, history.idx + 1);
  history.stack.push(deepClone({ pages: doc.pages, size: doc.size }));
  if (history.stack.length > 60) history.stack.shift();
  history.idx = history.stack.length - 1;
  updateHistoryButtons();
  autosave();
}
function restore(snap) {
  doc.pages = deepClone(snap.pages);
  doc.size = deepClone(snap.size);
  ui.sel = ui.sel.filter((id) => findEl(id));
  ui.page = clamp(ui.page, 0, doc.pages.length - 1);
  renderAll();
  autosave();
}
function undo() { if (history.idx > 0) { history.idx--; restore(history.stack[history.idx]); updateHistoryButtons(); } }
function redo() { if (history.idx < history.stack.length - 1) { history.idx++; restore(history.stack[history.idx]); updateHistoryButtons(); } }
function updateHistoryButtons() {
  $("#undoBtn").disabled = history.idx <= 0;
  $("#redoBtn").disabled = history.idx >= history.stack.length - 1;
}

/* ────────── boot from URL ────────── */
(function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get("id")) {
    const p = loadProjects().find((x) => x.id === q.get("id"));
    if (p) { doc.id = p.id; doc.name = p.name; doc.size = p.size; doc.pages = p.pages.map((pg) => ({ notes: "", ...pg })); }
  } else if (q.get("tmpl")) {
    const t = TEMPLATES.find((x) => x.name === q.get("tmpl"));
    if (t) {
      doc.name = t.name;
      doc.size = deepClone(t.size);
      doc.pages = t.pages.map((pg) => ({ id: uid(), bg: pg.bg, notes: "", elements: deepClone(pg.elements).map((e) => ({ ...e, id: uid() })) }));
    }
  } else if (q.get("w")) {
    doc.size = { w: +q.get("w") || 1080, h: +q.get("h") || 1080 };
    doc.name = q.get("name") ? `Untitled ${q.get("name")}` : "Untitled design";
  }
  $("#docTitle").value = doc.name;
  document.title = doc.name + " — Craftly";
})();

/* ────────── helpers ────────── */
function curPage() { return doc.pages[ui.page]; }
function findEl(id) {
  for (const pg of doc.pages) { const e = pg.elements.find((x) => x.id === id); if (e) return e; }
  return null;
}
function pageOf(id) { return doc.pages.find((pg) => pg.elements.some((x) => x.id === id)); }
function selEls() { return ui.sel.map(findEl).filter(Boolean); }
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  $("#toastHost").appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

/* ══════════════════════════ Rendering ══════════════════════════ */
const pagesHost = $("#pagesHost");

function renderAll() {
  pagesHost.innerHTML = "";
  doc.pages.forEach((pg, i) => pagesHost.appendChild(buildPageBlock(pg, i)));
  const add = document.createElement("button");
  add.className = "add-page-btn";
  add.style.width = doc.size.w * ui.zoom + "px";
  add.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg> Add page`;
  add.addEventListener("click", () => addPage());
  pagesHost.appendChild(add);
  updatePageInfo();
  renderOverlays();
  updateToolbar();
}

function buildPageBlock(pg, i) {
  const z = ui.zoom;
  const block = document.createElement("div");
  block.className = "page-block";
  block.dataset.page = i;

  const head = document.createElement("div");
  head.className = "page-head";
  head.innerHTML = `<span>Page ${i + 1}</span>`;
  const actions = document.createElement("div");
  actions.className = "page-head-actions";
  actions.append(
    pageActionBtn("Move up", "M12 19V5M5 12l7-7 7 7", () => movePage(i, -1), i === 0),
    pageActionBtn("Move down", "M12 5v14M19 12l-7 7-7-7", () => movePage(i, 1), i === doc.pages.length - 1),
    pageActionBtn("Duplicate page", "M8 8h12v12H8zM4 4h12v3H7v9H4z", () => duplicatePage(i)),
    pageActionBtn("Delete page", "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", () => deletePage(i), doc.pages.length === 1),
  );
  head.appendChild(actions);
  block.appendChild(head);

  const wrap = document.createElement("div");
  wrap.className = "page-wrap";
  wrap.style.cssText = `position:relative;width:${doc.size.w * z}px;height:${doc.size.h * z}px;`;

  const page = document.createElement("div");
  page.className = "page";
  page.dataset.page = i;
  page.style.cssText = `width:${doc.size.w}px;height:${doc.size.h}px;background:${pg.bg};transform:scale(${z});`;
  for (const el of pg.elements) page.appendChild(buildElNode(el));

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.dataset.page = i;
  overlay.style.cssText = "position:absolute;inset:0;pointer-events:none;";

  wrap.append(page, overlay);
  block.appendChild(wrap);
  attachPageEvents(page, i);
  return block;
}

function pageActionBtn(title, path, fn, disabled = false) {
  const b = document.createElement("button");
  b.title = title; b.disabled = disabled;
  b.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
  return b;
}

function buildElNode(el) {
  const n = document.createElement("div");
  n.className = "el" + (el.locked ? " locked" : "");
  n.dataset.id = el.id;
  positionElNode(n, el);
  n.appendChild(renderElementContent(el));
  return n;
}
function positionElNode(n, el) {
  n.style.cssText += `;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;transform:rotate(${el.rot || 0}deg);opacity:${el.opacity ?? 1};z-index:auto;`;
}
function refreshElNode(el) {
  const n = elNode(el.id);
  if (!n) return;
  n.className = "el" + (el.locked ? " locked" : "");
  n.style.left = el.x + "px"; n.style.top = el.y + "px";
  n.style.width = el.w + "px"; n.style.height = el.h + "px";
  n.style.transform = `rotate(${el.rot || 0}deg)`; n.style.opacity = el.opacity ?? 1;
  n.innerHTML = "";
  n.appendChild(renderElementContent(el));
  if (el.type === "text") syncTextHeight(el);
}
function elNode(id) { return pagesHost.querySelector(`.el[data-id="${id}"]`); }

function syncTextHeight(el) {
  const n = elNode(el.id); if (!n) return;
  const t = n.querySelector(".el-text"); if (!t) return;
  const h = Math.max(t.scrollHeight, el.props.size * (el.props.lineHeight || 1.25));
  if (Math.abs(h - el.h) > 1) { el.h = h; n.style.height = h + "px"; }
}

/* ────────── selection overlays ────────── */
function renderOverlays() {
  $$(".overlay", pagesHost).forEach((o) => (o.innerHTML = ""));
  const z = ui.zoom;
  const els = selEls();
  for (const el of els) {
    const pg = pageOf(el.id);
    const pi = doc.pages.indexOf(pg);
    const overlay = pagesHost.querySelector(`.overlay[data-page="${pi}"]`);
    if (!overlay) continue;
    const box = document.createElement("div");
    box.className = "sel-box";
    box.style.cssText = `left:${el.x * z}px;top:${el.y * z}px;width:${el.w * z}px;height:${el.h * z}px;transform:rotate(${el.rot || 0}deg);`;
    box.innerHTML = `<div class="sel-frame"></div>`;
    if (els.length === 1 && !el.locked && ui.editingText !== el.id) {
      addHandles(box, el);
      const dims = document.createElement("div");
      dims.className = "sel-dims";
      dims.style.top = "calc(100% + 26px)";
      dims.textContent = `${Math.round(el.w)} × ${Math.round(el.h)}`;
      dims.hidden = true;
      box.appendChild(dims);
    }
    if (el.locked) {
      const lock = document.createElement("div");
      lock.style.cssText = "position:absolute;top:-26px;right:0;background:#fff;border:1px solid var(--border);border-radius:6px;padding:2px 6px;font-size:11px;color:var(--ink-2);pointer-events:none;";
      lock.textContent = "🔒 Locked";
      box.appendChild(lock);
    }
    overlay.appendChild(box);
  }
}

const HANDLES = [
  { k: "nw", x: 0, y: 0, cur: "nwse-resize" }, { k: "ne", x: 1, y: 0, cur: "nesw-resize" },
  { k: "sw", x: 0, y: 1, cur: "nesw-resize" }, { k: "se", x: 1, y: 1, cur: "nwse-resize" },
  { k: "n", x: 0.5, y: 0, cur: "ns-resize", side: "h" }, { k: "s", x: 0.5, y: 1, cur: "ns-resize", side: "h" },
  { k: "w", x: 0, y: 0.5, cur: "ew-resize", side: "v" }, { k: "e", x: 1, y: 0.5, cur: "ew-resize", side: "v" },
];
function addHandles(box, el) {
  const isLine = el.type === "line";
  const isText = el.type === "text";
  for (const h of HANDLES) {
    if (isLine && !["w", "e"].includes(h.k)) continue;
    if (isText && ["n", "s"].includes(h.k)) continue;    // text height is content-driven
    const d = document.createElement("div");
    d.className = "handle" + (h.side ? ` side-${h.side}` : "");
    d.dataset.handle = h.k;
    d.style.cssText = `left:${h.x * 100}%;top:${h.y * 100}%;transform:translate(-50%,-50%);cursor:${h.cur};`;
    box.appendChild(d);
  }
  const rot = document.createElement("div");
  rot.className = "handle rot";
  rot.dataset.handle = "rot";
  rot.style.cssText = "left:50%;top:calc(100% + 24px);transform:translate(-50%,-50%);";
  rot.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v5h-5"/></svg>`;
  box.appendChild(rot);
}

/* guides */
function showGuides(pi, guides) {
  const overlay = pagesHost.querySelector(`.overlay[data-page="${pi}"]`);
  $$(".guide", overlay).forEach((g) => g.remove());
  const z = ui.zoom;
  for (const g of guides) {
    const d = document.createElement("div");
    d.className = "guide " + g.dir;
    if (g.dir === "v") d.style.left = g.at * z + "px"; else d.style.top = g.at * z + "px";
    overlay.appendChild(d);
  }
}

/* ══════════════════════════ Pointer interactions ══════════════════════════ */
function attachPageEvents(pageNode, pi) {
  pageNode.addEventListener("pointerdown", (e) => {
    ui.page = pi; updatePageInfo();
    if (ui.drawMode) return startDrawing(e, pageNode, pi);
    const elNode = e.target.closest(".el");
    if (!elNode) { setSelection([]); return; }
    const el = findEl(elNode.dataset.id);
    if (!el) return;
    if (ui.editingText === el.id) return;             // let the caret work
    if (el.locked) { setSelection([el.id]); return; }
    if (e.shiftKey) {
      setSelection(ui.sel.includes(el.id) ? ui.sel.filter((i) => i !== el.id) : [...ui.sel, el.id]);
    } else if (!ui.sel.includes(el.id)) {
      setSelection([el.id]);
    }
    exitTextEditing();
    startMove(e, pi);
  });

  pageNode.addEventListener("dblclick", (e) => {
    const n = e.target.closest(".el"); if (!n) return;
    const el = findEl(n.dataset.id);
    if (el?.type === "text" && !el.locked) enterTextEditing(el);
  });

  pageNode.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const n = e.target.closest(".el");
    if (n) { const el = findEl(n.dataset.id); if (!ui.sel.includes(el.id)) setSelection([el.id]); }
    openContextMenu(e.clientX, e.clientY, !!n);
  });
}

function setSelection(ids) {
  ui.sel = ids;
  if (ui.editingText && !ids.includes(ui.editingText)) exitTextEditing();
  renderOverlays();
  updateToolbar();
}

/* ────────── move / drag ────────── */
function startMove(e, pi) {
  const z = ui.zoom;
  const els = selEls().filter((x) => !x.locked);
  if (!els.length) return;
  const start = { x: e.clientX, y: e.clientY };
  const orig = els.map((el) => ({ el, x: el.x, y: el.y }));
  let moved = false;

  const onMove = (ev) => {
    let dx = (ev.clientX - start.x) / z, dy = (ev.clientY - start.y) / z;
    if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
    if (!moved) return;
    // snapping (single selection)
    const guides = [];
    if (els.length === 1) {
      const el = els[0], o = orig[0];
      const SNAP = 6 / z;
      const cx = o.x + dx + el.w / 2, cy = o.y + dy + el.h / 2;
      const targetsX = [{ at: doc.size.w / 2, to: doc.size.w / 2 - el.w / 2 }, { at: 0, to: 0, edge: true }, { at: doc.size.w, to: doc.size.w - el.w, edge: true }];
      const targetsY = [{ at: doc.size.h / 2, to: doc.size.h / 2 - el.h / 2 }, { at: 0, to: 0, edge: true }, { at: doc.size.h, to: doc.size.h - el.h, edge: true }];
      for (const t of targetsX) {
        const ref = t.edge ? (t.at === 0 ? o.x + dx : o.x + dx + el.w) : cx;
        if (Math.abs(ref - t.at) < SNAP) { dx = t.to - o.x; guides.push({ dir: "v", at: t.at }); break; }
      }
      for (const t of targetsY) {
        const ref = t.edge ? (t.at === 0 ? o.y + dy : o.y + dy + el.h) : cy;
        if (Math.abs(ref - t.at) < SNAP) { dy = t.to - o.y; guides.push({ dir: "h", at: t.at }); break; }
      }
    }
    for (const o of orig) {
      o.el.x = o.x + dx; o.el.y = o.y + dy;
      const n = elNode(o.el.id);
      n.style.left = o.el.x + "px"; n.style.top = o.el.y + "px";
    }
    showGuides(pi, guides);
    syncOverlayBoxes();
  };
  const onUp = () => {
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
    showGuides(pi, []);
    if (moved) commit();
  };
  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerup", onUp);
}

/* fast overlay sync during drags (single-selection detail preserved) */
function syncOverlayBoxes() {
  const z = ui.zoom;
  const els = selEls();
  $$(".sel-box", pagesHost).forEach((box, i) => {
    const el = els[i]; if (!el) return;
    box.style.left = el.x * z + "px"; box.style.top = el.y * z + "px";
    box.style.width = el.w * z + "px"; box.style.height = el.h * z + "px";
    box.style.transform = `rotate(${el.rot || 0}deg)`;
    const dims = box.querySelector(".sel-dims");
    if (dims) { dims.hidden = false; dims.textContent = `${Math.round(el.w)} × ${Math.round(el.h)}`; }
  });
}

/* ────────── resize & rotate (delegated from overlays) ────────── */
document.addEventListener("pointerdown", (e) => {
  const h = e.target.closest(".handle");
  if (!h) return;
  e.preventDefault(); e.stopPropagation();
  const el = selEls()[0]; if (!el) return;
  if (h.dataset.handle === "rot") return startRotate(e, el);
  startResize(e, el, h.dataset.handle);
});

function startResize(e, el, k) {
  const z = ui.zoom;
  const start = { x: e.clientX, y: e.clientY };
  const o = { x: el.x, y: el.y, w: el.w, h: el.h, size: el.props.size };
  const rad = ((el.rot || 0) * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const corner = ["nw", "ne", "sw", "se"].includes(k);
  const MIN = 12;

  const onMove = (ev) => {
    // pointer delta rotated into the element's local space
    const gdx = (ev.clientX - start.x) / z, gdy = (ev.clientY - start.y) / z;
    const dx = gdx * cos + gdy * sin;
    const dy = -gdx * sin + gdy * cos;
    let { x, y, w, h } = o;

    if (corner) {
      const sx = k.includes("w") ? -1 : 1;
      const sy = k.includes("n") ? -1 : 1;
      let dw = dx * sx, dh = dy * sy;
      const s = Math.max((o.w + dw) / o.w, (o.h + dh) / o.h);
      w = Math.max(MIN, o.w * s); h = Math.max(MIN, o.h * s);
      if (k.includes("w")) x = o.x + (o.w - w);
      if (k.includes("n")) y = o.y + (o.h - h);
      if (el.type === "text") {
        el.props.size = Math.max(6, o.size * (w / o.w));
      }
    } else {
      if (k === "e") w = Math.max(MIN, o.w + dx);
      if (k === "w") { w = Math.max(MIN, o.w - dx); x = o.x + (o.w - w); }
      if (k === "s") h = Math.max(MIN, o.h + dy);
      if (k === "n") { h = Math.max(MIN, o.h - dy); y = o.y + (o.h - h); }
    }
    el.x = x; el.y = y; el.w = w; el.h = h;
    refreshElNode(el);
    if (el.type === "text") { syncTextHeight(el); }
    syncOverlayBoxes();
  };
  const onUp = () => {
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
    renderOverlays(); updateToolbar(); commit();
  };
  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerup", onUp);
}

function startRotate(e, el) {
  const z = ui.zoom;
  const n = elNode(el.id);
  const r = n.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const onMove = (ev) => {
    let deg = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI - 90;
    deg = ((deg % 360) + 360) % 360;
    const snaps = [0, 45, 90, 135, 180, 225, 270, 315, 360];
    for (const s of snaps) if (Math.abs(deg - s) < 5) { deg = s % 360; break; }
    el.rot = Math.round(deg);
    n.style.transform = `rotate(${el.rot}deg)`;
    syncOverlayBoxes();
  };
  const onUp = () => {
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
    renderOverlays(); commit();
  };
  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerup", onUp);
}

/* ────────── text editing ────────── */
function enterTextEditing(el) {
  exitTextEditing();
  ui.editingText = el.id;
  const t = elNode(el.id)?.querySelector(".el-text");
  if (!t) return;
  t.contentEditable = "true";
  t.focus();
  document.execCommand?.("selectAll", false, null);
  const onInput = () => {
    el.props.text = t.innerText.replace(/\n$/, "");
    syncTextHeight(el); syncOverlayBoxes();
  };
  const onBlur = () => {
    t.removeEventListener("input", onInput);
    t.removeEventListener("blur", onBlur);
    if (ui.editingText === el.id) { ui.editingText = null; t.contentEditable = "false"; commit(); renderOverlays(); }
  };
  t.addEventListener("input", onInput);
  t.addEventListener("blur", onBlur);
  renderOverlays();
}
function exitTextEditing() {
  if (!ui.editingText) return;
  const t = elNode(ui.editingText)?.querySelector(".el-text");
  ui.editingText = null;
  if (t) { t.contentEditable = "false"; t.blur(); }
}

/* ══════════════════════════ Element ops ══════════════════════════ */
function addElement(el, opts = {}) {
  const pg = curPage();
  if (!opts.keepPos) {
    el.x = (doc.size.w - el.w) / 2;
    el.y = (doc.size.h - el.h) / 2;
  }
  el.id = uid();
  pg.elements.push(el);
  const pageNode = pagesHost.querySelector(`.page[data-page="${ui.page}"]`);
  pageNode.appendChild(buildElNode(el));
  if (el.type === "text") syncTextHeight(el);
  setSelection([el.id]);
  commit();
  return el;
}

function deleteSelection() {
  if (!ui.sel.length) return;
  for (const pg of doc.pages) pg.elements = pg.elements.filter((e) => !ui.sel.includes(e.id) || e.locked);
  setSelection([]);
  renderAll(); commit();
}

function duplicateSelection() {
  const copies = [];
  for (const el of selEls()) {
    const pg = pageOf(el.id);
    const c = deepClone(el); c.id = uid(); c.x += 24; c.y += 24;
    pg.elements.push(c); copies.push(c.id);
  }
  renderAll(); setSelection(copies); commit();
}

function reorderSelection(dir) {
  const el = selEls()[0]; if (!el) return;
  const pg = pageOf(el.id);
  const i = pg.elements.indexOf(el);
  const arr = pg.elements;
  arr.splice(i, 1);
  if (dir === "front") arr.push(el);
  else if (dir === "back") arr.unshift(el);
  else if (dir === "fwd") arr.splice(Math.min(arr.length, i + 1), 0, el);
  else arr.splice(Math.max(0, i - 1), 0, el);
  renderAll(); setSelection([el.id]); commit();
}

function alignSelection(how) {
  for (const el of selEls()) {
    if (how === "left") el.x = 0;
    if (how === "hcenter") el.x = (doc.size.w - el.w) / 2;
    if (how === "right") el.x = doc.size.w - el.w;
    if (how === "top") el.y = 0;
    if (how === "vcenter") el.y = (doc.size.h - el.h) / 2;
    if (how === "bottom") el.y = doc.size.h - el.h;
    refreshElNode(el);
  }
  renderOverlays(); commit();
}

function copySelection() { if (ui.sel.length) { ui.clipboard = deepClone(selEls()); toast("Copied"); } }
function pasteClipboard() {
  if (!ui.clipboard) return;
  const ids = [];
  for (const c of ui.clipboard) {
    const e = deepClone(c); e.id = uid(); e.x += 24; e.y += 24;
    curPage().elements.push(e); ids.push(e.id);
  }
  renderAll(); setSelection(ids); commit();
}

/* ══════════════════════════ Pages ══════════════════════════ */
function addPage(after = doc.pages.length - 1) {
  doc.pages.splice(after + 1, 0, { id: uid(), bg: "#ffffff", elements: [], notes: "" });
  ui.page = after + 1;
  renderAll(); commit();
}
function duplicatePage(i) {
  const c = deepClone(doc.pages[i]);
  c.id = uid(); c.elements.forEach((e) => (e.id = uid()));
  doc.pages.splice(i + 1, 0, c);
  ui.page = i + 1;
  renderAll(); commit();
}
function deletePage(i) {
  if (doc.pages.length === 1) return;
  doc.pages.splice(i, 1);
  ui.page = clamp(ui.page, 0, doc.pages.length - 1);
  setSelection([]);
  renderAll(); commit();
}
function movePage(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= doc.pages.length) return;
  [doc.pages[i], doc.pages[j]] = [doc.pages[j], doc.pages[i]];
  ui.page = j;
  renderAll(); commit();
}
function updatePageInfo() { $("#pageInfo").textContent = `Page ${ui.page + 1} / ${doc.pages.length}`; }

/* ══════════════════════════ Zoom ══════════════════════════ */
const workspace = $("#workspace");
function setZoom(z, silent) {
  ui.zoom = clamp(z, 0.1, 3);
  $("#zoomSlider").value = Math.round(ui.zoom * 100);
  $("#zoomLabel").textContent = Math.round(ui.zoom * 100) + "%";
  if (!silent) renderAll();
}
function fitZoom() {
  const availW = workspace.clientWidth - 120;
  const availH = workspace.clientHeight - 100;
  setZoom(Math.min(availW / doc.size.w, availH / doc.size.h, 2));
}
$("#zoomSlider").addEventListener("input", (e) => setZoom(e.target.value / 100));
$("#fitBtn").addEventListener("click", fitZoom);
$("#zoomLabel").addEventListener("click", fitZoom);
$("#fullscreenBtn").addEventListener("click", () => {
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
});

/* ══════════════════════════ Popovers ══════════════════════════ */
const popHost = $("#popoverHost");
function closePopovers() { popHost.innerHTML = ""; }
function popover(anchor, build, opts = {}) {
  closePopovers();
  const p = document.createElement("div");
  p.className = "popover" + (opts.dark ? " dark" : "");
  build(p);
  popHost.appendChild(p);
  const r = anchor.getBoundingClientRect();
  const pw = p.offsetWidth, ph = p.offsetHeight;
  let left = opts.alignRight ? r.right - pw : r.left;
  let top = r.bottom + 8;
  if (left + pw > innerWidth - 8) left = innerWidth - pw - 8;
  if (top + ph > innerHeight - 8) top = r.top - ph - 8;
  p.style.left = Math.max(8, left) + "px";
  p.style.top = Math.max(8, top) + "px";
  setTimeout(() => {
    const close = (e) => { if (!p.contains(e.target)) { closePopovers(); document.removeEventListener("pointerdown", close); } };
    document.addEventListener("pointerdown", close);
  });
  return p;
}

function colorPicker(anchor, current, onPick, { allowTransparent = false } = {}) {
  popover(anchor, (p) => {
    p.insertAdjacentHTML("beforeend", `<div class="pop-h">Document colors</div>`);
    const docColors = [...new Set(doc.pages.flatMap((pg) => [pg.bg, ...pg.elements.flatMap((e) => [e.props.fill, e.props.color, e.props.stroke])]).filter((c) => c && c !== "transparent"))].slice(0, 12);
    p.appendChild(swatchRow(docColors, current, onPick));
    p.insertAdjacentHTML("beforeend", `<div class="pop-h" style="margin-top:12px">Default colors</div>`);
    p.appendChild(swatchRow(PALETTE, current, onPick));
    if (allowTransparent) {
      const t = document.createElement("button");
      t.className = "pop-item"; t.textContent = "◻ Transparent / none";
      t.addEventListener("click", () => { onPick("transparent"); closePopovers(); });
      p.appendChild(t);
    }
    const row = document.createElement("div");
    row.className = "hex-row";
    const native = document.createElement("input");
    native.type = "color"; native.className = "native-color";
    native.value = /^#[0-9a-f]{6}$/i.test(current) ? current : "#8c52ff";
    native.addEventListener("input", () => { hex.value = native.value; onPick(native.value); });
    const hex = document.createElement("input");
    hex.type = "text"; hex.placeholder = "#hex"; hex.value = current || "";
    hex.addEventListener("change", () => { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex.value)) onPick(hex.value); });
    row.append(native, hex);
    p.appendChild(row);
  });
}
function swatchRow(colors, current, onPick) {
  const row = document.createElement("div");
  row.className = "swatch-row";
  for (const c of colors) {
    const s = document.createElement("button");
    s.className = "swatch" + (c === current ? " active" : "");
    s.style.background = c;
    s.title = c;
    s.addEventListener("click", () => { onPick(c); closePopovers(); });
    row.appendChild(s);
  }
  return row;
}

/* ══════════════════════════ Toolbar ══════════════════════════ */
const toolbar = $("#toolbar");
function tbBtn(html, title, fn, on = false) {
  const b = document.createElement("button");
  b.className = "tb-btn" + (on ? " on" : "");
  b.title = title; b.innerHTML = html;
  if (fn) b.addEventListener("click", (e) => fn(e.currentTarget));
  return b;
}
function tbSep() { const d = document.createElement("div"); d.className = "tb-sep"; return d; }
function applySel(fn) {
  for (const el of selEls()) fn(el);
  selEls().forEach(refreshElNode);
  renderOverlays(); updateToolbar(); commit();
}

function updateToolbar() {
  toolbar.innerHTML = "";
  const els = selEls();
  const el = els.length === 1 ? els[0] : null;

  if (!els.length) {
    toolbar.classList.add("hidden");
    toolbar.removeAttribute("data-kind");
    return;
  }

  toolbar.classList.remove("hidden");
  toolbar.dataset.kind = el?.type || "multiple";

  if (el?.type === "text") buildTextToolbar(el);
  else if (el?.type === "shape") buildShapeToolbar(el);
  else if (el?.type === "line") buildLineToolbar(el);
  else if (el?.type === "image") buildImageToolbar(el);
  else if (el?.type === "draw") buildDrawToolbar(el);
  else if (el?.type === "graphic") { /* graphics: common controls only */ }
  else if (els.length > 1) toolbar.insertAdjacentHTML("beforeend", `<span class="tb-hint">${els.length} elements selected</span>`);

  /* common right cluster */
  const right = document.createElement("div");
  right.className = "tb-right";
  right.appendChild(tbBtn("Position", "Arrange & align", (b) => positionPopover(b)));
  right.appendChild(tbBtn(
    `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3" opacity=".35"/><rect x="8" y="8" width="13" height="13" rx="3"/></svg>`,
    "Transparency", (b) => {
      popover(b, (p) => {
        p.insertAdjacentHTML("beforeend", `<div class="pop-h">Transparency</div>`);
        const row = document.createElement("div"); row.className = "pop-row";
        const slider = document.createElement("input");
        slider.type = "range"; slider.min = 0; slider.max = 100; slider.value = Math.round((el?.opacity ?? 1) * 100);
        const val = document.createElement("span"); val.className = "val"; val.textContent = slider.value;
        slider.addEventListener("input", () => {
          val.textContent = slider.value;
          for (const e of selEls()) { e.opacity = slider.value / 100; elNode(e.id).style.opacity = e.opacity; }
        });
        slider.addEventListener("change", () => commit());
        row.append(slider, val); p.appendChild(row);
      }, { alignRight: true });
    }));
  right.appendChild(tbBtn(
    el?.locked
      ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`
      : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/></svg>`,
    el?.locked ? "Unlock" : "Lock", () => applySel((e) => (e.locked = !e.locked)), el?.locked));
  right.appendChild(tbBtn(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>`,
    "Duplicate (Ctrl+D)", duplicateSelection));
  right.appendChild(tbBtn(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>`,
    "Delete (Del)", deleteSelection));
  toolbar.appendChild(right);
}

function buildTextToolbar(el) {
  const p = el.props;
  toolbar.appendChild(tbBtn(`<span style="font-family:'${p.font}'">${p.font}</span>`, "Font", (b) => {
    popover(b, (pop) => {
      for (const f of FONTS) {
        const it = document.createElement("button");
        it.className = "pop-item font-item" + (f === p.font ? " on" : "");
        it.style.fontFamily = `'${f}', sans-serif`;
        it.textContent = f;
        it.addEventListener("click", () => { applySel((e) => e.type === "text" && (e.props.font = f)); closePopovers(); });
        pop.appendChild(it);
      }
    });
  })).classList?.add?.("tb-font");
  toolbar.lastChild.classList.add("tb-font");

  const minus = tbBtn("−", "Decrease font size", () => stepSize(-1));
  const plus = tbBtn("+", "Increase font size", () => stepSize(1));
  const input = document.createElement("input");
  input.className = "tb-size-input";
  input.value = Math.round(p.size);
  input.addEventListener("change", () => {
    const v = clamp(+input.value || p.size, 6, 500);
    applySel((e) => e.type === "text" && (e.props.size = v));
  });
  function stepSize(d) {
    applySel((e) => { if (e.type === "text") e.props.size = clamp(Math.round(e.props.size) + d, 6, 500); });
  }
  toolbar.append(minus, input, plus, tbSep());

  toolbar.appendChild(tbBtn(`<span class="tb-swatch" style="background:${p.color}"></span>`, "Text color", (b) =>
    colorPicker(b, p.color, (c) => applySel((e) => e.type === "text" && (e.props.color = c)))));
  toolbar.appendChild(tbBtn("<b>B</b>", "Bold", () => applySel((e) => e.type === "text" && (e.props.weight = e.props.weight >= 700 ? 400 : 700)), p.weight >= 700));
  toolbar.appendChild(tbBtn("<i>I</i>", "Italic", () => applySel((e) => e.type === "text" && (e.props.italic = !e.props.italic)), p.italic));
  toolbar.appendChild(tbBtn("<u>U</u>", "Underline", () => applySel((e) => e.type === "text" && (e.props.underline = !e.props.underline)), p.underline));
  toolbar.appendChild(tbBtn("aA", "Uppercase", () => applySel((e) => e.type === "text" && (e.props.transform = e.props.transform === "uppercase" ? "none" : "uppercase")), p.transform === "uppercase"));

  const alignIcons = { left: "M4 6h16M4 12h10M4 18h14", center: "M4 6h16M7 12h10M5 18h14", right: "M4 6h16M10 12h10M6 18h14" };
  const order = ["left", "center", "right"];
  toolbar.appendChild(tbBtn(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="${alignIcons[p.align] || alignIcons.left}"/></svg>`,
    "Alignment", () => applySel((e) => { if (e.type === "text") e.props.align = order[(order.indexOf(e.props.align) + 1) % 3]; })));
  toolbar.appendChild(tbBtn(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="6" r="1.2" fill="currentColor"/><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="5" cy="18" r="1.2" fill="currentColor"/><path d="M9 6h11M9 12h11M9 18h11"/></svg>`,
    "Bulleted list", () => applySel((e) => { if (e.type === "text") e.props.list = e.props.list === "bullet" ? null : "bullet"; }), p.list === "bullet"));

  toolbar.appendChild(tbBtn("Spacing", "Letter & line spacing", (b) => {
    popover(b, (pop) => {
      pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Letter spacing</div>`);
      pop.appendChild(sliderRow(-5, 40, (p.spacing || 0) * 100, (v) => applySel((e) => e.type === "text" && (e.props.spacing = v / 100))));
      pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Line spacing</div>`);
      pop.appendChild(sliderRow(70, 300, (p.lineHeight || 1.25) * 100, (v) => applySel((e) => e.type === "text" && (e.props.lineHeight = v / 100))));
    });
  }));
  toolbar.appendChild(tbSep());
}
function sliderRow(min, max, value, onChange) {
  const row = document.createElement("div"); row.className = "pop-row";
  const s = document.createElement("input");
  s.type = "range"; s.min = min; s.max = max; s.value = value;
  const val = document.createElement("span"); val.className = "val"; val.textContent = Math.round(value);
  s.addEventListener("input", () => { val.textContent = s.value; onChange(+s.value); });
  row.append(s, val);
  return row;
}

function buildShapeToolbar(el) {
  const p = el.props;
  toolbar.appendChild(tbBtn(`<span class="tb-swatch" style="background:${p.fill}"></span> Fill`, "Fill color", (b) =>
    colorPicker(b, p.fill, (c) => applySel((e) => e.type === "shape" && (e.props.fill = c)), { allowTransparent: true })));
  toolbar.appendChild(tbBtn(`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/></svg> Border`, "Border", (b) => {
    popover(b, (pop) => {
      pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Border weight</div>`);
      pop.appendChild(sliderRow(0, 20, p.strokeW || 0, (v) => applySel((e) => {
        if (e.type !== "shape") return;
        e.props.strokeW = v;
        if (v && !e.props.stroke) e.props.stroke = "#111827";
      })));
      pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Border color</div>`);
      pop.appendChild(swatchRow(PALETTE.slice(0, 12), p.stroke, (c) => applySel((e) => e.type === "shape" && (e.props.stroke = c))));
    });
  }));
  if (p.kind === "rounded") {
    toolbar.appendChild(tbBtn("Corners", "Corner rounding", (b) => {
      popover(b, (pop) => {
        pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Corner rounding</div>`);
        pop.appendChild(sliderRow(0, 50, p.radius ?? 14, (v) => applySel((e) => e.type === "shape" && (e.props.radius = v))));
      });
    }));
  }
  toolbar.appendChild(tbSep());
}

function buildLineToolbar(el) {
  const p = el.props;
  toolbar.appendChild(tbBtn(`<span class="tb-swatch" style="background:${p.stroke}"></span> Color`, "Line color", (b) =>
    colorPicker(b, p.stroke, (c) => applySel((e) => e.type === "line" && (e.props.stroke = c)))));
  toolbar.appendChild(tbBtn("Weight", "Line weight", (b) => {
    popover(b, (pop) => {
      pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Line weight</div>`);
      pop.appendChild(sliderRow(1, 30, p.strokeW, (v) => applySel((e) => e.type === "line" && (e.props.strokeW = v))));
    });
  }));
  toolbar.appendChild(tbBtn("- - -", "Dashed", () => applySel((e) => e.type === "line" && (e.props.dash = !e.props.dash)), p.dash));
  toolbar.appendChild(tbBtn("→", "End arrow", () => applySel((e) => e.type === "line" && (e.props.endArrow = !e.props.endArrow)), p.endArrow));
  toolbar.appendChild(tbBtn("←", "Start arrow", () => applySel((e) => e.type === "line" && (e.props.startArrow = !e.props.startArrow)), p.startArrow));
  toolbar.appendChild(tbSep());
}

function buildImageToolbar(el) {
  const p = el.props;
  toolbar.appendChild(tbBtn("Edit image", "Enhance and adjust image", (b) => imageAdjustPopover(b, el)));
  toolbar.appendChild(tbBtn("Remove BG", "Remove similar background colors", () => removeImageBackground(el)));
  toolbar.appendChild(tbBtn(p.fit === "cover" ? "Fill" : "Fit", "Toggle crop mode", () =>
    applySel((e) => e.type === "image" && (e.props.fit = e.props.fit === "cover" ? "contain" : "cover")), false));
  toolbar.appendChild(tbBtn("Corners", "Corner rounding", (b) => {
    popover(b, (pop) => {
      pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Corner rounding</div>`);
      pop.appendChild(sliderRow(0, 200, p.radius || 0, (v) => applySel((e) => e.type === "image" && (e.props.radius = v))));
    });
  }));
  toolbar.appendChild(tbSep());
}

function imageAdjustPopover(anchor, el) {
  popover(anchor, (pop) => {
    pop.insertAdjacentHTML("beforeend", `<div class="pop-h">Image adjustments</div>`);
    const controls = [["Brightness",25,175,(el.props.brightness??1)*100,"brightness"],["Contrast",25,200,(el.props.contrast??1)*100,"contrast"],["Saturation",0,250,(el.props.saturation??1)*100,"saturation"],["Blur",0,20,el.props.blur||0,"blur"]];
    for (const [label,min,max,value,key] of controls) {
      pop.insertAdjacentHTML("beforeend", `<div class="pop-h" style="margin-top:10px">${label}</div>`);
      pop.appendChild(sliderRow(min,max,value,(v)=>applySel((e)=>e.type==="image"&&(e.props[key]=key==="blur"?v:v/100))));
    }
    const auto=document.createElement("button"); auto.className="pop-item professional-action"; auto.textContent="Auto enhance";
    auto.addEventListener("click",()=>applySel((e)=>{if(e.type==="image")Object.assign(e.props,{brightness:1.04,contrast:1.12,saturation:1.1});}));
    const reset=document.createElement("button"); reset.className="pop-item"; reset.textContent="Reset adjustments";
    reset.addEventListener("click",()=>applySel((e)=>{if(e.type==="image")Object.assign(e.props,{brightness:1,contrast:1,saturation:1,blur:0});}));
    pop.append(auto,reset);
  });
}

async function imageToCanvas(el) {
  const img=new Image(); img.crossOrigin="anonymous"; img.src=el.props.src;
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});
  const c=document.createElement("canvas"); c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext("2d").drawImage(img,0,0); return c;
}
let aiBgSession = null;
async function removeImageBackground(el) {
  if (window.rembgWeb && window.ort) {
    try {
      toast("AI background removal started — first run may take a moment");
      window.rembgWeb.rembgConfig.setBaseUrl(new URL("models", location.href).href);
      aiBgSession ||= await window.rembgWeb.newSession("u2netp");
      const source = await imageToCanvas(el);
      const result = await window.rembgWeb.remove(source, { session: aiBgSession, postProcessMask: true });
      el.props.src = await new Promise((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(result);
      });
      refreshElNode(el); commit(); toast("Background removed with local subject detection");
      return;
    } catch (err) {
      console.warn("AI background removal unavailable; using color fallback", err);
      document.body.dataset.bgEngineError = err?.message || String(err);
      toast("Using fast color-based fallback");
    }
  }
  try {
    toast("Removing background locally…"); const c=await imageToCanvas(el),ctx=c.getContext("2d"),im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
    const corners=[[0,0],[c.width-1,0],[0,c.height-1],[c.width-1,c.height-1]].map(([x,y])=>{const i=(y*c.width+x)*4;return[d[i],d[i+1],d[i+2]];});
    const bg=corners.reduce((a,v)=>a.map((n,i)=>n+v[i]/4),[0,0,0]),threshold=68;
    for(let i=0;i<d.length;i+=4){const dist=Math.hypot(d[i]-bg[0],d[i+1]-bg[1],d[i+2]-bg[2]);if(dist<threshold)d[i+3]=Math.round(255*dist/threshold);}
    ctx.putImageData(im,0,0);el.props.src=c.toDataURL("image/png");refreshElNode(el);commit();toast("Background removed with color detection");
  } catch { toast("This image cannot be processed in the browser"); }
}
async function splitImageLayers() {
  const el=selEls()[0];if(!el||el.type!=="image")return toast("Select one image first");
  try { const source=await imageToCanvas(el),sw=source.width/2,sh=source.height/2,ids=[],pg=pageOf(el.id),idx=pg.elements.indexOf(el);pg.elements.splice(idx,1);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){const c=document.createElement("canvas");c.width=Math.ceil(sw);c.height=Math.ceil(sh);c.getContext("2d").drawImage(source,col*sw,row*sh,sw,sh,0,0,c.width,c.height);const part={...deepClone(el),id:uid(),x:el.x+col*el.w/2,y:el.y+row*el.h/2,w:el.w/2,h:el.h/2,props:{...el.props,src:c.toDataURL("image/png")}};pg.elements.push(part);ids.push(part.id);}
    renderAll();setSelection(ids);commit();toast("Image split into 4 editable layers");
  } catch { toast("This image cannot be split in the browser"); }
}
function applyMockup(kind="phone") {
  const el=selEls()[0];if(!el||el.type!=="image")return toast("Select one image first");const pg=pageOf(el.id),s=Math.min(doc.size.w,doc.size.h),phone=kind==="phone";
  el.x=doc.size.w/2-(phone?s*.2:s*.38);el.y=doc.size.h/2-(phone?s*.37:s*.25);el.w=phone?s*.4:s*.76;el.h=phone?s*.74:s*.48;el.props.radius=phone?28:8;
  const svg=phone?`<svg viewBox="0 0 100 180" preserveAspectRatio="none"><rect x="2" y="2" width="96" height="176" rx="14" fill="none" stroke="#16181d" stroke-width="7"/><rect x="37" y="7" width="26" height="5" rx="3" fill="#16181d"/></svg>`:`<svg viewBox="0 0 160 105" preserveAspectRatio="none"><rect x="3" y="3" width="154" height="92" rx="5" fill="none" stroke="#24272e" stroke-width="7"/><path d="M1 96h158l-14 8H15Z" fill="#aeb4c0"/></svg>`;
  const frame={id:uid(),type:"graphic",x:el.x-s*.015,y:el.y-s*.015,w:el.w+s*.03,h:el.h+s*.03,rot:0,opacity:1,locked:false,props:{svg}};pg.elements.push(frame);renderAll();setSelection([el.id,frame.id]);commit();toast(`${phone?"Phone":"Laptop"} mockup applied`);
}

function buildDrawToolbar(el) {
  const p = el.props;
  toolbar.appendChild(tbBtn(`<span class="tb-swatch" style="background:${p.stroke}"></span> Color`, "Stroke color", (b) =>
    colorPicker(b, p.stroke, (c) => applySel((e) => e.type === "draw" && (e.props.stroke = c)))));
  toolbar.appendChild(tbBtn("Weight", "Stroke weight", (b) => {
    popover(b, (pop) => {
      pop.appendChild(sliderRow(1, 40, p.strokeW, (v) => applySel((e) => e.type === "draw" && (e.props.strokeW = v))));
    });
  }));
  toolbar.appendChild(tbSep());
}

function positionPopover(anchor) {
  popover(anchor, (p) => {
    p.insertAdjacentHTML("beforeend", `<div class="pop-h">Layer</div>`);
    const layer = [["Bring to front", "front"], ["Bring forward", "fwd"], ["Send backward", "bwd"], ["Send to back", "back"]];
    for (const [label, k] of layer) {
      const b = document.createElement("button");
      b.className = "pop-item"; b.textContent = label;
      b.addEventListener("click", () => { reorderSelection(k); });
      p.appendChild(b);
    }
    p.insertAdjacentHTML("beforeend", `<div class="pop-h" style="margin-top:10px">Align to page</div>`);
    const aligns = [["Left", "left"], ["Center", "hcenter"], ["Right", "right"], ["Top", "top"], ["Middle", "vcenter"], ["Bottom", "bottom"]];
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;";
    for (const [label, k] of aligns) {
      const b = document.createElement("button");
      b.className = "pop-item"; b.style.justifyContent = "center"; b.textContent = label;
      b.addEventListener("click", () => alignSelection(k));
      grid.appendChild(b);
    }
    p.appendChild(grid);
  }, { alignRight: true });
}

/* ══════════════════════════ Context menu ══════════════════════════ */
const ctxMenu = $("#ctxMenu");
function openContextMenu(x, y, onElement) {
  ctxMenu.innerHTML = "";
  const items = onElement
    ? [
        ["Copy", "Ctrl+C", copySelection],
        ["Paste", "Ctrl+V", pasteClipboard, !ui.clipboard],
        ["Duplicate", "Ctrl+D", duplicateSelection],
        ["Delete", "Del", deleteSelection],
        null,
        ["Bring to front", "", () => reorderSelection("front")],
        ["Send to back", "", () => reorderSelection("back")],
        null,
        [selEls()[0]?.locked ? "Unlock" : "Lock", "", () => applySel((e) => (e.locked = !e.locked))],
      ]
    : [
        ["Paste", "Ctrl+V", pasteClipboard, !ui.clipboard],
        ["Add page", "", () => addPage(ui.page)],
        ["Duplicate page", "", () => duplicatePage(ui.page)],
      ];
  for (const it of items) {
    if (!it) { ctxMenu.insertAdjacentHTML("beforeend", `<div style="height:1px;background:var(--border);margin:5px 4px"></div>`); continue; }
    const [label, kbd, fn, disabled] = it;
    const b = document.createElement("button");
    b.className = "pop-item"; b.disabled = !!disabled;
    b.innerHTML = `${label}<span class="kbd">${kbd}</span>`;
    b.addEventListener("click", () => { ctxMenu.hidden = true; fn(); });
    ctxMenu.appendChild(b);
  }
  ctxMenu.hidden = false;
  ctxMenu.style.left = Math.min(x, innerWidth - 220) + "px";
  ctxMenu.style.top = Math.min(y, innerHeight - ctxMenu.offsetHeight - 10) + "px";
}
document.addEventListener("pointerdown", (e) => { if (!ctxMenu.contains(e.target)) ctxMenu.hidden = true; });

/* ══════════════════════════ Panels ══════════════════════════ */
const drawerInner = $("#drawerInner");
const rail = $("#rail");
rail.addEventListener("click", (e) => {
  const item = e.target.closest(".rail-item"); if (!item) return;
  $$(".rail-item", rail).forEach((x) => x.classList.toggle("active", x === item));
  ui.panel = item.dataset.panel;
  if (ui.panel !== "draw" && ui.drawMode) stopDrawMode();
  $("#drawer").classList.remove("collapsed");
  renderPanel();
});
$("#drawerCollapse").addEventListener("click", () => $("#drawer").classList.toggle("collapsed"));

function panSearch(placeholder, onInput) {
  const d = document.createElement("div");
  d.className = "pan-search";
  d.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg>`;
  const inp = document.createElement("input");
  inp.type = "search"; inp.placeholder = placeholder;
  inp.addEventListener("input", () => onInput(inp.value.trim().toLowerCase()));
  d.appendChild(inp);
  return d;
}
function panHead(text) {
  const h = document.createElement("div");
  h.className = "pan-h"; h.textContent = text;
  return h;
}

function renderPanel() {
  drawerInner.innerHTML = "";
  ({ design: panelDesign, elements: panelElements, text: panelText, brand: panelBrand,
     uploads: panelUploads, draw: panelDraw, backgrounds: panelBackgrounds, charts: panelCharts,
     projects: panelProjects, apps: panelApps }[ui.panel] || panelDesign)();
}

/* ── Design panel: templates ── */
function panelDesign(filter = "") {
  drawerInner.innerHTML = "";
  drawerInner.appendChild(panSearch("Search templates", (v) => panelDesign(v)));
  drawerInner.appendChild(panHead("Templates"));
  const list = document.createElement("div");
  list.className = "tmpl-list";
  const matches = TEMPLATES.filter((t) => (t.name + t.cat).toLowerCase().includes(filter));
  for (const t of matches) {
    const item = document.createElement("button");
    item.className = "tmpl-item";
    item.appendChild(renderPagePreview(t.pages[0], t.size, 132));
    item.insertAdjacentHTML("beforeend", `<div class="cap">${t.name}</div>`);
    item.addEventListener("click", () => applyTemplate(t));
    list.appendChild(item);
  }
  if (!matches.length) list.innerHTML = `<div class="empty-note">No templates match your search.</div>`;
  drawerInner.appendChild(list);
}
function applyTemplate(t) {
  const scaleX = doc.size.w / t.size.w, scaleY = doc.size.h / t.size.h;
  const s = Math.min(scaleX, scaleY);
  const pg = curPage();
  pg.bg = t.pages[0].bg;
  pg.elements = deepClone(t.pages[0].elements).map((e) => ({
    ...e, id: uid(),
    x: e.x * scaleX, y: e.y * scaleY, w: e.w * scaleX, h: e.h * scaleY,
    props: e.type === "text" ? { ...e.props, size: e.props.size * s } : e.props,
  }));
  renderAll(); commit();
  toast(`Applied “${t.name}” to page ${ui.page + 1}`);
}

/* ── Elements panel ── */
function panelElements(filter = "") {
  drawerInner.innerHTML = "";
  drawerInner.appendChild(panSearch("Search shapes, graphics, photos", (v) => panelElements(v)));
  if (!filter) renderElementGenerator();
  const match = (n) => n.toLowerCase().includes(filter);

  const lineDefs = [
    ["Line", {}], ["Dashed", { dash: true }], ["Arrow", { endArrow: true }], ["Double arrow", { endArrow: true, startArrow: true }],
  ];
  const shapes = ["rect", "rounded", "circle", "triangle", "diamond", "pentagon", "hexagon", "octagon", "star", "star4", "heart", "arrow-right", "arrow-left", "speech", "cross", "parallelogram", "trapezoid", "semicircle", "quarter", "chevron", "badge", "triangle-r"].filter(match.length ? (k) => match(k) : () => true);

  if (!filter || "lines".includes(filter) || lineDefs.some(([n]) => match(n))) {
    drawerInner.appendChild(panHead("Lines"));
    const g = document.createElement("div"); g.className = "shape-grid";
    for (const [name, o] of lineDefs) {
      const c = document.createElement("button");
      c.className = "shape-cell"; c.title = name;
      c.innerHTML = lineSvg({ stroke: "#cfd3dd", strokeW: 6, dash: o.dash, endArrow: o.endArrow, startArrow: o.startArrow, _mid: "pan" + name.replace(/\s/g, "") });
      c.addEventListener("click", () => addElement({
        type: "line", x: 0, y: 0, w: Math.min(500, doc.size.w * 0.4), h: 24, rot: 0, opacity: 1, locked: false,
        props: { stroke: "#111827", strokeW: 4, dash: !!o.dash, endArrow: !!o.endArrow, startArrow: !!o.startArrow },
      }));
      g.appendChild(c);
    }
    drawerInner.appendChild(g);
  }

  drawerInner.appendChild(panHead("Shapes & frames"));
  const sg = document.createElement("div"); sg.className = "shape-grid";
  for (const kind of shapes.filter((k) => !filter || match(k))) {
    const c = document.createElement("button");
    c.className = "shape-cell"; c.title = kind;
    c.innerHTML = shapeSvg({ kind, fill: "#cfd3dd" });
    c.addEventListener("click", () => {
      const base = Math.min(doc.size.w, doc.size.h) * 0.3;
      addElement({ type: "shape", x: 0, y: 0, w: base, h: base, rot: 0, opacity: 1, locked: false,
        props: { kind, fill: "#8c52ff", stroke: null, strokeW: 0, radius: 14 } });
    });
    sg.appendChild(c);
  }
  drawerInner.appendChild(sg);

  const gMatches = GRAPHICS.filter((g) => !filter || match(g.name));
  if (gMatches.length) {
    drawerInner.appendChild(panHead("Editable graphics"));
    const gg = document.createElement("div"); gg.className = "shape-grid";
    for (const g of gMatches) {
      const c = document.createElement("button");
      c.className = "shape-cell"; c.title = g.name;
      c.innerHTML = g.svg;
      c.addEventListener("click", () => {
        const base = Math.min(doc.size.w, doc.size.h) * 0.28;
        addElement({ type: "graphic", x: 0, y: 0, w: base, h: base, rot: 0, opacity: 1, locked: false, props: { svg: g.svg } });
      });
      gg.appendChild(c);
    }
    drawerInner.appendChild(gg);
  }

  const pMatches = PHOTOS.filter((p) => !filter || match(p.name));
  if (pMatches.length) {
    drawerInner.appendChild(panHead("Photos"));
    const pg = document.createElement("div"); pg.className = "photo-grid";
    for (const ph of pMatches) {
      const c = document.createElement("button");
      c.className = "photo-cell"; c.title = ph.name;
      c.innerHTML = `<img src="${ph.src}" alt="${ph.name}">`;
      c.addEventListener("click", () => {
        const w = Math.min(doc.size.w, doc.size.h) * 0.55;
        addElement({ type: "image", x: 0, y: 0, w, h: w * 0.75, rot: 0, opacity: 1, locked: false, props: { src: ph.src, fit: "cover", radius: 0 } });
      });
      pg.appendChild(c);
    }
    drawerInner.appendChild(pg);
  }
}

function renderElementGenerator() {
  const box = document.createElement("section"); box.className = "element-generator";
  box.innerHTML = `<div class="generator-heading"><span>Generate elements</span><small>4 coordinated options</small></div><div class="generator-input"><input maxlength="600" placeholder="e.g. minimal botanical icons"><button>Generate</button></div><div class="generator-status" aria-live="polite"></div><div class="generated-grid"></div>`;
  const input = $("input", box), button = $("button", box), status = $(".generator-status", box), grid = $(".generated-grid", box);
  const renderCards = (items, saved = false) => {
    grid.innerHTML = "";
    for (const asset of items) {
      const card = document.createElement("button"); card.className = "generated-card"; card.title = saved ? "Add saved element" : "Save and add element";
      card.innerHTML = `<img src="${asset.src}" alt="Generated option"><span>${saved ? "Use" : "Choose"}</span>`;
      card.addEventListener("click", async () => {
        if (!saved) { asset.selected = true; await saveGeneratedAsset(asset); status.textContent = "Saved to your element library"; }
        addLibraryAsset(asset);
      }); grid.appendChild(card);
    }
  };
  button.addEventListener("click", async () => {
    const prompt = input.value.trim(); if (prompt.length < 3) { status.textContent = "Describe what you want to generate"; return; }
    button.disabled = true; button.textContent = "Generating…"; status.textContent = "Creating one coordinated sheet, then cutting four options…"; grid.innerHTML = "";
    try {
      const response = await fetch("/api/generate-elements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Generation failed");
      generatedDrafts = await cutGeneratedSheet(data.sheet, prompt, data.model); renderCards(generatedDrafts); status.textContent = "Choose any option to save and add it";
    } catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; button.textContent = "Generate"; }
  });
  drawerInner.appendChild(box);
  const saved = document.createElement("section"); saved.className = "saved-elements"; saved.innerHTML = `<div class="pan-h"><span>Your asset library</span><button class="see-all import-asset">Import</button></div><input class="asset-file-input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" multiple hidden><div class="generated-grid"><small class="loading-assets">Loading…</small></div>`; drawerInner.appendChild(saved);
  const fileInput=$(".asset-file-input",saved);$(".import-asset",saved).addEventListener("click",()=>fileInput.click());fileInput.addEventListener("change",()=>importLibraryFiles(fileInput.files,(count)=>{toast(`${count} asset${count===1?"":"s"} imported`);if(ui.panel==="elements")panelElements();}));
  listGeneratedAssets().then((items) => {
    if (!saved.isConnected) return; const target = $(".generated-grid", saved); grid.removeAttribute("data-saved");
    if (!items.length) { target.innerHTML = `<div class="empty-note">Chosen generations will appear here across projects.</div>`; return; }
    target.innerHTML = ""; for (const asset of items.slice(0, 8)) { const card=document.createElement("button");card.className="generated-card";card.title="Add saved element";card.innerHTML=`<img src="${asset.src}" alt="${escapeHtml(asset.prompt)}"><span>Use</span>`;card.addEventListener("click",()=>addLibraryAsset(asset));target.appendChild(card); }
  }).catch(() => { if (saved.isConnected) $(".generated-grid", saved).innerHTML = `<div class="empty-note">Asset storage is unavailable in this browser.</div>`; });
}

/* ── Background library ── */
function panelBackgrounds(filter = "") {
  drawerInner.innerHTML = "";
  drawerInner.appendChild(panSearch("Search colors and gradients", (v) => panelBackgrounds(v)));
  const list = BACKGROUNDS.filter((b) => b.name.toLowerCase().includes(filter));
  drawerInner.appendChild(panHead("Background collection"));
  const grid = document.createElement("div"); grid.className = "background-grid";
  for (const bg of list) {
    const b = document.createElement("button"); b.className = "background-cell"; b.title = bg.name;
    b.innerHTML = `<span style="background:${bg.value}"></span><small>${bg.name}</small>`;
    b.addEventListener("click", () => { curPage().bg = bg.value; renderAll(); commit(); toast(`${bg.name} background applied`); });
    grid.appendChild(b);
  }
  drawerInner.appendChild(grid);
  drawerInner.appendChild(panHead("Photo backgrounds"));
  const photos = document.createElement("div"); photos.className = "photo-grid";
  for (const ph of PHOTOS) {
    const b = document.createElement("button"); b.className = "photo-cell"; b.title = ph.name;
    b.innerHTML = `<img src="${ph.src}" alt="${ph.name}">`;
    b.addEventListener("click", () => addElement({ type:"image", x:0, y:0, w:doc.size.w, h:doc.size.h, rot:0, opacity:1, locked:false, props:{src:ph.src,fit:"cover",radius:0} }));
    photos.appendChild(b);
  }
  drawerInner.appendChild(photos);
}

/* ── Data visualization library ── */
function panelCharts() {
  drawerInner.innerHTML = "";
  drawerInner.appendChild(panHead("Charts & data"));
  drawerInner.insertAdjacentHTML("beforeend", `<div class="empty-note">Add an editable chart, then recolor or resize each part directly on the canvas.</div>`);
  const cards = [
    ["▥", "Bar chart", "Compare categories", () => addChart("bar")],
    ["◔", "Donut chart", "Show composition", () => addChart("donut")],
    ["↗", "Line chart", "Show a trend", () => addChart("line")],
    ["42", "Stat card", "Highlight one metric", () => addChart("stat")],
  ];
  for (const [icon,name,desc,fn] of cards) {
    const b=document.createElement("button"); b.className="chart-card";
    b.innerHTML=`<span>${icon}</span><div><strong>${name}</strong><small>${desc}</small></div>`;
    b.addEventListener("click",fn); drawerInner.appendChild(b);
  }
}
function addChart(kind) {
  const s=Math.min(doc.size.w,doc.size.h), ids=[], colors=["#5271ff","#8c52ff","#0cc0df","#ff66c4","#ffc531"];
  const push=(e)=>{ e.id=uid(); curPage().elements.push(e); ids.push(e.id); };
  if(kind==="bar") [0.38,0.68,0.5,0.86,0.64].forEach((v,i)=>push({type:"shape",x:doc.size.w*.25+i*s*.105,y:doc.size.h*.68-v*s*.42,w:s*.07,h:v*s*.42,rot:0,opacity:1,locked:false,props:{kind:"rounded",fill:colors[i],stroke:null,strokeW:0,radius:12}}));
  else if(kind==="donut") {
    const svg=`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="32" fill="none" stroke="#edf0f7" stroke-width="18"/><circle cx="50" cy="50" r="32" fill="none" stroke="#5271ff" stroke-width="18" stroke-dasharray="105 201" transform="rotate(-90 50 50)"/><circle cx="50" cy="50" r="32" fill="none" stroke="#ff66c4" stroke-width="18" stroke-dasharray="55 201" stroke-dashoffset="-105" transform="rotate(-90 50 50)"/><text x="50" y="55" text-anchor="middle" font-family="Inter" font-size="14" font-weight="700">72%</text></svg>`;
    push({type:"graphic",x:doc.size.w/2-s*.22,y:doc.size.h/2-s*.22,w:s*.44,h:s*.44,rot:0,opacity:1,locked:false,props:{svg}});
  } else if(kind==="line") {
    const svg=`<svg viewBox="0 0 100 70"><path d="M5 58 25 42 43 49 62 20 78 29 95 8" fill="none" stroke="#5271ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 58 25 42 43 49 62 20 78 29 95 8V66H5Z" fill="#5271ff" opacity=".12"/><g fill="#fff" stroke="#5271ff" stroke-width="3"><circle cx="25" cy="42" r="4"/><circle cx="43" cy="49" r="4"/><circle cx="62" cy="20" r="4"/><circle cx="78" cy="29" r="4"/></g></svg>`;
    push({type:"graphic",x:doc.size.w*.2,y:doc.size.h*.3,w:doc.size.w*.6,h:doc.size.h*.4,rot:0,opacity:1,locked:false,props:{svg}});
  } else {
    const box={type:"shape",x:doc.size.w*.25,y:doc.size.h*.32,w:doc.size.w*.5,h:doc.size.h*.3,rot:0,opacity:1,locked:false,props:{kind:"rounded",fill:"#171d54",stroke:null,strokeW:0,radius:24}}; push(box);
    const t={type:"text",x:doc.size.w*.3,y:doc.size.h*.38,w:doc.size.w*.4,h:s*.15,rot:0,opacity:1,locked:false,props:{text:"42%",font:"Space Grotesk",size:s*.1,weight:700,italic:false,underline:false,align:"center",color:"#fff",spacing:0,lineHeight:1.1,transform:"none"}}; push(t);
  }
  renderAll(); setSelection(ids); commit(); toast(`${kind[0].toUpperCase()+kind.slice(1)} chart added`);
}

/* ── Text panel ── */
function panelText() {
  drawerInner.innerHTML = "";
  const big = document.createElement("button");
  big.className = "text-add-big";
  big.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg> Add a text box`;
  big.addEventListener("click", () => addText("Your paragraph text", 28, 400));
  drawerInner.appendChild(big);
  drawerInner.appendChild(panHead("Default text styles"));
  const presets = [
    ["Add a heading", 64, 700, "Poppins"],
    ["Add a subheading", 40, 600, "Poppins"],
    ["Add a little bit of body text", 24, 400, "Inter"],
  ];
  for (const [label, size, weight, font] of presets) {
    const b = document.createElement("button");
    b.className = "text-preset";
    b.style.cssText = `font-family:'${font}';font-size:${clamp(size / 2.4, 13, 26)}px;font-weight:${weight};`;
    b.textContent = label;
    b.addEventListener("click", () => addText(label, size, weight, font));
    drawerInner.appendChild(b);
  }
  drawerInner.appendChild(panHead("Font combinations"));
  const combos = [
    { top: ["BOLD MOVES", "Archivo Black", 46, 400, 0.05], sub: ["make them daily", "Caveat", 30, 500, 0] },
    { top: ["Elegance", "Playfair Display", 48, 700, 0], sub: ["IS AN ATTITUDE", "Montserrat", 18, 600, 0.35] },
    { top: ["FRESH DROP", "Bebas Neue", 52, 400, 0.06], sub: ["new arrivals weekly", "Space Grotesk", 20, 500, 0.05] },
  ];
  for (const c of combos) {
    const b = document.createElement("button");
    b.className = "text-preset";
    b.innerHTML = `<div style="font-family:'${c.top[1]}';font-size:22px;font-weight:${c.top[3]};letter-spacing:${c.top[4]}em">${c.top[0]}</div><div style="font-family:'${c.sub[1]}';font-size:15px;font-weight:${c.sub[3]};letter-spacing:${c.sub[4]}em;opacity:.8">${c.sub[0]}</div>`;
    b.addEventListener("click", () => {
      const s = doc.size.w / 1080;
      const e1 = addText(c.top[0], c.top[2] * 2 * s, c.top[3], c.top[1], c.top[4]);
      const e2 = addText(c.sub[0], c.sub[2] * 2 * s, c.sub[3], c.sub[1], c.sub[4]);
      e2.y = e1.y + e1.h + 8; refreshElNode(e2);
      setSelection([e1.id, e2.id]); commit();
    });
    drawerInner.appendChild(b);
  }
}
function addText(text, size, weight = 400, font = "Poppins", spacing = 0) {
  const scale = doc.size.w / 1080;
  size = Math.round(size * Math.max(0.5, scale));
  const w = clamp(text.length * size * 0.62, size * 2, doc.size.w * 0.85);
  const el = addElement({
    type: "text", x: 0, y: 0, w, h: size * 1.4, rot: 0, opacity: 1, locked: false,
    props: { text, font, size, weight, italic: false, underline: false, align: "center", color: "#111827", spacing, lineHeight: 1.25, transform: "none", list: null },
  });
  syncTextHeight(el);
  renderOverlays();
  return el;
}

/* ── Brand panel ── */
const BRAND = {
  colors: ["#171d54", "#5271ff", "#0cc0df", "#ffde59", "#ff66c4", "#ffffff"],
  fonts: [["Space Grotesk", "Headlines"], ["Inter", "Body copy"]],
};
function panelBrand() {
  drawerInner.innerHTML = "";
  drawerInner.appendChild(panHead("Brand Kit"));
  drawerInner.insertAdjacentHTML("beforeend", `<div class="empty-note">Your brand's colors and fonts. Click a color to apply it to the selected element (or the page background).</div>`);
  drawerInner.appendChild(panHead("Brand colors"));
  const row = document.createElement("div"); row.className = "swatch-row";
  for (const c of BRAND.colors) {
    const s = document.createElement("button");
    s.className = "swatch"; s.style.background = c; s.title = c;
    s.addEventListener("click", () => {
      const els = selEls();
      if (!els.length) { curPage().bg = c; renderAll(); commit(); return; }
      applySel((e) => {
        if (e.type === "text") e.props.color = c;
        else if (e.type === "shape") e.props.fill = c;
        else if (e.type === "line" || e.type === "draw") e.props.stroke = c;
      });
    });
    row.appendChild(s);
  }
  drawerInner.appendChild(row);
  drawerInner.appendChild(panHead("Brand fonts"));
  for (const [f, role] of BRAND.fonts) {
    const b = document.createElement("button");
    b.className = "text-preset";
    b.innerHTML = `<div style="font-family:'${f}';font-size:20px;font-weight:600">${f}</div><div style="font-size:12px;opacity:.7">${role} — click to apply to selected text</div>`;
    b.addEventListener("click", () => applySel((e) => e.type === "text" && (e.props.font = f)));
    drawerInner.appendChild(b);
  }
  drawerInner.appendChild(panHead("Logo"));
  const logo = document.createElement("button");
  logo.className = "text-preset";
  logo.textContent = "Add brand wordmark";
  logo.addEventListener("click", () => addText("your brand", 72, 700, "Space Grotesk"));
  drawerInner.appendChild(logo);
}

/* ── Uploads panel ── */
const uploads = [];
function panelUploads() {
  drawerInner.innerHTML = "";
  const btn = document.createElement("button");
  btn.className = "upload-btn"; btn.textContent = "Upload files";
  const fileInput = document.createElement("input");
  fileInput.type = "file"; fileInput.accept = "image/*"; fileInput.multiple = true; fileInput.hidden = true;
  btn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => ingestFiles(fileInput.files));
  drawerInner.append(btn, fileInput);

  const drop = document.createElement("div");
  drop.className = "upload-drop";
  drop.textContent = "…or drag & drop images here";
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); ingestFiles(e.dataTransfer.files); });
  drawerInner.appendChild(drop);

  if (uploads.length) {
    drawerInner.appendChild(panHead("Your uploads"));
    const g = document.createElement("div"); g.className = "photo-grid";
    for (const u of uploads) {
      const c = document.createElement("button");
      c.className = "photo-cell";
      c.innerHTML = `<img src="${u.src}" alt="upload">`;
      c.addEventListener("click", () => {
        const w = Math.min(doc.size.w, doc.size.h) * 0.55;
        addElement({ type: "image", x: 0, y: 0, w, h: w / u.ratio, rot: 0, opacity: 1, locked: false, props: { src: u.src, fit: "cover", radius: 0 } });
      });
      g.appendChild(c);
    }
    drawerInner.appendChild(g);
  } else {
    drawerInner.insertAdjacentHTML("beforeend", `<div class="empty-note">Images you upload stay in your browser — nothing is sent anywhere. They're embedded into the design when you use them.</div>`);
  }
}
function ingestFiles(files) {
  for (const f of files) {
    if (!f.type.startsWith("image/")) continue;
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => { uploads.unshift({ src: rd.result, ratio: img.width / img.height }); if (ui.panel === "uploads") panelUploads(); };
      img.src = rd.result;
    };
    rd.readAsDataURL(f);
  }
}

/* ── Draw panel ── */
function panelDraw() {
  drawerInner.innerHTML = "";
  const conf = ui.drawMode || { tool: "pen", color: "#111827", width: 5 };
  drawerInner.appendChild(panHead("Drawing tools"));
  const tools = document.createElement("div"); tools.className = "draw-tools";
  for (const [t, icon, label] of [["pen", "✒️", "Pen"], ["marker", "🖊️", "Marker"], ["highlighter", "🖍️", "Highlighter"]]) {
    const b = document.createElement("button");
    b.className = "draw-tool" + (ui.drawMode?.tool === t ? " active" : "");
    b.innerHTML = `<span style="font-size:20px">${icon}</span>${label}`;
    b.addEventListener("click", () => {
      if (ui.drawMode?.tool === t) return stopDrawMode();
      ui.drawMode = { ...conf, tool: t, width: t === "highlighter" ? 22 : t === "marker" ? 10 : 5 };
      $$(".page", pagesHost).forEach((p) => p.classList.add("drawing"));
      setSelection([]);
      panelDraw();
      toast("Draw on the page — click the tool again to stop");
    });
    tools.appendChild(b);
  }
  drawerInner.appendChild(tools);

  drawerInner.insertAdjacentHTML("beforeend", `<div class="pan-label"><span>Size</span><span>${conf.width}px</span></div>`);
  const size = document.createElement("input");
  size.type = "range"; size.min = 1; size.max = 40; size.value = conf.width; size.className = "pan-slider";
  size.addEventListener("input", () => { conf.width = +size.value; if (ui.drawMode) ui.drawMode.width = +size.value; panelDrawLabel(); });
  function panelDrawLabel() { drawerInner.querySelector(".pan-label span:last-child").textContent = conf.width + "px"; }
  drawerInner.appendChild(size);

  drawerInner.appendChild(panHead("Color"));
  const row = document.createElement("div"); row.className = "swatch-row";
  for (const c of PALETTE.slice(0, 18)) {
    const s = document.createElement("button");
    s.className = "swatch" + (conf.color === c ? " active" : "");
    s.style.background = c;
    s.addEventListener("click", () => { conf.color = c; if (ui.drawMode) ui.drawMode.color = c; panelDraw(); });
    row.appendChild(s);
  }
  drawerInner.appendChild(row);
  if (ui.drawMode) drawerInner.insertAdjacentHTML("beforeend", `<div class="empty-note" style="margin-top:14px">Drawing mode is ON — strokes become editable elements you can move, resize and recolor.</div>`);
}
function stopDrawMode() {
  ui.drawMode = null;
  $$(".page", pagesHost).forEach((p) => p.classList.remove("drawing"));
  if (ui.panel === "draw") panelDraw();
}

function startDrawing(e, pageNode, pi) {
  const z = ui.zoom;
  const rect = pageNode.getBoundingClientRect();
  const mode = ui.drawMode;
  const pts = [];
  const svgNS = "http://www.w3.org/2000/svg";
  const tempSvg = document.createElementNS(svgNS, "svg");
  tempSvg.setAttribute("viewBox", `0 0 ${doc.size.w} ${doc.size.h}`);
  tempSvg.style.cssText = `position:absolute;inset:0;width:${doc.size.w}px;height:${doc.size.h}px;pointer-events:none;overflow:visible;`;
  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", mode.color);
  path.setAttribute("stroke-width", mode.width);
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  if (mode.tool === "highlighter") path.setAttribute("opacity", "0.45");
  tempSvg.appendChild(path);
  pageNode.appendChild(tempSvg);

  const toLocal = (ev) => ({ x: (ev.clientX - rect.left) / z, y: (ev.clientY - rect.top) / z });
  const p0 = toLocal(e); pts.push(p0);

  const onMove = (ev) => {
    const p = toLocal(ev);
    const last = pts[pts.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 2 / z) return;
    pts.push(p);
    path.setAttribute("d", ptsToPath(pts));
  };
  const onUp = () => {
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
    tempSvg.remove();
    if (pts.length < 2) return;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const pad = mode.width / 2 + 2;
    const minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad;
    const w = Math.max(...xs) - minX + pad, h = Math.max(...ys) - minY + pad;
    const local = pts.map((p) => ({ x: p.x - minX, y: p.y - minY }));
    ui.page = pi;
    const el = {
      type: "draw", x: minX, y: minY, w, h, rot: 0,
      opacity: mode.tool === "highlighter" ? 0.45 : 1, locked: false,
      props: { d: ptsToPath(local), stroke: mode.color, strokeW: mode.width },
    };
    el.id = uid();
    doc.pages[pi].elements.push(el);
    const pn = pagesHost.querySelector(`.page[data-page="${pi}"]`);
    pn.appendChild(buildElNode(el));
    commit();
  };
  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerup", onUp);
}
function ptsToPath(pts) {
  if (!pts.length) return "";
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

/* ── Projects panel ── */
function panelProjects() {
  drawerInner.innerHTML = "";
  drawerInner.appendChild(panHead("Your projects"));
  const list = loadProjects().sort((a, b) => b.updated - a.updated);
  if (!list.length) {
    drawerInner.insertAdjacentHTML("beforeend", `<div class="empty-note">No saved designs yet. Everything you make autosaves here.</div>`);
    return;
  }
  for (const p of list) {
    const row = document.createElement("button");
    row.className = "proj-row";
    const th = document.createElement("div");
    th.className = "proj-thumb";
    th.appendChild(renderPagePreview(p.pages[0], p.size, 64));
    const meta = document.createElement("div");
    meta.innerHTML = `<div class="proj-name">${escapeHtml(p.name)}</div><div class="proj-sub">${p.pages.length} page${p.pages.length > 1 ? "s" : ""} · ${p.size.w}×${p.size.h}</div>`;
    row.append(th, meta);
    row.addEventListener("click", () => { location.href = "editor.html?id=" + p.id; });
    drawerInner.appendChild(row);
  }
}

/* ── Apps panel ── */
function panelApps() {
  drawerInner.innerHTML = "";
  drawerInner.appendChild(panSearch("Search tools", (v) => {
    $$(".tool-card", drawerInner).forEach((b) => (b.hidden = !b.dataset.search.includes(v)));
  }));
  drawerInner.appendChild(panHead("Professional tools"));
  const apps = [
    { icon: "◐", name: "Enhance", desc: "Professional image adjustments", fn: () => { const e=selEls()[0]; e?.type==="image" ? imageAdjustPopover($('[data-panel="apps"]'),e) : toast("Select one image first"); } },
    { icon: "⌫", name: "Background remover", desc: "Remove a flat image background", fn: () => { const e=selEls()[0]; e?.type==="image" ? removeImageBackground(e) : toast("Select one image first"); } },
    { icon: "▦", name: "Split into layers", desc: "Create four editable image tiles", fn: splitImageLayers },
    { icon: "▣", name: "Phone mockup", desc: "Place image in a device frame", fn: () => applyMockup("phone") },
    { icon: "▰", name: "Laptop mockup", desc: "Place image in a laptop frame", fn: () => applyMockup("laptop") },
    { icon: "☻", name: "Emoji", desc: "Editable emoji stickers", fn: appEmoji },
    { icon: "▥", name: "Charts", desc: "Editable data graphics", fn: () => $('[data-panel="charts"]').click() },
    { icon: "17", name: "Date badge", desc: "Insert today's date", fn: appDate },
  ];
  const catalog=document.createElement("div"); catalog.className="tool-catalog"; drawerInner.appendChild(catalog);
  for (const a of apps) {
    const b = document.createElement("button");
    b.className = "tool-card"; b.dataset.search=(a.name+" "+a.desc).toLowerCase();
    b.innerHTML = `<span class="tool-icon">${a.icon}</span><div><strong>${a.name}</strong><small>${a.desc}</small></div>`;
    b.addEventListener("click", a.fn);
    catalog.appendChild(b);
  }
}
function appEmoji() {
  drawerInner.appendChild(panHead("Pick an emoji"));
  const g = document.createElement("div"); g.className = "shape-grid";
  for (const em of ["😀", "😍", "🥳", "🤩", "😎", "🔥", "✨", "🎉", "💯", "🚀", "🌈", "🌟", "💜", "🍕", "🎧", "📣"]) {
    const c = document.createElement("button");
    c.className = "shape-cell"; c.style.fontSize = "26px"; c.textContent = em;
    c.addEventListener("click", () => addText(em, 120, 400, "Inter"));
    g.appendChild(c);
  }
  drawerInner.appendChild(g);
}
function appChart() {
  const s = Math.min(doc.size.w, doc.size.h);
  const barW = s * 0.09, gap = barW * 0.5, baseY = 0.5 * s;
  const heights = [0.45, 0.7, 0.55, 0.9, 0.65];
  const colors = ["#5271ff", "#0cc0df", "#8c52ff", "#ff66c4", "#ffc531"];
  const ids = [];
  heights.forEach((hF, i) => {
    const h = hF * s * 0.45;
    const e = { type: "shape", x: doc.size.w / 2 - (barW + gap) * 2.5 + i * (barW + gap), y: baseY + s * 0.45 - h, w: barW, h,
      rot: 0, opacity: 1, locked: false, props: { kind: "rounded", fill: colors[i], stroke: null, strokeW: 0, radius: 10 } };
    e.id = uid(); curPage().elements.push(e); ids.push(e.id);
  });
  renderAll(); setSelection(ids); commit();
}
function appDate() {
  const d = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  addText(d.toUpperCase(), 36, 700, "Space Grotesk", 0.2);
}

/* ══════════════════════════ Top bar actions ══════════════════════════ */
$("#docTitle").addEventListener("change", (e) => {
  doc.name = e.target.value.trim() || "Untitled design";
  e.target.value = doc.name;
  document.title = doc.name + " — Craftly";
  autosave();
});
$("#undoBtn").addEventListener("click", undo);
$("#redoBtn").addEventListener("click", redo);

$("#fileBtn").addEventListener("click", (e) => {
  popover(e.currentTarget, (p) => {
    const items = [
      ["New design", () => (location.href = "editor.html?w=1080&h=1080")],
      ["Make a copy", () => {
        doc.id = null; doc.name += " (copy)";
        $("#docTitle").value = doc.name; autosave(); toast("Copy created — you're now editing it");
      }],
      ["Download", () => { closePopovers(); openSharePopover(); }],
      ["Delete design", () => {
        if (doc.id && confirm(`Delete “${doc.name}”? This can't be undone.`)) {
          saveProjects(loadProjects().filter((x) => x.id !== doc.id));
          location.href = "index.html";
        }
      }],
      ["Back to home", () => (location.href = "index.html")],
    ];
    for (const [label, fn] of items) {
      const b = document.createElement("button");
      b.className = "pop-item"; b.textContent = label;
      b.addEventListener("click", () => { closePopovers(); fn(); });
      p.appendChild(b);
    }
  });
});

$("#resizeBtn").addEventListener("click", (e) => {
  popover(e.currentTarget, (p) => {
    p.insertAdjacentHTML("beforeend", `<div class="pop-h">Resize design</div>`);
    for (const t of DESIGN_TYPES.slice(0, 8)) {
      const b = document.createElement("button");
      b.className = "pop-item";
      b.innerHTML = `${t.icon} ${t.name}<span class="kbd">${t.w}×${t.h}</span>`;
      b.addEventListener("click", () => { resizeDoc(t.w, t.h); closePopovers(); });
      p.appendChild(b);
    }
    const row = document.createElement("div");
    row.className = "hex-row";
    row.innerHTML = `<input type="text" id="rzW" placeholder="W" style="width:70px;flex:none"><input type="text" id="rzH" placeholder="H" style="width:70px;flex:none">`;
    const go = document.createElement("button");
    go.className = "pop-item"; go.style.cssText = "flex:1;justify-content:center;background:var(--accent-strong);color:#fff";
    go.textContent = "Resize";
    go.addEventListener("click", () => {
      const w = +row.querySelector("#rzW").value, h = +row.querySelector("#rzH").value;
      if (w >= 40 && h >= 40) { resizeDoc(w, h); closePopovers(); }
    });
    row.appendChild(go);
    p.appendChild(row);
  });
});
function resizeDoc(w, h) {
  const sx = w / doc.size.w, sy = h / doc.size.h, s = Math.min(sx, sy);
  doc.size = { w, h };
  for (const pg of doc.pages) for (const el of pg.elements) {
    el.x *= sx; el.y *= sy; el.w *= sx; el.h *= sy;
    if (el.type === "text") el.props.size *= s;
  }
  fitZoom(); renderAll(); commit();
  toast(`Resized to ${w} × ${h} px`);
}

/* notes */
$("#notesBtn").addEventListener("click", (e) => {
  popover(e.currentTarget, (p) => {
    p.insertAdjacentHTML("beforeend", `<div class="pop-h">Notes — page ${ui.page + 1}</div>`);
    const ta = document.createElement("textarea");
    ta.style.cssText = "width:260px;height:120px;border:1px solid var(--border);border-radius:8px;padding:8px;font:13px/1.5 Inter,sans-serif;resize:vertical;outline:none";
    ta.placeholder = "Add presenter notes for this page…";
    ta.value = curPage().notes || "";
    ta.addEventListener("input", () => { curPage().notes = ta.value; autosave(); });
    p.appendChild(ta);
  });
});

/* ══════════════════════════ Share / export ══════════════════════════ */
$("#shareBtn").addEventListener("click", openSharePopover);
function openSharePopover() {
  popover($("#shareBtn"), (p) => {
    p.insertAdjacentHTML("beforeend", `<div class="pop-h">Download</div>`);
    let fmt = "png", range = "current", scale = 1;
    const mkSeg = (opts, cur, onSet) => {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;gap:6px;margin:6px 0 10px;";
      for (const [v, label] of opts) {
        const b = document.createElement("button");
        b.className = "pop-item";
        b.style.cssText = "flex:1;justify-content:center;border:1px solid var(--border);";
        if (v === cur) b.style.cssText += "background:oklch(0.55 0.22 290 / 0.12);border-color:var(--select);color:var(--accent-strong);font-weight:600;";
        b.textContent = label;
        b.addEventListener("click", () => { onSet(v); });
        row.appendChild(b);
      }
      return row;
    };
    const rerender = () => { closePopovers(); openSharePopoverWith(fmt, range, scale); };
    p.appendChild(mkSeg([["png", "PNG"], ["jpg", "JPG"]], fmt, (v) => { fmt = v; rerender(); }));
    p.insertAdjacentHTML("beforeend", `<div class="pop-h">Pages</div>`);
    p.appendChild(mkSeg([["current", `Current (${ui.page + 1})`], ["all", `All (${doc.pages.length})`]], range, (v) => { range = v; rerender(); }));
    p.insertAdjacentHTML("beforeend", `<div class="pop-h">Size</div>`);
    p.appendChild(mkSeg([[1, "1×"], [2, "2×"]], scale, (v) => { scale = v; rerender(); }));
    const dl = document.createElement("button");
    dl.className = "pop-item";
    dl.style.cssText = "justify-content:center;background:var(--accent-strong);color:#fff;font-weight:600;margin-top:6px;";
    dl.textContent = "Download";
    dl.addEventListener("click", async () => { closePopovers(); await exportPages(fmt, range, scale); });
    p.appendChild(dl);
  }, { alignRight: true });

  // helper to reopen with preserved choices
  function openSharePopoverWith(f, r, s) {
    popover($("#shareBtn"), (p) => {
      p.insertAdjacentHTML("beforeend", `<div class="pop-h">Download</div>`);
      const mkSeg = (opts, cur, onSet) => {
        const row = document.createElement("div");
        row.style.cssText = "display:flex;gap:6px;margin:6px 0 10px;";
        for (const [v, label] of opts) {
          const b = document.createElement("button");
          b.className = "pop-item";
          b.style.cssText = "flex:1;justify-content:center;border:1px solid var(--border);";
          if (v === cur) b.style.cssText += "background:oklch(0.55 0.22 290 / 0.12);border-color:var(--select);color:var(--accent-strong);font-weight:600;";
          b.textContent = label;
          b.addEventListener("click", () => onSet(v));
          row.appendChild(b);
        }
        return row;
      };
      p.appendChild(mkSeg([["png", "PNG"], ["jpg", "JPG"]], f, (v) => { closePopovers(); openSharePopoverWith(v, r, s); }));
      p.insertAdjacentHTML("beforeend", `<div class="pop-h">Pages</div>`);
      p.appendChild(mkSeg([["current", `Current (${ui.page + 1})`], ["all", `All (${doc.pages.length})`]], r, (v) => { closePopovers(); openSharePopoverWith(f, v, s); }));
      p.insertAdjacentHTML("beforeend", `<div class="pop-h">Size</div>`);
      p.appendChild(mkSeg([[1, "1×"], [2, "2×"]], s, (v) => { closePopovers(); openSharePopoverWith(f, r, v); }));
      const dl = document.createElement("button");
      dl.className = "pop-item";
      dl.style.cssText = "justify-content:center;background:var(--accent-strong);color:#fff;font-weight:600;margin-top:6px;";
      dl.textContent = "Download";
      dl.addEventListener("click", async () => { closePopovers(); await exportPages(f, r, s); });
      p.appendChild(dl);
    }, { alignRight: true });
  }
}

async function exportPages(fmt, range, scale) {
  toast("Preparing your download…");
  const pages = range === "all" ? doc.pages : [curPage()];
  // make sure every font used is loaded at the right weights
  const loads = [];
  for (const pg of pages) for (const el of pg.elements) if (el.type === "text") {
    const p = el.props;
    loads.push(document.fonts.load(`${p.italic ? "italic " : ""}${p.weight || 400} ${Math.min(p.size, 100)}px '${p.font}'`));
  }
  try { await Promise.all(loads); } catch {}
  for (let i = 0; i < pages.length; i++) {
    const canvas = await renderPageToCanvas(pages[i], scale);
    const mime = fmt === "jpg" ? "image/jpeg" : "image/png";
    const url = canvas.toDataURL(mime, 0.92);
    const a = document.createElement("a");
    const pageNo = range === "all" ? `-page${doc.pages.indexOf(pages[i]) + 1}` : "";
    a.download = `${doc.name.replace(/[^\w\- ]+/g, "").trim() || "design"}${pageNo}.${fmt}`;
    a.href = url;
    a.click();
    if (pages.length > 1) await new Promise((r) => setTimeout(r, 350));
  }
  toast(`Downloaded ${pages.length} ${fmt.toUpperCase()} file${pages.length > 1 ? "s" : ""}`);
}

async function renderPageToCanvas(pg, scale = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = doc.size.w * scale;
  canvas.height = doc.size.h * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.fillStyle = canvasBackground(ctx, pg.bg);
  ctx.fillRect(0, 0, doc.size.w, doc.size.h);

  for (const el of pg.elements) {
    ctx.save();
    ctx.globalAlpha = el.opacity ?? 1;
    const cx = el.x + el.w / 2, cy = el.y + el.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate(((el.rot || 0) * Math.PI) / 180);
    ctx.translate(-el.w / 2, -el.h / 2);
    try { await drawElToCtx(ctx, el); } catch (err) { console.warn("export skip", el.type, err); }
    ctx.restore();
  }
  return canvas;
}

function canvasBackground(ctx, value) {
  if (!value || value === "transparent") return "#ffffff";
  if (!value.includes("gradient")) return value;
  const colors = value.match(/#[0-9a-fA-F]{3,8}/g) || [];
  if (value.startsWith("linear-gradient") && colors.length >= 2) {
    const g = ctx.createLinearGradient(0, 0, doc.size.w, doc.size.h);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  return colors[0] || "#ffffff";
}

async function drawElToCtx(ctx, el) {
  const p = el.props;
  if (el.type === "shape") {
    ctx.fillStyle = p.fill === "transparent" ? "rgba(0,0,0,0)" : p.fill;
    let path;
    if (p.kind === "rect" || p.kind === "rounded") {
      path = new Path2D();
      const r = p.kind === "rounded" ? ((p.radius ?? 14) / 100) * Math.min(el.w, el.h) : 0;
      path.roundRect(0, 0, el.w, el.h, r);
    } else if (p.kind === "circle") {
      path = new Path2D();
      path.ellipse(el.w / 2, el.h / 2, el.w / 2, el.h / 2, 0, 0, Math.PI * 2);
    } else {
      const raw = new Path2D(SHAPE_PATHS[p.kind] || SHAPE_PATHS.star);
      path = new Path2D();
      const m = new DOMMatrix().scale(el.w / 100, el.h / 100);
      path.addPath(raw, m);
    }
    if (p.fill !== "transparent") ctx.fill(path);
    if (p.stroke && p.strokeW) {
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = p.strokeW * ((el.w / 100 + el.h / 100) / 2);
      ctx.lineJoin = "round";
      ctx.stroke(path);
    }
  } else if (el.type === "line") {
    const y = el.h / 2, x1 = el.w * 0.02, x2 = el.w * 0.98;
    ctx.strokeStyle = p.stroke; ctx.lineWidth = p.strokeW; ctx.lineCap = "round";
    if (p.dash) ctx.setLineDash([p.strokeW * 2.5, p.strokeW * 2]);
    const ah = p.strokeW * 3;
    ctx.beginPath();
    ctx.moveTo(x1 + (p.startArrow ? ah * 0.8 : 0), y);
    ctx.lineTo(x2 - (p.endArrow ? ah * 0.8 : 0), y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = p.stroke;
    if (p.endArrow) { ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - ah, y - ah / 1.8); ctx.lineTo(x2 - ah, y + ah / 1.8); ctx.fill(); }
    if (p.startArrow) { ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 + ah, y - ah / 1.8); ctx.lineTo(x1 + ah, y + ah / 1.8); ctx.fill(); }
  } else if (el.type === "draw") {
    ctx.strokeStyle = p.stroke; ctx.lineWidth = p.strokeW;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.stroke(new Path2D(p.d));
  } else if (el.type === "graphic") {
    const img = await svgToImage(p.svg);
    ctx.drawImage(img, 0, 0, el.w, el.h);
  } else if (el.type === "image") {
    ctx.filter = `brightness(${p.brightness ?? 1}) contrast(${p.contrast ?? 1}) saturate(${p.saturation ?? 1}) blur(${p.blur || 0}px)`;
    const img = await loadImage(p.src);
    if (p.radius) {
      const rp = new Path2D();
      rp.roundRect(0, 0, el.w, el.h, Math.min(p.radius, el.w / 2, el.h / 2));
      ctx.clip(rp);
    }
    if ((p.fit || "cover") === "cover") {
      const s = Math.max(el.w / img.width, el.h / img.height);
      const sw = el.w / s, sh = el.h / s;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, el.w, el.h);
    } else {
      const s = Math.min(el.w / img.width, el.h / img.height);
      const dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, (el.w - dw) / 2, (el.h - dh) / 2, dw, dh);
    }
  } else if (el.type === "text") {
    drawTextToCtx(ctx, el);
  }
}

function drawTextToCtx(ctx, el) {
  const p = el.props;
  let text = p.text;
  if (p.transform === "uppercase") text = text.toUpperCase();
  ctx.font = `${p.italic ? "italic " : ""}${p.weight || 400} ${p.size}px '${p.font}', sans-serif`;
  ctx.fillStyle = p.color;
  ctx.textBaseline = "alphabetic";
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${(p.spacing || 0) * p.size}px`;
  const lh = p.size * (p.lineHeight || 1.25);
  const rawLines = text.split("\n").map((l) => (p.list === "bullet" && l ? "• " + l : l));
  const lines = [];
  for (const raw of rawLines) {
    const words = raw.split(" ");
    let line = "";
    for (const wd of words) {
      const trial = line ? line + " " + wd : wd;
      if (ctx.measureText(trial).width > el.w && line) { lines.push(line); line = wd; }
      else line = trial;
    }
    lines.push(line);
  }
  lines.forEach((line, i) => {
    const width = ctx.measureText(line).width;
    let x = 0;
    if (p.align === "center") x = (el.w - width) / 2;
    if (p.align === "right") x = el.w - width;
    const y = i * lh + lh / 2 + p.size * 0.36;
    ctx.fillText(line, x, y);
    if (p.underline) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, p.size / 16);
      ctx.beginPath();
      ctx.moveTo(x, y + p.size * 0.12);
      ctx.lineTo(x + width, y + p.size * 0.12);
      ctx.stroke();
    }
  });
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

function svgToImage(svg) {
  return new Promise((res, rej) => {
    const s = svg.includes("xmlns") ? svg : svg.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" `);
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = "data:image/svg+xml," + encodeURIComponent(s);
  });
}
function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

/* ══════════════════════════ Present mode ══════════════════════════ */
const presentOverlay = $("#presentOverlay");
let presIdx = 0;
$("#presentBtn").addEventListener("click", () => { presIdx = ui.page; showPresent(); });
function showPresent() {
  presentOverlay.hidden = false;
  const stage = $("#presentStage");
  stage.innerHTML = "";
  const fit = Math.min((innerWidth - 80) / doc.size.w, (innerHeight - 80) / doc.size.h);
  stage.appendChild(renderPagePreview(doc.pages[presIdx], doc.size, doc.size.w * fit));
  $("#presCounter").textContent = `${presIdx + 1} / ${doc.pages.length}`;
}
$("#presPrev").addEventListener("click", () => { presIdx = Math.max(0, presIdx - 1); showPresent(); });
$("#presNext").addEventListener("click", () => { presIdx = Math.min(doc.pages.length - 1, presIdx + 1); showPresent(); });
$("#presExit").addEventListener("click", () => (presentOverlay.hidden = true));

/* ══════════════════════════ Keyboard ══════════════════════════ */
document.addEventListener("keydown", (e) => {
  if (!presentOverlay.hidden) {
    if (e.key === "Escape") presentOverlay.hidden = true;
    if (e.key === "ArrowRight") $("#presNext").click();
    if (e.key === "ArrowLeft") $("#presPrev").click();
    return;
  }
  const typing = ui.editingText || ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); if (!typing) undo(); return; }
  if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) { e.preventDefault(); if (!typing) redo(); return; }
  if (typing) return;
  if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); duplicateSelection(); return; }
  if (mod && e.key.toLowerCase() === "c") { copySelection(); return; }
  if (mod && e.key.toLowerCase() === "v") { pasteClipboard(); return; }
  if (mod && e.key.toLowerCase() === "a") { e.preventDefault(); setSelection(curPage().elements.filter((x) => !x.locked).map((x) => x.id)); return; }
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); deleteSelection(); return; }
  if (e.key === "Escape") { setSelection([]); stopDrawMode(); closePopovers(); return; }
  if (e.key.startsWith("Arrow") && ui.sel.length) {
    e.preventDefault();
    const d = e.shiftKey ? 10 : 1;
    const dx = e.key === "ArrowLeft" ? -d : e.key === "ArrowRight" ? d : 0;
    const dy = e.key === "ArrowUp" ? -d : e.key === "ArrowDown" ? d : 0;
    for (const el of selEls()) { if (el.locked) continue; el.x += dx; el.y += dy; refreshElNode(el); }
    syncOverlayBoxes();
    clearTimeout(window.__nudgeT);
    window.__nudgeT = setTimeout(commit, 350);
  }
});

/* track current page on scroll */
workspace.addEventListener("scroll", () => {
  const blocks = $$(".page-block", pagesHost);
  const mid = workspace.getBoundingClientRect().top + workspace.clientHeight / 2;
  let best = 0, bestDist = Infinity;
  blocks.forEach((b, i) => {
    const r = b.getBoundingClientRect();
    const d = Math.abs((r.top + r.bottom) / 2 - mid);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  if (best !== ui.page) { ui.page = best; updatePageInfo(); }
});

/* ══════════════════════════ Init ══════════════════════════ */
renderPanel();
renderAll();
requestAnimationFrame(() => fitZoom());
window.addEventListener("load", () => { if (ui.zoom <= 0.11) fitZoom(); });
commit();
history.stack = [deepClone({ pages: doc.pages, size: doc.size })];
history.idx = 0;
updateHistoryButtons();
document.fonts?.ready?.then(() => {
  doc.pages.forEach((pg) => pg.elements.forEach((el) => { if (el.type === "text") syncTextHeight(el); }));
  renderOverlays();
});
