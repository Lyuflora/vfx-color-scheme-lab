const COLOR_BAR_LIBRARY_KEY = "vfx-reference-color-bars.v1";
const PENDING_COLOR_BAR_KEY = "vfx-reference-color-bars.pending-load.v1";

const libraryEls = {
  grid: document.querySelector("#colorBarLibrary"),
  count: document.querySelector("#libraryCount"),
  feedback: document.querySelector("#libraryFeedback")
};

const libraryState = {
  items: []
};

function setLibraryFeedback(message) {
  libraryEls.feedback.textContent = message;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  })[character]);
}

function createLibraryId() {
  return crypto.randomUUID ? crypto.randomUUID() : `bar-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function safeFileName(name) {
  return String(name || "reference-color-bar").trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "reference-color-bar";
}

function loadLibrary() {
  try {
    const stored = JSON.parse(localStorage.getItem(COLOR_BAR_LIBRARY_KEY) || "[]");
    libraryState.items = Array.isArray(stored) ? stored.filter(item => Array.isArray(item.colors) && item.colors.length) : [];
  } catch {
    libraryState.items = [];
    setLibraryFeedback("Saved color bars could not be read");
  }
}

function persistLibrary() {
  try {
    localStorage.setItem(COLOR_BAR_LIBRARY_KEY, JSON.stringify(libraryState.items));
    return true;
  } catch {
    setLibraryFeedback("Library storage is full; remove older bars and retry");
    return false;
  }
}

function renderLibrary() {
  libraryEls.count.textContent = libraryState.items.length;
  if (!libraryState.items.length) {
    libraryEls.grid.innerHTML = '<div class="library-empty">Saved color bars will appear here.</div>';
    return;
  }
  libraryEls.grid.innerHTML = libraryState.items.map(item => {
    const createdAt = new Date(item.createdAt);
    const date = Number.isNaN(createdAt.getTime())
      ? "Date unavailable"
      : createdAt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    const thumbnail = item.thumbnail?.startsWith("data:image/")
      ? `<img src="${item.thumbnail}" alt="">`
      : '<span class="library-thumb-empty">No source</span>';
    const segments = item.colors.map(color => `
      <span style="flex:0 0 ${Number(color.percentage) || 0}%; background:${color.hex}" title="${color.hex} · ${color.percentage}%"></span>
    `).join("");
    return `
      <article class="library-card" data-library-id="${item.id}">
        <div class="library-thumbnail">${thumbnail}</div>
        <div class="library-card-main">
          <div class="library-mini-bar">${segments}</div>
          <input class="library-name-input" type="text" maxlength="64" value="${escapeHtml(item.name || "Untitled Color Bar")}" aria-label="Saved color bar name">
          <span class="library-date">${date} · ${item.colors.length} colors</span>
        </div>
        <div class="library-card-actions">
          <button data-library-action="load" type="button" title="Load and edit" aria-label="Load and edit">↙</button>
          <button data-library-action="rename" type="button" title="Rename" aria-label="Rename">✎</button>
          <button data-library-action="duplicate" type="button" title="Duplicate" aria-label="Duplicate">⧉</button>
          <button data-library-action="copy" type="button" title="Copy palette" aria-label="Copy palette">⎘</button>
          <button data-library-action="export" type="button" title="Export PNG" aria-label="Export PNG">⇩</button>
          <button class="delete" data-library-action="delete" type="button" title="Delete" aria-label="Delete">×</button>
        </div>
      </article>
    `;
  }).join("");
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

function downloadColorBarPng(colors, name) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  let x = 0;
  colors.forEach((color, index) => {
    const width = index === colors.length - 1
      ? canvas.width - x
      : Math.round(canvas.width * color.percentage / 100);
    ctx.fillStyle = color.hex;
    ctx.fillRect(x, 0, width, canvas.height);
    x += width;
  });
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${safeFileName(name)}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function duplicateItem(item) {
  const duplicate = {
    ...item,
    id: createLibraryId(),
    name: `${item.name || "Untitled Color Bar"} Copy`,
    colors: item.colors.map(color => ({
      ...color,
      rgb: Array.isArray(color.rgb) ? [...color.rgb] : color.rgb,
      hsl: Array.isArray(color.hsl) ? [...color.hsl] : color.hsl
    })),
    createdAt: new Date().toISOString()
  };
  libraryState.items.unshift(duplicate);
  if (persistLibrary()) {
    renderLibrary();
    setLibraryFeedback(`${duplicate.name} created`);
  }
}

libraryEls.grid.addEventListener("input", event => {
  const input = event.target.closest(".library-name-input");
  const card = event.target.closest(".library-card");
  if (!input || !card || !input.value.trim()) return;
  const item = libraryState.items.find(entry => entry.id === card.dataset.libraryId);
  if (!item) return;
  item.name = input.value.trim();
  persistLibrary();
});

libraryEls.grid.addEventListener("change", event => {
  const input = event.target.closest(".library-name-input");
  const card = event.target.closest(".library-card");
  if (!input || !card) return;
  const item = libraryState.items.find(entry => entry.id === card.dataset.libraryId);
  if (!item) return;
  item.name = input.value.trim() || "Untitled Color Bar";
  input.value = item.name;
  persistLibrary();
  setLibraryFeedback(`${item.name} renamed`);
});

libraryEls.grid.addEventListener("click", async event => {
  const button = event.target.closest("[data-library-action]");
  const card = event.target.closest(".library-card");
  if (!button || !card) return;
  const item = libraryState.items.find(entry => entry.id === card.dataset.libraryId);
  if (!item) return;
  const action = button.dataset.libraryAction;
  if (action === "load") {
    localStorage.setItem(PENDING_COLOR_BAR_KEY, item.id);
    window.location.href = "index.html#reference-extractor";
  }
  if (action === "rename") {
    const input = card.querySelector(".library-name-input");
    input.focus();
    input.select();
  }
  if (action === "duplicate") duplicateItem(item);
  if (action === "copy") {
    await copyText(item.colors.map(color => `${color.hex} ${color.percentage}%`).join(", "));
    setLibraryFeedback(`${item.name} palette copied`);
  }
  if (action === "export") {
    downloadColorBarPng(item.colors, item.name);
    setLibraryFeedback(`${item.name} PNG export started`);
  }
  if (action === "delete" && button.dataset.confirming !== "true") {
    button.dataset.confirming = "true";
    button.classList.add("is-confirming");
    button.textContent = "!";
    button.title = "Click again to confirm delete";
    setLibraryFeedback(`Confirm delete for ${item.name}`);
    window.setTimeout(() => {
      if (!button.isConnected) return;
      button.dataset.confirming = "false";
      button.classList.remove("is-confirming");
      button.textContent = "×";
      button.title = "Delete";
    }, 3000);
    return;
  }
  if (action === "delete") {
    libraryState.items = libraryState.items.filter(entry => entry.id !== item.id);
    persistLibrary();
    renderLibrary();
    setLibraryFeedback(`${item.name} deleted`);
  }
});

loadLibrary();
renderLibrary();
