/* In-house PDF reader built on Mozilla pdf.js (vendored in vendor/pdfjs/).
   Documents come from documents.json and are served from this same origin. */
import * as pdfjsLib from "./vendor/pdfjs/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
const ASSETS = new URL("./vendor/pdfjs/", import.meta.url).href;

const desk = document.getElementById("desk");
const pagesEl = document.getElementById("pages");
const statusEl = document.getElementById("status");
const statusText = document.getElementById("status-text");
const titleEl = document.getElementById("doc-title");
const pageInput = document.getElementById("page-input");
const pageTotal = document.getElementById("page-total");
const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");
const zoomInBtn = document.getElementById("zoom-in");
const zoomOutBtn = document.getElementById("zoom-out");
const fitBtn = document.getElementById("fit-width");
const zoomLevel = document.getElementById("zoom-level");
const downloadLink = document.getElementById("download");

const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
const GAP = 14;
const MAX_SHEET = 880; // CSS px

const state = {
  pdf: null,
  doc: null,
  numPages: 0,
  base: [],        // [{w, h}] size of each page at scale 1 (CSS px per PDF pt)
  slots: [],       // placeholder elements, one per page
  rendered: new Map(), // pageNumber -> {canvas, scale, task}
  scale: 1,
  fitWidth: true,
  current: 1,
  observer: null,
};

function showStatus(html, isError) {
  statusEl.hidden = false;
  statusEl.classList.toggle("error", !!isError);
  statusText.innerHTML = html;
}

function hideStatus() { statusEl.hidden = true; }

async function loadManifest() {
  const r = await fetch("documents.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("documents.json: HTTP " + r.status);
  return (await r.json()).documents;
}

function pickDocument(docs) {
  const params = new URLSearchParams(location.search);
  const wanted = params.get("doc");
  if (!wanted) return docs.find((d) => d.latest) || docs[0];
  return docs.find((d) => d.id === wanted) ||
         docs.find((d) => d.file === wanted || d.file.endsWith("/" + wanted));
}

function availableWidth() {
  const cs = getComputedStyle(pagesEl);
  const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  return Math.max(120, desk.clientWidth - pad);
}

function fitScale() {
  const widest = state.base.reduce((m, b) => Math.max(m, b.w), 0) || 595;
  // Fill the desk on phones and tablets; on wide screens stop at MAX_SHEET so the
  // page stays a readable size with desk margins either side.
  return Math.min(availableWidth(), MAX_SHEET) / widest;
}

function layoutSlots() {
  state.slots.forEach((slot, i) => {
    const b = state.base[i];
    slot.style.width = Math.floor(b.w * state.scale) + "px";
    slot.style.height = Math.floor(b.h * state.scale) + "px";
  });
  zoomLevel.textContent = Math.round(state.scale * 100) + "%";
  fitBtn.setAttribute("aria-pressed", state.fitWidth ? "true" : "false");
}

function clearPage(n) {
  const r = state.rendered.get(n);
  if (!r) return;
  if (r.task) { try { r.task.cancel(); } catch (e) { /* ignore */ } }
  if (r.canvas) {
    r.canvas.width = 0; r.canvas.height = 0;
    r.canvas.remove();
  }
  state.slots[n - 1].classList.remove("rendered");
  state.rendered.delete(n);
}

async function renderPage(n) {
  const existing = state.rendered.get(n);
  if (existing && Math.abs(existing.scale - state.scale) < 0.001) return;
  clearPage(n);

  const slot = state.slots[n - 1];
  const canvas = document.createElement("canvas");
  const entry = { canvas, scale: state.scale, task: null };
  state.rendered.set(n, entry);

  try {
    const page = await state.pdf.getPage(n);
    if (state.rendered.get(n) !== entry) return;
    const viewport = page.getViewport({ scale: state.scale });
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    const ctx = canvas.getContext("2d", { alpha: false });
    entry.task = page.render({
      canvasContext: ctx,
      viewport,
      transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null,
    });
    await entry.task.promise;
    if (state.rendered.get(n) !== entry) return;
    slot.appendChild(canvas);
    slot.classList.add("rendered");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Page " + n + " of " + state.numPages);
  } catch (err) {
    if (err && err.name === "RenderingCancelledException") return;
    console.error("Render failed for page " + n, err);
  }
}

function setupObserver() {
  if (state.observer) state.observer.disconnect();
  state.observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const n = Number(e.target.dataset.page);
      if (e.isIntersecting) renderPage(n);
    }
  }, { root: desk, rootMargin: "150% 0px" });

  // Separate observer with no margin to release pages that are far away.
  const release = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const n = Number(e.target.dataset.page);
      if (!e.isIntersecting && Math.abs(n - state.current) > 3) clearPage(n);
    }
  }, { root: desk, rootMargin: "400% 0px" });

  state.slots.forEach((s) => { state.observer.observe(s); release.observe(s); });
}

function slotTop(n) {
  return state.slots[n - 1].offsetTop;
}

function goToPage(n, smooth) {
  n = Math.min(Math.max(1, n | 0), state.numPages);
  const top = slotTop(n) - GAP;
  desk.scrollTop = top;
  setCurrent(n);
}

function setCurrent(n) {
  state.current = n;
  if (document.activeElement !== pageInput) pageInput.value = String(n);
  prevBtn.disabled = n <= 1;
  nextBtn.disabled = n >= state.numPages;
}

let scrollTick = false;
function onScroll() {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(() => {
    scrollTick = false;
    const mid = desk.scrollTop + desk.clientHeight * 0.35;
    let n = 1;
    for (let i = 0; i < state.slots.length; i++) {
      if (state.slots[i].offsetTop <= mid) n = i + 1; else break;
    }
    if (desk.scrollTop + desk.clientHeight >= desk.scrollHeight - 2) n = state.numPages;
    if (n !== state.current) setCurrent(n);
  });
}

function setScale(newScale, keepFit) {
  const anchor = state.current;
  const slot = state.slots[anchor - 1];
  const frac = slot ? (desk.scrollTop - slot.offsetTop) / slot.offsetHeight : 0;
  state.scale = Math.min(Math.max(newScale, ZOOM_STEPS[0]), ZOOM_STEPS[ZOOM_STEPS.length - 1]);
  state.fitWidth = !!keepFit;
  layoutSlots();
  for (const n of Array.from(state.rendered.keys())) clearPage(n);
  if (slot) desk.scrollTop = slot.offsetTop + frac * slot.offsetHeight;
  // Re-render visible pages right away; the observer covers the rest.
  const viewTop = desk.scrollTop - desk.clientHeight;
  const viewBottom = desk.scrollTop + desk.clientHeight * 2;
  state.slots.forEach((s, i) => {
    if (s.offsetTop + s.offsetHeight >= viewTop && s.offsetTop <= viewBottom) renderPage(i + 1);
  });
}

function zoomBy(dir) {
  const s = state.scale;
  let next;
  if (dir > 0) next = ZOOM_STEPS.find((z) => z > s + 0.005);
  else next = ZOOM_STEPS.slice().reverse().find((z) => z < s - 0.005);
  if (next) setScale(next, false);
}

function fitWidth() { setScale(fitScale(), true); }

function wireControls() {
  prevBtn.addEventListener("click", () => goToPage(state.current - 1));
  nextBtn.addEventListener("click", () => goToPage(state.current + 1));
  zoomInBtn.addEventListener("click", () => zoomBy(1));
  zoomOutBtn.addEventListener("click", () => zoomBy(-1));
  fitBtn.addEventListener("click", fitWidth);
  pageInput.addEventListener("change", () => {
    const n = parseInt(pageInput.value, 10);
    if (Number.isFinite(n)) goToPage(n);
    pageInput.value = String(state.current);
  });
  pageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); pageInput.blur(); }
  });
  desk.addEventListener("scroll", onScroll, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    switch (e.key) {
      case "ArrowRight": case "ArrowDown": case "PageDown":
        e.preventDefault(); goToPage(state.current + 1); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp":
        e.preventDefault(); goToPage(state.current - 1); break;
      case "Home":
        e.preventDefault(); goToPage(1); break;
      case "End":
        e.preventDefault(); goToPage(state.numPages); break;
      case "+": case "=":
        e.preventDefault(); zoomBy(1); break;
      case "-": case "_":
        e.preventDefault(); zoomBy(-1); break;
      case "0":
        e.preventDefault(); fitWidth(); break;
    }
  });

  let resizeTimer = null;
  let lastWidth = desk.clientWidth;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (desk.clientWidth === lastWidth) return;
      lastWidth = desk.clientWidth;
      if (state.fitWidth) fitWidth();
    }, 150);
  });
}

async function main() {
  let docs;
  try {
    docs = await loadManifest();
  } catch (err) {
    showStatus("The document list could not be loaded. <a href=\"documents.html\">Back to documents</a>.", true);
    return;
  }
  const doc = pickDocument(docs);
  if (!doc) {
    titleEl.textContent = "Document not found";
    showStatus("<strong>That document is not in the list.</strong> Choose one from <a href=\"documents.html\">all documents</a>.", true);
    return;
  }
  state.doc = doc;
  titleEl.innerHTML = "";
  titleEl.append(doc.title);
  if (doc.latest) {
    const tag = document.createElement("span");
    tag.className = "latest";
    tag.textContent = "Latest";
    titleEl.append(" ", tag);
  }
  document.title = doc.title + " · PDF reader · RupeeClarity";
  downloadLink.href = doc.file;
  downloadLink.setAttribute("download", doc.file.split("/").pop());

  try {
    const task = pdfjsLib.getDocument({
      url: doc.file,
      wasmUrl: ASSETS + "wasm/",
      standardFontDataUrl: ASSETS + "standard_fonts/",
    });
    task.onProgress = ({ loaded, total }) => {
      if (total) statusText.textContent = "Loading document… " + Math.round((loaded / total) * 100) + "%";
    };
    state.pdf = await task.promise;
  } catch (err) {
    console.error(err);
    showStatus("<strong>This document could not be opened.</strong> You can <a href=\"" + doc.file + "\" download>download the PDF</a> instead, or go back to <a href=\"documents.html\">all documents</a>.", true);
    return;
  }

  state.numPages = state.pdf.numPages;
  pageTotal.textContent = "/ " + state.numPages;
  pageInput.max = String(state.numPages);

  for (let n = 1; n <= state.numPages; n++) {
    const page = await state.pdf.getPage(n);
    const vp = page.getViewport({ scale: 1 });
    state.base.push({ w: vp.width, h: vp.height });
    const slot = document.createElement("div");
    slot.className = "page";
    slot.dataset.page = String(n);
    const label = document.createElement("span");
    label.className = "page-label";
    label.textContent = n;
    slot.appendChild(label);
    pagesEl.appendChild(slot);
    state.slots.push(slot);
  }

  pagesEl.hidden = false;
  hideStatus();
  state.scale = fitScale();
  state.fitWidth = true;
  layoutSlots();
  setupObserver();
  wireControls();

  const params = new URLSearchParams(location.search);
  const startPage = parseInt(params.get("page") || (location.hash.match(/page=(\d+)/) || [])[1] || "1", 10);
  goToPage(Number.isFinite(startPage) ? startPage : 1);
  renderPage(state.current);
  document.body.dataset.ready = "true";
}

main();
