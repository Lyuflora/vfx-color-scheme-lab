const wheel = document.querySelector("#colorWheel");
const overlay = document.querySelector("#schemeOverlay");
const wctx = wheel.getContext("2d");
const octx = overlay.getContext("2d");
const state = {
  hue: 346,
  sat: 78,
  light: 56,
  scheme: "complementary",
  dragging: false,
  customPalette: null
};

const schemeInfo = {
  complementary: {
    title: "互补色",
    description: "色轮上互相正对着的颜色被称为互补色。互补色具有很高的对比度，适合作为重点色、能量边缘或魔法核心的对冲色。",
    offsets: [0, 180],
    labels: ["Key", "Edge"]
  },
  split: {
    title: "分裂互补",
    description: "保留互补色的冲突感，但把对侧颜色分成两支。适合需要高对比又不想画面过硬的技能特效。",
    offsets: [0, 150, 210],
    labels: ["Key", "Left Edge", "Right Edge"]
  },
  triadic: {
    title: "三色系",
    description: "三合一色彩和谐由色轮上距离相等的三种颜色组成。画面会明亮、有层次，适合元素混合和读图清晰的主技能。",
    offsets: [0, 120, 240],
    labels: ["Key", "Secondary", "Accent"]
  },
  tetradic: {
    title: "四色系",
    description: "四色色彩和谐由色轮上相隔60度的两组对比色形成。适合作为调色板起点，再用色度、色彩和色调进行微调。",
    offsets: [0, 60, 180, 240],
    labels: ["Key", "Warm Fill", "Cool Edge", "Shadow Note"]
  },
  analogous: {
    title: "类似色",
    description: "类似色通过选择相邻颜色创建。它适合做烟雾、火焰、能量拖尾和材质过渡，再配一个互补色作为焦点。",
    offsets: [-32, 0, 32],
    labels: ["Low", "Key", "High"]
  },
  neutral: {
    title: "中性色",
    description: "中性色与类似色接近，但间隔更短。它让体积、烟尘和环境光保持统一，同时用细微偏色制造真实的 VFX 层次。",
    offsets: [-16, 0, 16],
    labels: ["Cool Bias", "Key", "Warm Bias"]
  },
  monochrome: {
    title: "单色调",
    description: "单色调固定色相，通过明度和色度建立从核心到衰减的过渡。适合激光、护盾、UI 读条和同材质能量。",
    offsets: [0, 0, 0, 0, 0],
    labels: ["Core", "Glow", "Body", "Smoke", "Ash"]
  },
  shadows: {
    title: "阴影/高光 VFX Ramp",
    description: "为 VFX 制作从高光、主体、边缘光到烟尘阴影的色带。高光偏暖，阴影偏冷，可强化透明粒子和体积层次。",
    offsets: [-18, 0, 24, 180, 205],
    labels: ["Hot Core", "Body", "Glow", "Rim", "Volume"]
  }
};

const els = {
  sat: document.querySelector("#satRange"),
  light: document.querySelector("#lightRange"),
  scheme: document.querySelector("#schemeSelect"),
  mainSample: document.querySelector("#mainSample"),
  hexLabel: document.querySelector("#hexLabel"),
  rgbLabel: document.querySelector("#rgbLabel"),
  input: document.querySelector("#colorInput"),
  inputHelp: document.querySelector("#inputHelp"),
  swatches: document.querySelector("#swatches"),
  title: document.querySelector("#schemeTitle"),
  description: document.querySelector("#schemeDescription"),
  hexValue: document.querySelector("#hexValue"),
  rgbValue: document.querySelector("#rgbValue"),
  hslValue: document.querySelector("#hslValue"),
  cmykValue: document.querySelector("#cmykValue"),
  random: document.querySelector("#randomColor"),
  apply: document.querySelector("#applyInput"),
  export: document.querySelector("#exportPalette"),
  look: document.querySelector("#lookLabel"),
  preview: document.querySelector("#vfxPreview"),
  rendererStatus: document.querySelector("#rendererStatus"),
  roleList: document.querySelector("#roleList"),
  referenceUpload: document.querySelector("#referenceUpload"),
  pasteReference: document.querySelector("#pasteReference"),
  referenceCanvas: document.querySelector("#referenceCanvas"),
  referenceCanvasShell: document.querySelector("#referenceCanvasShell"),
  referenceEmpty: document.querySelector("#referenceEmpty"),
  sampleMarker: document.querySelector("#sampleMarker"),
  sampleReadout: document.querySelector("#sampleReadout"),
  extractorStatus: document.querySelector("#extractorStatus"),
  pickedColorList: document.querySelector("#pickedColorList"),
  pickedCount: document.querySelector("#pickedCount"),
  extractedColorBar: document.querySelector("#extractedColorBar"),
  barSummary: document.querySelector("#barSummary"),
  segmentEditor: document.querySelector("#segmentEditor"),
  segmentColorEdit: document.querySelector("#segmentColorEdit"),
  segmentHexEdit: document.querySelector("#segmentHexEdit"),
  segmentPercentageEdit: document.querySelector("#segmentPercentageEdit"),
  deleteSelectedSegment: document.querySelector("#deleteSelectedSegment"),
  screenEyedropper: document.querySelector("#screenEyedropper"),
  autoExtract: document.querySelector("#autoExtract"),
  autoExtractCount: document.querySelector("#autoExtractCount"),
  evenDistribute: document.querySelector("#evenDistribute"),
  normalizeBar: document.querySelector("#normalizeBar"),
  sortPickOrder: document.querySelector("#sortPickOrder"),
  sortBrightness: document.querySelector("#sortBrightness"),
  copyHexList: document.querySelector("#copyHexList"),
  clearPickedColors: document.querySelector("#clearPickedColors"),
  exportBarPng: document.querySelector("#exportBarPng"),
  useAsPalette: document.querySelector("#useAsPalette"),
  libraryBarName: document.querySelector("#libraryBarName"),
  saveBarToLibrary: document.querySelector("#saveBarToLibrary"),
  colorBarLibrary: document.querySelector("#colorBarLibrary"),
  libraryCount: document.querySelector("#libraryCount")
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function mod(n, m = 360) {
  return ((n % m) + m) % m;
}

function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const mm = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + mm) * 255), Math.round((g + mm) * 255), Math.round((b + mm) * 255)];
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return [Math.round(mod(h)), Math.round(s * 100), Math.round(l * 100)];
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

function rgbToCmyk(r, g, b) {
  if (r === 0 && g === 0 && b === 0) return [0, 0, 0, 100];
  const rr = r / 255, gg = g / 255, bb = b / 255;
  const k = 1 - Math.max(rr, gg, bb);
  const c = (1 - rr - k) / (1 - k);
  const m = (1 - gg - k) / (1 - k);
  const y = (1 - bb - k) / (1 - k);
  return [c, m, y, k].map(v => Math.round(v * 100));
}

function cmykToRgb(c, m, y, k) {
  return [
    Math.round(255 * (1 - c / 100) * (1 - k / 100)),
    Math.round(255 * (1 - m / 100) * (1 - k / 100)),
    Math.round(255 * (1 - y / 100) * (1 - k / 100))
  ];
}

function parseColor(text) {
  const value = text.trim();
  const hex = value.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split("").map(ch => ch + ch).join("");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const nums = value.match(/-?\d+(\.\d+)?/g)?.map(Number) || [];
  if (/^rgb/i.test(value) && nums.length >= 3) return nums.slice(0, 3).map(v => clamp(Math.round(v), 0, 255));
  if (/^hsl/i.test(value) && nums.length >= 3) return hslToRgb(mod(nums[0]), clamp(nums[1], 0, 100), clamp(nums[2], 0, 100));
  if (/^cmyk/i.test(value) && nums.length >= 4) return cmykToRgb(...nums.slice(0, 4).map(v => clamp(v, 0, 100)));
  return null;
}

function palette() {
  if (state.customPalette?.length) {
    return state.customPalette.map(color => ({ ...color, rgb: [...color.rgb] }));
  }
  const info = schemeInfo[state.scheme];
  return info.offsets.map((offset, i) => {
    let hue = mod(state.hue + offset);
    let sat = state.sat;
    let light = state.light;
    if (state.scheme === "monochrome") {
      sat = clamp(state.sat + [18, 7, 0, -25, -45][i], 8, 100);
      light = clamp([76, 64, state.light, 34, 22][i], 10, 88);
    }
    if (state.scheme === "shadows") {
      sat = clamp(state.sat + [12, 0, -8, -18, -35][i], 8, 100);
      light = clamp([72, state.light, 62, 42, 26][i], 10, 88);
    }
    if (state.scheme === "neutral") sat = clamp(state.sat - 18, 5, 100);
    const rgb = hslToRgb(hue, sat, light);
    return { hue, sat, light, rgb, hex: rgbToHex(...rgb), label: info.labels[i] || `Color ${i + 1}` };
  });
}

function drawWheel(ctx, size, selectedHue = state.hue, offsets = []) {
  const cx = size / 2;
  const cy = size / 2;
  const outer = size * .46;
  const inner = size * .25;
  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 360; i += 2) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outer, (i - 90) * Math.PI / 180, (i + 2 - 90) * Math.PI / 180);
    ctx.closePath();
    ctx.fillStyle = `hsl(${i}, 78%, 51%)`;
    ctx.fill();
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = "#191b20";
  ctx.fill();
  drawGeometry(ctx, cx, cy, inner, outer, selectedHue, offsets, size > 200);
}

function pointForHue(hue, radius, cx, cy) {
  const a = (hue - 90) * Math.PI / 180;
  return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
}

function drawGeometry(ctx, cx, cy, inner, outer, hue, offsets, large) {
  const radius = (inner + outer) / 2;
  const points = offsets.map(offset => pointForHue(mod(hue + offset), radius, cx, cy));
  if (points.length > 1) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (!["analogous", "neutral"].includes(state.scheme) || points.length > 3) ctx.closePath();
    ctx.lineWidth = large ? 14 : 6;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#33313b";
    ctx.stroke();
  }
  points.forEach(([x, y], i) => {
    const h = mod(hue + offsets[i]);
    ctx.beginPath();
    ctx.arc(x, y, large ? 22 : 9, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${h}, 78%, 51%)`;
    ctx.fill();
    ctx.lineWidth = large ? 10 : 4;
    ctx.strokeStyle = "#33313b";
    ctx.stroke();
  });
}

function drawMainWheel() {
  drawWheel(wctx, wheel.width, state.hue, []);
  octx.clearRect(0, 0, overlay.width, overlay.height);
  const info = schemeInfo[state.scheme];
  drawGeometry(octx, 260, 260, 130, 239, state.hue, info.offsets, true);
}

function drawMethodTiles() {
  document.querySelectorAll(".method-tile").forEach(tile => {
    const scheme = tile.dataset.scheme;
    const ctx = tile.querySelector("canvas").getContext("2d");
    const previous = state.scheme;
    state.scheme = scheme;
    drawWheel(ctx, 160, state.hue, schemeInfo[scheme].offsets);
    state.scheme = previous;
    tile.classList.toggle("is-active", scheme === state.scheme);
  });
}

function updateReadouts() {
  const rgb = hslToRgb(state.hue, state.sat, state.light);
  const hex = rgbToHex(...rgb);
  const cmyk = rgbToCmyk(...rgb);
  els.mainSample.style.background = hex;
  els.hexLabel.textContent = hex;
  els.rgbLabel.textContent = `RGB ${rgb.join(", ")}`;
  els.hexValue.textContent = hex;
  els.rgbValue.textContent = rgb.join(", ");
  els.hslValue.textContent = `${Math.round(state.hue)}, ${state.sat}%, ${state.light}%`;
  els.cmykValue.textContent = cmyk.join(", ");
  els.input.value = hex;
  els.look.textContent = state.light > 65 ? "Glow / Core / UI" : state.sat > 70 ? "Energy / Magic / FX" : "Smoke / Volume / Matte";
}

function updateSwatches() {
  const info = state.customPalette?.length ? {
    title: "参考图调色板",
    description: "从 Reference Color Bar Extractor 载入的自定义色带。颜色顺序和比例保留在提取器中，并同步驱动 VFX 预览角色。"
  } : schemeInfo[state.scheme];
  els.title.textContent = info.title;
  els.description.textContent = info.description;
  els.swatches.innerHTML = "";
  palette().forEach(color => {
    const swatch = document.createElement("button");
    swatch.className = "swatch";
    swatch.style.background = color.hex;
    swatch.innerHTML = `<div><strong>${color.hex}</strong><span>${color.label} · HSL ${Math.round(color.hue)}, ${color.sat}%, ${color.light}%</span></div>`;
    swatch.addEventListener("click", () => {
      state.hue = color.hue;
      state.sat = color.sat;
      state.light = color.light;
      state.customPalette = null;
      els.sat.value = state.sat;
      els.light.value = state.light;
      render();
    });
    els.swatches.appendChild(swatch);
  });
}

function render() {
  drawMainWheel();
  drawMethodTiles();
  updateReadouts();
  updateSwatches();
  updateVfxPreviewRoles();
}

function setHueFromEvent(event) {
  const rect = overlay.getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  state.hue = Math.round(mod(Math.atan2(y, x) * 180 / Math.PI + 90));
  state.customPalette = null;
  render();
}

overlay.addEventListener("pointerdown", event => {
  state.dragging = true;
  overlay.setPointerCapture(event.pointerId);
  setHueFromEvent(event);
});
overlay.addEventListener("pointermove", event => {
  if (state.dragging) setHueFromEvent(event);
});
overlay.addEventListener("pointerup", () => state.dragging = false);
overlay.addEventListener("pointercancel", () => state.dragging = false);

els.sat.addEventListener("input", () => {
  state.sat = Number(els.sat.value);
  state.customPalette = null;
  render();
});
els.light.addEventListener("input", () => {
  state.light = Number(els.light.value);
  state.customPalette = null;
  render();
});
els.scheme.addEventListener("change", () => {
  state.scheme = els.scheme.value;
  state.customPalette = null;
  render();
});
document.querySelectorAll(".method-tile").forEach(tile => {
  tile.addEventListener("click", () => {
    state.scheme = tile.dataset.scheme;
    state.customPalette = null;
    els.scheme.value = state.scheme;
    render();
  });
});

els.apply.addEventListener("click", () => {
  const rgb = parseColor(els.input.value);
  if (!rgb) {
    els.inputHelp.textContent = "无法识别颜色。请使用 Hex、RGB、HSL 或 CMYK 格式。";
    return;
  }
  const [h, s, l] = rgbToHsl(...rgb);
  state.hue = h;
  state.sat = s;
  state.light = l;
  state.customPalette = null;
  els.sat.value = s;
  els.light.value = l;
  els.inputHelp.textContent = "Color applied. Values are ready for reference.";
  render();
});
els.input.addEventListener("keydown", event => {
  if (event.key === "Enter") els.apply.click();
});

els.random.addEventListener("click", () => {
  state.hue = Math.floor(Math.random() * 360);
  state.sat = Math.floor(52 + Math.random() * 42);
  state.light = Math.floor(38 + Math.random() * 34);
  state.customPalette = null;
  els.sat.value = state.sat;
  els.light.value = state.light;
  render();
});

els.export.addEventListener("click", async () => {
  const text = palette().map(c => `${c.label}: ${c.hex}`).join("\n");
  await navigator.clipboard?.writeText(text);
  els.export.textContent = "Copied";
  window.setTimeout(() => els.export.textContent = "Copy Palette", 1200);
});

document.querySelectorAll(".readouts button").forEach(button => {
  button.addEventListener("click", async () => {
    await navigator.clipboard?.writeText(button.textContent);
  });
});

const extractorState = {
  uploadedImage: null,
  objectUrl: null,
  pickedColors: [],
  activeBarPreview: "manual",
  imageRect: { x: 0, y: 0, width: 0, height: 0 },
  nextId: 1,
  nextPickOrder: 1,
  sampling: false,
  lastSamplePoint: null,
  selectedColorId: null,
  draggedColorId: null,
  pointerDrag: null,
  suppressSegmentClick: false,
  activeLibraryId: null,
  library: []
};

const COLOR_BAR_LIBRARY_KEY = "vfx-reference-color-bars.v1";
const PENDING_COLOR_BAR_KEY = "vfx-reference-color-bars.pending-load.v1";

const referenceCtx = els.referenceCanvas?.getContext("2d", { willReadFrequently: true });

function roundTenth(value) {
  return Math.round(value * 10) / 10;
}

function setExtractorFeedback(message) {
  if (els.sampleReadout) els.sampleReadout.textContent = message;
}

function normalizePickedColors() {
  const colors = extractorState.pickedColors;
  if (!colors.length) return;
  const total = colors.reduce((sum, color) => sum + Math.max(0, Number(color.percentage) || 0), 0);
  if (total <= 0) {
    const even = 100 / colors.length;
    colors.forEach(color => { color.percentage = even; });
  } else {
    colors.forEach(color => { color.percentage = color.percentage / total * 100; });
  }
  let used = 0;
  colors.forEach((color, index) => {
    if (index === colors.length - 1) color.percentage = roundTenth(100 - used);
    else {
      color.percentage = roundTenth(color.percentage);
      used += color.percentage;
    }
  });
}

function distributePickedColorsEvenly() {
  const colors = extractorState.pickedColors;
  if (!colors.length) return;
  colors.forEach(color => { color.percentage = 100 / colors.length; });
  normalizePickedColors();
}

function setPickedPercentage(index, requested) {
  const colors = extractorState.pickedColors;
  if (!colors[index]) return;
  if (colors.length === 1) {
    colors[0].percentage = 100;
    renderExtractorBar();
    syncPercentageControls();
    return;
  }
  const minimum = .5;
  const maximum = 100 - minimum * (colors.length - 1);
  const target = roundTenth(clamp(Number(requested) || minimum, minimum, maximum));
  const others = colors.map((color, colorIndex) => ({ color, colorIndex })).filter(item => item.colorIndex !== index);
  const otherTotal = others.reduce((sum, item) => sum + Math.max(minimum, item.color.percentage), 0);
  const remaining = 100 - target;
  let used = 0;
  others.forEach((item, otherIndex) => {
    if (otherIndex === others.length - 1) item.color.percentage = roundTenth(remaining - used);
    else {
      item.color.percentage = roundTenth(Math.max(minimum, item.color.percentage) / otherTotal * remaining);
      used += item.color.percentage;
    }
  });
  colors[index].percentage = target;
  const sum = colors.reduce((total, color) => total + color.percentage, 0);
  const adjustmentTarget = others.reduce((best, item) => item.color.percentage > best.color.percentage ? item : best, others[0]);
  adjustmentTarget.color.percentage = roundTenth(adjustmentTarget.color.percentage + (100 - sum));
  renderExtractorBar();
  syncPercentageControls();
}

function makePickedColor(rgb, percentage = 0, pickOrder = extractorState.nextPickOrder++) {
  const cleanRgb = rgb.map(value => clamp(Math.round(value), 0, 255));
  const [h, s, l] = rgbToHsl(...cleanRgb);
  return {
    id: `picked-${extractorState.nextId++}`,
    hex: rgbToHex(...cleanRgb),
    rgb: cleanRgb,
    hsl: [h, s, l],
    percentage,
    order: pickOrder
  };
}

function addPickedColor(rgb, options = {}) {
  const colors = extractorState.pickedColors;
  const hex = rgbToHex(...rgb.map(value => clamp(Math.round(value), 0, 255)));
  const duplicateIndex = colors.findIndex(color => color.hex === hex);
  if (duplicateIndex >= 0) {
    setExtractorFeedback(`${hex} is already in the bar`);
    return;
  }
  if (colors.length >= 12) {
    setExtractorFeedback("Maximum 12 picked colors reached");
    return;
  }
  const pickedColor = makePickedColor(rgb, options.percentage || 0, options.pickOrder);
  colors.push(pickedColor);
  extractorState.selectedColorId = pickedColor.id;
  extractorState.activeBarPreview = options.source || "manual";
  if (options.keepPortions) normalizePickedColors();
  else distributePickedColorsEvenly();
  renderReferenceExtractor();
  setExtractorFeedback(`${hex} added · ${colors.length} colors`);
}

function selectedColorIndex() {
  return extractorState.pickedColors.findIndex(color => color.id === extractorState.selectedColorId);
}

function selectPickedColor(colorId, focusEditor = false) {
  if (!extractorState.pickedColors.some(color => color.id === colorId)) return;
  extractorState.selectedColorId = colorId;
  renderExtractorBar();
  els.pickedColorList.querySelectorAll(".picked-color-row").forEach(row => {
    row.classList.toggle("is-selected", row.dataset.colorId === colorId);
  });
  if (focusEditor) els.segmentHexEdit.focus();
}

function renderSegmentEditor() {
  const index = selectedColorIndex();
  const color = extractorState.pickedColors[index];
  if (!color) {
    els.segmentEditor.hidden = true;
    return;
  }
  els.segmentEditor.hidden = false;
  els.segmentColorEdit.value = color.hex;
  els.segmentHexEdit.value = color.hex;
  els.segmentPercentageEdit.value = color.percentage;
}

function clearInsertionIndicators() {
  document.querySelectorAll(".drop-before, .drop-after").forEach(element => {
    element.classList.remove("drop-before", "drop-after");
  });
}

function clearDropIndicators() {
  clearInsertionIndicators();
  document.querySelectorAll(".is-dragging").forEach(element => element.classList.remove("is-dragging"));
}

function reorderPickedColor(draggedId, targetId, placeAfter) {
  const colors = extractorState.pickedColors;
  const fromIndex = colors.findIndex(color => color.id === draggedId);
  const targetIndex = colors.findIndex(color => color.id === targetId);
  if (fromIndex < 0 || targetIndex < 0 || draggedId === targetId) return;
  const [moved] = colors.splice(fromIndex, 1);
  let insertIndex = targetIndex + (placeAfter ? 1 : 0);
  if (fromIndex < insertIndex) insertIndex--;
  colors.splice(clamp(insertIndex, 0, colors.length), 0, moved);
  extractorState.selectedColorId = moved.id;
  renderReferenceExtractor();
  setExtractorFeedback(`${moved.hex} reordered · percentages preserved`);
}

function renderExtractorBar() {
  if (!els.extractedColorBar) return;
  const colors = extractorState.pickedColors;
  if (!colors.length) {
    els.extractedColorBar.innerHTML = '<span class="bar-empty">Sample colors to build the bar</span>';
    els.barSummary.textContent = "0 colors · 0%";
    renderSegmentEditor();
    return;
  }
  els.extractedColorBar.innerHTML = colors.map(color => `
    <div class="bar-segment${color.id === extractorState.selectedColorId ? " is-selected" : ""}" data-color-id="${color.id}" tabindex="0" role="button" aria-label="${color.hex}, ${color.percentage} percent. Drag to reorder or click to edit." style="flex:0 0 ${color.percentage}%; background:${color.hex}" title="${color.hex} · ${color.percentage}%">
      <span>${color.hex} · ${color.percentage}%</span>
    </div>
  `).join("");
  els.barSummary.textContent = `${colors.length} colors · ${roundTenth(colors.reduce((sum, color) => sum + color.percentage, 0))}%`;
  renderSegmentEditor();
}

function renderPickedColorList() {
  if (!els.pickedColorList) return;
  const colors = extractorState.pickedColors;
  els.pickedCount.textContent = `${colors.length} / 12`;
  if (!colors.length) {
    els.pickedColorList.innerHTML = '<div class="picked-empty">Your sampled colors will appear here.</div>';
    return;
  }
  els.pickedColorList.innerHTML = colors.map((color, index) => `
    <div class="picked-color-row${color.id === extractorState.selectedColorId ? " is-selected" : ""}" data-index="${index}" data-color-id="${color.id}">
      <div class="row-drag-handle" title="Drag to reorder" aria-label="Drag color ${index + 1} to reorder"><span>⋮⋮</span><small>${index + 1}</small></div>
      <input class="color-edit" data-field="color" type="color" value="${color.hex}" aria-label="Edit color ${index + 1}">
      <input class="hex-edit" data-field="hex" type="text" value="${color.hex}" spellcheck="false" aria-label="HEX for color ${index + 1}">
      <div class="color-models">
        <span>RGB ${color.rgb.join(", ")}</span>
        <span>HSL ${color.hsl[0]}, ${color.hsl[1]}%, ${color.hsl[2]}%</span>
      </div>
      <label class="portion-control">
        <span>Portion ${color.percentage}%</span>
        <input data-field="percentage-range" type="range" min="0.5" max="100" step="0.5" value="${color.percentage}">
      </label>
      <input class="percentage-input" data-field="percentage-number" type="number" min="0.5" max="100" step="0.5" value="${color.percentage}" aria-label="Percentage for color ${index + 1}">
      <div class="row-actions">
        <button class="row-tool delete" data-action="delete" type="button" title="Delete color" aria-label="Delete color">×</button>
      </div>
    </div>
  `).join("");
}

function setExtractorButtonsDisabled(disabled) {
  [els.evenDistribute, els.normalizeBar, els.sortPickOrder, els.sortBrightness, els.copyHexList, els.clearPickedColors, els.exportBarPng, els.useAsPalette, els.saveBarToLibrary]
    .forEach(button => { if (button) button.disabled = disabled; });
}

function renderReferenceExtractor() {
  normalizePickedColors();
  renderExtractorBar();
  renderPickedColorList();
  setExtractorButtonsDisabled(!extractorState.pickedColors.length);
}

function syncPercentageControls() {
  extractorState.pickedColors.forEach((color, index) => {
    const row = els.pickedColorList?.querySelector(`[data-index="${index}"]`);
    if (!row) return;
    const range = row.querySelector('[data-field="percentage-range"]');
    const number = row.querySelector('[data-field="percentage-number"]');
    const label = row.querySelector(".portion-control span");
    if (range) range.value = color.percentage;
    if (number) number.value = color.percentage;
    if (label) label.textContent = `Portion ${color.percentage}%`;
  });
}

function updatePickedColor(index, rgb) {
  const color = extractorState.pickedColors[index];
  if (!color) return;
  color.rgb = rgb.map(value => clamp(Math.round(value), 0, 255));
  color.hex = rgbToHex(...color.rgb);
  color.hsl = rgbToHsl(...color.rgb);
  renderExtractorBar();
  const row = els.pickedColorList.querySelector(`[data-index="${index}"]`);
  if (!row) return;
  row.querySelector('[data-field="color"]').value = color.hex;
  row.querySelector('[data-field="hex"]').value = color.hex;
  const models = row.querySelectorAll(".color-models span");
  models[0].textContent = `RGB ${color.rgb.join(", ")}`;
  models[1].textContent = `HSL ${color.hsl[0]}, ${color.hsl[1]}%, ${color.hsl[2]}%`;
}

function canvasPointFromEvent(event) {
  const rect = els.referenceCanvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * els.referenceCanvas.width,
    y: (event.clientY - rect.top) / rect.height * els.referenceCanvas.height
  };
}

function pointInsideReference(point) {
  const rect = extractorState.imageRect;
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function sampleReferencePoint(point) {
  if (!referenceCtx || !extractorState.uploadedImage || !pointInsideReference(point)) {
    setExtractorFeedback("Move inside the uploaded image to sample");
    return;
  }
  const radius = 2;
  const x = clamp(Math.round(point.x), radius, els.referenceCanvas.width - radius - 1);
  const y = clamp(Math.round(point.y), radius, els.referenceCanvas.height - radius - 1);
  const pixels = referenceCtx.getImageData(x - radius, y - radius, radius * 2 + 1, radius * 2 + 1).data;
  const totals = [0, 0, 0];
  let count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    totals[0] += pixels[i];
    totals[1] += pixels[i + 1];
    totals[2] += pixels[i + 2];
    count++;
  }
  if (!count) return;
  const rgb = totals.map(total => Math.round(total / count));
  const shellRect = els.referenceCanvas.getBoundingClientRect();
  els.sampleMarker.hidden = false;
  els.sampleMarker.style.left = `${point.x / els.referenceCanvas.width * shellRect.width}px`;
  els.sampleMarker.style.top = `${point.y / els.referenceCanvas.height * shellRect.height}px`;
  els.sampleMarker.style.background = rgbToHex(...rgb);
  addPickedColor(rgb);
}

function drawUploadedImage(image) {
  if (!referenceCtx) return;
  const canvas = els.referenceCanvas;
  referenceCtx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const x = (canvas.width - width) / 2;
  const y = (canvas.height - height) / 2;
  referenceCtx.imageSmoothingEnabled = true;
  referenceCtx.imageSmoothingQuality = "high";
  referenceCtx.drawImage(image, x, y, width, height);
  extractorState.imageRect = { x, y, width, height };
}

function loadReferenceFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setExtractorFeedback("Choose a browser-supported image file");
    return;
  }
  if (extractorState.objectUrl) URL.revokeObjectURL(extractorState.objectUrl);
  extractorState.objectUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    extractorState.uploadedImage = image;
    extractorState.pickedColors = [];
    extractorState.nextPickOrder = 1;
    extractorState.selectedColorId = null;
    extractorState.activeLibraryId = null;
    els.libraryBarName.value = "";
    els.saveBarToLibrary.textContent = "Save to Library";
    drawUploadedImage(image);
    els.referenceEmpty.hidden = true;
    els.sampleMarker.hidden = true;
    els.extractorStatus.textContent = file.name || "Clipboard image";
    els.autoExtract.disabled = false;
    renderReferenceExtractor();
    setExtractorFeedback(`${image.naturalWidth} × ${image.naturalHeight} · click to sample`);
  };
  image.onerror = () => setExtractorFeedback("This image could not be loaded");
  image.src = extractorState.objectUrl;
}

function clipboardImageFile(blob, type = blob.type || "image/png") {
  const subtype = type.split("/")[1]?.replace("jpeg", "jpg") || "png";
  return new File([blob], `clipboard-reference.${subtype}`, { type });
}

async function pasteReferenceFromClipboard() {
  if (!navigator.clipboard?.read) {
    setExtractorFeedback("Clipboard image access is unavailable in this browser");
    return;
  }
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imageType = item.types.find(type => type.startsWith("image/"));
      if (!imageType) continue;
      const blob = await item.getType(imageType);
      loadReferenceFile(clipboardImageFile(blob, imageType));
      return;
    }
    setExtractorFeedback("The clipboard does not contain an image");
  } catch (error) {
    if (error.name !== "AbortError") setExtractorFeedback("Clipboard access was not granted");
  }
}

function handleReferencePaste(event) {
  const imageItem = [...(event.clipboardData?.items || [])].find(item => item.type.startsWith("image/"));
  const file = imageItem?.getAsFile();
  if (!file) return;
  event.preventDefault();
  loadReferenceFile(file);
}

function weightedColorDistanceSquared(a, b) {
  const rMean = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
}

function getReferenceSamples(maxSamples = 14000) {
  const rect = extractorState.imageRect;
  if (!referenceCtx || !rect.width || !rect.height) return [];
  const x0 = Math.floor(rect.x);
  const y0 = Math.floor(rect.y);
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  const data = referenceCtx.getImageData(x0, y0, width, height).data;
  const step = Math.max(1, Math.ceil(Math.sqrt(width * height / maxSamples)));
  const samples = [];
  for (let y = Math.floor(step / 2); y < height; y += step) {
    for (let x = Math.floor(step / 2); x < width; x += step) {
      const offset = (y * width + x) * 4;
      if (data[offset + 3] < 180) continue;
      samples.push({ rgb: [data[offset], data[offset + 1], data[offset + 2]], x: x / width });
    }
  }
  return samples;
}

function seedAutoExtractCenters(samples, count) {
  const bins = new Map();
  samples.forEach(sample => {
    const key = `${sample.rgb[0] >> 4},${sample.rgb[1] >> 4},${sample.rgb[2] >> 4}`;
    const bin = bins.get(key) || { count: 0, sum: [0, 0, 0] };
    bin.count++;
    bin.sum[0] += sample.rgb[0];
    bin.sum[1] += sample.rgb[1];
    bin.sum[2] += sample.rgb[2];
    bins.set(key, bin);
  });
  const candidates = [...bins.values()]
    .sort((a, b) => b.count - a.count)
    .map(bin => bin.sum.map(value => value / bin.count));
  const centers = [];
  candidates.forEach(candidate => {
    if (centers.length >= count) return;
    if (!centers.length || centers.every(center => weightedColorDistanceSquared(candidate, center) > 900)) centers.push(candidate);
  });
  for (const candidate of candidates) {
    if (centers.length >= count) break;
    if (!centers.includes(candidate)) centers.push(candidate);
  }
  return centers.slice(0, count);
}

function autoExtractReferenceColors(count) {
  const samples = getReferenceSamples();
  if (!samples.length) {
    setExtractorFeedback("Upload an image before using Auto Extract");
    return;
  }
  let centers = seedAutoExtractCenters(samples, count);
  for (let iteration = 0; iteration < 10; iteration++) {
    const clusters = centers.map(() => ({ count: 0, rgb: [0, 0, 0], x: 0 }));
    samples.forEach(sample => {
      let nearest = 0;
      let distance = Infinity;
      centers.forEach((center, index) => {
        const nextDistance = weightedColorDistanceSquared(sample.rgb, center);
        if (nextDistance < distance) {
          distance = nextDistance;
          nearest = index;
        }
      });
      const cluster = clusters[nearest];
      cluster.count++;
      cluster.rgb[0] += sample.rgb[0];
      cluster.rgb[1] += sample.rgb[1];
      cluster.rgb[2] += sample.rgb[2];
      cluster.x += sample.x;
    });
    centers = clusters.map((cluster, index) => cluster.count ? cluster.rgb.map(value => value / cluster.count) : centers[index]);
  }
  const finalClusters = centers.map(() => ({ count: 0, rgb: [0, 0, 0], x: 0 }));
  samples.forEach(sample => {
    let nearest = 0;
    let distance = Infinity;
    centers.forEach((center, index) => {
      const nextDistance = weightedColorDistanceSquared(sample.rgb, center);
      if (nextDistance < distance) {
        distance = nextDistance;
        nearest = index;
      }
    });
    const cluster = finalClusters[nearest];
    cluster.count++;
    cluster.rgb[0] += sample.rgb[0];
    cluster.rgb[1] += sample.rgb[1];
    cluster.rgb[2] += sample.rgb[2];
    cluster.x += sample.x;
  });
  const populated = finalClusters
    .filter(cluster => cluster.count)
    .map(cluster => ({
      rgb: cluster.rgb.map(value => Math.round(value / cluster.count)),
      percentage: cluster.count / samples.length * 100,
      x: cluster.x / cluster.count
    }))
    .sort((a, b) => a.x - b.x);
  extractorState.pickedColors = populated.map((cluster, index) => makePickedColor(cluster.rgb, cluster.percentage, index + 1));
  extractorState.selectedColorId = extractorState.pickedColors[0]?.id || null;
  extractorState.nextPickOrder = populated.length + 1;
  extractorState.activeBarPreview = "auto";
  normalizePickedColors();
  renderReferenceExtractor();
  setExtractorFeedback(`Auto extracted ${populated.length} major colors · ordered left to right`);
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

function safeFileName(name) {
  return String(name || "reference-color-bar").trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "reference-color-bar";
}

function downloadColorBarPng(colors, name = "reference-color-bar") {
  if (!colors.length) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  let x = 0;
  colors.forEach((color, index) => {
    const width = index === colors.length - 1 ? canvas.width - x : Math.round(canvas.width * color.percentage / 100);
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

function exportColorBarPng() {
  const colors = extractorState.pickedColors;
  if (!colors.length) return;
  downloadColorBarPng(colors, els.libraryBarName.value);
  setExtractorFeedback("PNG export started · 1600 × 240");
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

function libraryId() {
  return crypto.randomUUID ? crypto.randomUUID() : `bar-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function colorDataForStorage(color, index) {
  return {
    hex: color.hex,
    rgb: [...color.rgb],
    hsl: [...color.hsl],
    percentage: color.percentage,
    order: index
  };
}

function createSourceThumbnail() {
  const image = extractorState.uploadedImage;
  if (!image) return "";
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  return canvas.toDataURL("image/jpeg", .68);
}

function loadLibraryStorage() {
  try {
    const stored = JSON.parse(localStorage.getItem(COLOR_BAR_LIBRARY_KEY) || "[]");
    extractorState.library = Array.isArray(stored) ? stored.filter(item => Array.isArray(item.colors) && item.colors.length) : [];
  } catch {
    extractorState.library = [];
    setExtractorFeedback("Saved color bars could not be read");
  }
}

function persistLibrary() {
  try {
    localStorage.setItem(COLOR_BAR_LIBRARY_KEY, JSON.stringify(extractorState.library));
    return true;
  } catch {
    setExtractorFeedback("Library storage is full; remove older bars and retry");
    return false;
  }
}

function renderColorBarLibrary() {
  if (!els.colorBarLibrary || !els.libraryCount) return;
  const items = extractorState.library;
  els.libraryCount.textContent = items.length;
  if (!items.length) {
    els.colorBarLibrary.innerHTML = '<div class="library-empty">Saved color bars will appear here.</div>';
    return;
  }
  els.colorBarLibrary.innerHTML = items.map(item => {
    const date = new Date(item.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    const thumbnail = item.thumbnail?.startsWith("data:image/") ? `<img src="${item.thumbnail}" alt="">` : '<span class="library-thumb-empty">No source</span>';
    const segments = item.colors.map(color => `<span style="flex:0 0 ${color.percentage}%; background:${color.hex}" title="${color.hex} · ${color.percentage}%"></span>`).join("");
    return `
      <article class="library-card${item.id === extractorState.activeLibraryId ? " is-active" : ""}" data-library-id="${item.id}">
        <div class="library-thumbnail">${thumbnail}</div>
        <div class="library-card-main">
          <div class="library-mini-bar">${segments}</div>
          <input class="library-name-input" type="text" maxlength="64" value="${escapeHtml(item.name)}" aria-label="Saved color bar name">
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

function saveCurrentBarToLibrary() {
  const colors = extractorState.pickedColors;
  if (!colors.length) return;
  const name = els.libraryBarName.value.trim() || `Reference Bar ${extractorState.library.length + 1}`;
  const activeIndex = extractorState.library.findIndex(item => item.id === extractorState.activeLibraryId);
  const previous = extractorState.library[activeIndex];
  const item = {
    id: previous?.id || libraryId(),
    name,
    colors: colors.map(colorDataForStorage),
    thumbnail: createSourceThumbnail() || previous?.thumbnail || "",
    createdAt: previous?.createdAt || new Date().toISOString()
  };
  if (activeIndex >= 0) extractorState.library.splice(activeIndex, 1, item);
  else extractorState.library.unshift(item);
  extractorState.activeLibraryId = item.id;
  if (!persistLibrary()) return;
  els.libraryBarName.value = name;
  els.saveBarToLibrary.textContent = "Update Library";
  renderColorBarLibrary();
  setExtractorFeedback(`${name} ${activeIndex >= 0 ? "updated" : "saved"} locally`);
}

function loadLibraryItem(item) {
  extractorState.pickedColors = item.colors.map((color, index) => {
    const rgb = Array.isArray(color.rgb) ? color.rgb : parseColor(color.hex);
    return makePickedColor(rgb, color.percentage, color.order ?? index);
  });
  extractorState.selectedColorId = extractorState.pickedColors[0]?.id || null;
  extractorState.nextPickOrder = extractorState.pickedColors.length + 1;
  extractorState.activeLibraryId = item.id;
  extractorState.activeBarPreview = "library";
  els.libraryBarName.value = item.name;
  els.saveBarToLibrary.textContent = "Update Library";
  renderReferenceExtractor();
  renderColorBarLibrary();
  document.querySelector(".extractor-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  setExtractorFeedback(`${item.name} loaded for editing`);
}

function duplicateLibraryItem(item) {
  const duplicate = {
    ...item,
    id: libraryId(),
    name: `${item.name} Copy`,
    colors: item.colors.map(color => {
      const rgb = Array.isArray(color.rgb) ? [...color.rgb] : parseColor(color.hex);
      return { ...color, rgb, hsl: Array.isArray(color.hsl) ? [...color.hsl] : rgbToHsl(...rgb) };
    }),
    createdAt: new Date().toISOString()
  };
  extractorState.library.unshift(duplicate);
  if (persistLibrary()) {
    renderColorBarLibrary();
    setExtractorFeedback(`${duplicate.name} created`);
  }
}

function usePickedColorsAsPalette() {
  const colors = extractorState.pickedColors;
  if (!colors.length) return;
  state.customPalette = colors.map((color, index) => ({
    hue: color.hsl[0],
    sat: color.hsl[1],
    light: color.hsl[2],
    rgb: [...color.rgb],
    hex: color.hex,
    label: `Reference ${index + 1} · ${color.percentage}%`
  }));
  state.hue = colors[0].hsl[0];
  state.sat = colors[0].hsl[1];
  state.light = colors[0].hsl[2];
  els.sat.value = state.sat;
  els.light.value = state.light;
  render();
  setExtractorFeedback("Reference bar applied to the current palette and VFX preview");
}

function deletePickedColor(index) {
  const [removed] = extractorState.pickedColors.splice(index, 1);
  if (!removed) return;
  if (extractorState.selectedColorId === removed.id) {
    extractorState.selectedColorId = extractorState.pickedColors[index]?.id || extractorState.pickedColors[index - 1]?.id || null;
  }
  renderReferenceExtractor();
  setExtractorFeedback(`${removed.hex} removed`);
}

function showDropPosition(element, placeAfter) {
  clearInsertionIndicators();
  element.classList.add(placeAfter ? "drop-after" : "drop-before");
}

function initExtractorDragReordering() {
  els.extractedColorBar.addEventListener("dragstart", event => {
    const segment = event.target.closest(".bar-segment");
    if (!segment) return;
    extractorState.draggedColorId = segment.dataset.colorId;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", extractorState.draggedColorId);
    segment.classList.add("is-dragging");
  });
  els.extractedColorBar.addEventListener("dragover", event => {
    const segment = event.target.closest(".bar-segment");
    if (!segment || !extractorState.draggedColorId || segment.dataset.colorId === extractorState.draggedColorId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const rect = segment.getBoundingClientRect();
    showDropPosition(segment, event.clientX > rect.left + rect.width / 2);
  });
  els.extractedColorBar.addEventListener("drop", event => {
    const segment = event.target.closest(".bar-segment");
    if (!segment || !extractorState.draggedColorId) return;
    event.preventDefault();
    const placeAfter = segment.classList.contains("drop-after");
    reorderPickedColor(extractorState.draggedColorId, segment.dataset.colorId, placeAfter);
    extractorState.draggedColorId = null;
    clearDropIndicators();
  });
  els.extractedColorBar.addEventListener("dragend", () => {
    extractorState.draggedColorId = null;
    clearDropIndicators();
  });
  els.extractedColorBar.addEventListener("click", event => {
    if (extractorState.suppressSegmentClick) {
      event.preventDefault();
      return;
    }
    const segment = event.target.closest(".bar-segment");
    if (segment) selectPickedColor(segment.dataset.colorId, true);
  });
  els.extractedColorBar.addEventListener("keydown", event => {
    const segment = event.target.closest(".bar-segment");
    if (segment && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      selectPickedColor(segment.dataset.colorId, true);
    }
  });

  els.pickedColorList.addEventListener("dragstart", event => {
    const handle = event.target.closest(".row-drag-handle");
    const row = handle?.closest(".picked-color-row");
    if (!row) {
      event.preventDefault();
      return;
    }
    extractorState.draggedColorId = row.dataset.colorId;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", extractorState.draggedColorId);
    row.classList.add("is-dragging");
  });
  els.pickedColorList.addEventListener("dragover", event => {
    const row = event.target.closest(".picked-color-row");
    if (!row || !extractorState.draggedColorId || row.dataset.colorId === extractorState.draggedColorId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const rect = row.getBoundingClientRect();
    showDropPosition(row, event.clientY > rect.top + rect.height / 2);
  });
  els.pickedColorList.addEventListener("drop", event => {
    const row = event.target.closest(".picked-color-row");
    if (!row || !extractorState.draggedColorId) return;
    event.preventDefault();
    const placeAfter = row.classList.contains("drop-after");
    reorderPickedColor(extractorState.draggedColorId, row.dataset.colorId, placeAfter);
    extractorState.draggedColorId = null;
    clearDropIndicators();
  });
  els.pickedColorList.addEventListener("dragend", () => {
    extractorState.draggedColorId = null;
    clearDropIndicators();
  });

  function beginPointerDrag(event, colorId, source, host, item) {
    if (event.button !== 0) return;
    extractorState.pointerDrag = {
      pointerId: event.pointerId,
      colorId,
      source,
      host,
      startX: event.clientX,
      startY: event.clientY,
      targetId: null,
      placeAfter: false,
      moved: false
    };
    host.setPointerCapture(event.pointerId);
    item.classList.add("is-dragging");
  }

  function updatePointerDrag(event) {
    const drag = extractorState.pointerDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
    drag.moved = true;
    event.preventDefault();
    const selector = drag.source === "bar" ? ".bar-segment" : ".picked-color-row";
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(selector);
    if (!target || target.dataset.colorId === drag.colorId) {
      drag.targetId = null;
      clearInsertionIndicators();
      return;
    }
    const rect = target.getBoundingClientRect();
    drag.targetId = target.dataset.colorId;
    drag.placeAfter = drag.source === "bar"
      ? event.clientX > rect.left + rect.width / 2
      : event.clientY > rect.top + rect.height / 2;
    showDropPosition(target, drag.placeAfter);
  }

  function finishPointerDrag(event, cancelled = false) {
    const drag = extractorState.pointerDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.host.hasPointerCapture(event.pointerId)) drag.host.releasePointerCapture(event.pointerId);
    extractorState.pointerDrag = null;
    if (!cancelled && drag.moved && drag.targetId) reorderPickedColor(drag.colorId, drag.targetId, drag.placeAfter);
    if (drag.moved) {
      extractorState.suppressSegmentClick = true;
      window.setTimeout(() => { extractorState.suppressSegmentClick = false; }, 0);
    }
    clearDropIndicators();
  }

  els.extractedColorBar.addEventListener("pointerdown", event => {
    const segment = event.target.closest(".bar-segment");
    if (segment) beginPointerDrag(event, segment.dataset.colorId, "bar", els.extractedColorBar, segment);
  });
  els.extractedColorBar.addEventListener("pointermove", updatePointerDrag);
  els.extractedColorBar.addEventListener("pointerup", event => finishPointerDrag(event));
  els.extractedColorBar.addEventListener("pointercancel", event => finishPointerDrag(event, true));

  els.pickedColorList.addEventListener("pointerdown", event => {
    const handle = event.target.closest(".row-drag-handle");
    const row = handle?.closest(".picked-color-row");
    if (row) beginPointerDrag(event, row.dataset.colorId, "list", els.pickedColorList, row);
  });
  els.pickedColorList.addEventListener("pointermove", updatePointerDrag);
  els.pickedColorList.addEventListener("pointerup", event => finishPointerDrag(event));
  els.pickedColorList.addEventListener("pointercancel", event => finishPointerDrag(event, true));
}

function initReferenceExtractor() {
  if (!els.referenceCanvas || !referenceCtx) return;
  loadLibraryStorage();
  const pendingLibraryId = localStorage.getItem(PENDING_COLOR_BAR_KEY);
  els.autoExtract.disabled = true;
  if (!("EyeDropper" in window)) {
    els.screenEyedropper.disabled = true;
    els.screenEyedropper.title = "The browser EyeDropper API is not available; click the image canvas instead";
  }
  els.referenceUpload.addEventListener("change", event => loadReferenceFile(event.target.files?.[0]));
  els.pasteReference.addEventListener("click", pasteReferenceFromClipboard);
  document.addEventListener("paste", handleReferencePaste);
  initExtractorDragReordering();
  els.referenceCanvas.addEventListener("pointerdown", event => {
    if (!extractorState.uploadedImage) return;
    extractorState.sampling = true;
    extractorState.lastSamplePoint = canvasPointFromEvent(event);
    els.referenceCanvas.setPointerCapture(event.pointerId);
    sampleReferencePoint(extractorState.lastSamplePoint);
  });
  els.referenceCanvas.addEventListener("pointermove", event => {
    if (!extractorState.sampling) return;
    const point = canvasPointFromEvent(event);
    const last = extractorState.lastSamplePoint;
    if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= 42) {
      extractorState.lastSamplePoint = point;
      sampleReferencePoint(point);
    }
  });
  const stopSampling = () => {
    extractorState.sampling = false;
    extractorState.lastSamplePoint = null;
  };
  els.referenceCanvas.addEventListener("pointerup", stopSampling);
  els.referenceCanvas.addEventListener("pointercancel", stopSampling);
  els.screenEyedropper.addEventListener("click", async () => {
    if (!("EyeDropper" in window)) return;
    try {
      const result = await new EyeDropper().open();
      const rgb = parseColor(result.sRGBHex);
      if (rgb) addPickedColor(rgb);
    } catch (error) {
      if (error.name !== "AbortError") setExtractorFeedback("Screen eyedropper could not sample a color");
    }
  });
  els.autoExtract.addEventListener("click", () => autoExtractReferenceColors(Number(els.autoExtractCount.value)));
  els.evenDistribute.addEventListener("click", () => {
    distributePickedColorsEvenly();
    renderReferenceExtractor();
    setExtractorFeedback("Colors distributed evenly");
  });
  els.normalizeBar.addEventListener("click", () => {
    normalizePickedColors();
    renderReferenceExtractor();
    setExtractorFeedback("Color bar normalized to 100%");
  });
  els.sortPickOrder.addEventListener("click", () => {
    extractorState.pickedColors.sort((a, b) => a.order - b.order);
    renderReferenceExtractor();
    setExtractorFeedback("Sorted by original pick order");
  });
  els.sortBrightness.addEventListener("click", () => {
    extractorState.pickedColors.sort((a, b) => relativeLuminance(b.rgb) - relativeLuminance(a.rgb));
    renderReferenceExtractor();
    setExtractorFeedback("Sorted from bright to dark");
  });
  els.copyHexList.addEventListener("click", async () => {
    await copyText(extractorState.pickedColors.map(color => color.hex).join(", "));
    setExtractorFeedback("HEX list copied to clipboard");
  });
  els.clearPickedColors.addEventListener("click", () => {
    extractorState.pickedColors = [];
    extractorState.selectedColorId = null;
    renderReferenceExtractor();
    setExtractorFeedback("Picked colors cleared");
  });
  els.exportBarPng.addEventListener("click", exportColorBarPng);
  els.useAsPalette.addEventListener("click", usePickedColorsAsPalette);
  els.saveBarToLibrary.addEventListener("click", saveCurrentBarToLibrary);
  els.segmentColorEdit.addEventListener("input", event => {
    const index = selectedColorIndex();
    const rgb = parseColor(event.target.value);
    if (index >= 0 && rgb) updatePickedColor(index, rgb);
  });
  els.segmentHexEdit.addEventListener("input", event => {
    const index = selectedColorIndex();
    if (index < 0 || !/^#?[0-9a-f]{6}$/i.test(event.target.value.trim())) return;
    const rgb = parseColor(event.target.value);
    if (rgb) updatePickedColor(index, rgb);
  });
  els.segmentHexEdit.addEventListener("change", event => {
    const index = selectedColorIndex();
    if (index < 0) return;
    const rgb = parseColor(event.target.value);
    if (rgb) updatePickedColor(index, rgb);
    else event.target.value = extractorState.pickedColors[index].hex;
  });
  els.segmentPercentageEdit.addEventListener("input", event => {
    const index = selectedColorIndex();
    if (index >= 0 && event.target.value !== "") setPickedPercentage(index, event.target.value);
  });
  els.deleteSelectedSegment.addEventListener("click", () => deletePickedColor(selectedColorIndex()));
  els.pickedColorList.addEventListener("input", event => {
    const row = event.target.closest(".picked-color-row");
    if (!row) return;
    const index = Number(row.dataset.index);
    if (event.target.dataset.field === "percentage-range") setPickedPercentage(index, event.target.value);
    if (event.target.dataset.field === "percentage-number" && event.target.value !== "") setPickedPercentage(index, event.target.value);
    if (event.target.dataset.field === "hex" && /^#?[0-9a-f]{6}$/i.test(event.target.value.trim())) {
      const rgb = parseColor(event.target.value);
      if (rgb) updatePickedColor(index, rgb);
    }
    if (event.target.dataset.field === "color") {
      const rgb = parseColor(event.target.value);
      if (rgb) updatePickedColor(index, rgb);
    }
  });
  els.pickedColorList.addEventListener("change", event => {
    const row = event.target.closest(".picked-color-row");
    if (!row) return;
    const index = Number(row.dataset.index);
    const field = event.target.dataset.field;
    if (field === "percentage-number") setPickedPercentage(index, event.target.value);
    if (field === "hex") {
      const rgb = parseColor(event.target.value);
      if (rgb) updatePickedColor(index, rgb);
      else {
        event.target.value = extractorState.pickedColors[index].hex;
        setExtractorFeedback("Enter a valid HEX color");
      }
    }
  });
  els.pickedColorList.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    const row = event.target.closest(".picked-color-row");
    if (!row) return;
    const index = Number(row.dataset.index);
    selectPickedColor(row.dataset.colorId);
    if (button?.dataset.action === "delete") deletePickedColor(index);
  });
  const pendingItem = extractorState.library.find(item => item.id === pendingLibraryId);
  if (pendingItem) {
    localStorage.removeItem(PENDING_COLOR_BAR_KEY);
    loadLibraryItem(pendingItem);
  } else {
    if (pendingLibraryId) localStorage.removeItem(PENDING_COLOR_BAR_KEY);
    renderReferenceExtractor();
  }
}

const previewState = {
  ctx: null,
  roles: [],
  started: false,
  time: 0
};

const previewBackgrounds = {
  dark: { name: "Dark", top: [7, 8, 12], bottom: [22, 24, 30], sample: [15, 16, 21] },
  light: { name: "Light", top: [238, 238, 232], bottom: [205, 209, 204], sample: [224, 225, 220] },
  sand: { name: "Desert/Sand", top: [174, 143, 92], bottom: [95, 75, 48], sample: [134, 109, 70] },
  forest: { name: "Forest/Green", top: [35, 67, 47], bottom: [12, 25, 21], sample: [24, 46, 34] },
  snow: { name: "Snow", top: [246, 250, 252], bottom: [190, 207, 216], sample: [226, 236, 240] },
  night: { name: "Blue Night", top: [10, 22, 48], bottom: [4, 8, 19], sample: [8, 15, 34] },
  fog: { name: "Foggy Gray", top: [126, 134, 138], bottom: [61, 67, 72], sample: [94, 101, 105] }
};

const previewControls = {
  type: document.querySelector("#previewType"),
  intensity: document.querySelector("#previewIntensity"),
  smoke: document.querySelector("#previewSmoke"),
  sparks: document.querySelector("#previewSparks"),
  background: document.querySelector("#previewBackground"),
  gray: document.querySelector("#previewGray"),
  clamp: document.querySelector("#previewClamp"),
  hint: document.querySelector("#readabilityHint")
};

function mixRgb(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function adjustHslColor(rgb, satDelta, lightDelta) {
  const [h, s, l] = rgbToHsl(...rgb);
  return hslToRgb(h, clamp(s + satDelta, 0, 100), clamp(l + lightDelta, 0, 100));
}

function rgba(rgb, alpha = 1) {
  const base = previewControls.gray?.checked ? toGray(rgb) : rgb;
  const color = previewControls.clamp?.checked ? clampPreviewRgb(base) : base;
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
}

function clampPreviewRgb(rgb) {
  return rgb.map(v => Math.min(235, v));
}

function toGray(rgb) {
  const y = Math.round(rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722);
  return [y, y, y];
}

function previewRgb(rgb) {
  const base = previewControls.gray?.checked ? toGray(rgb) : rgb;
  return previewControls.clamp?.checked ? clampPreviewRgb(base) : base;
}

function relativeLuminance(rgb) {
  const values = rgb.map(v => {
    const c = v / 255;
    return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  });
  return values[0] * .2126 + values[1] * .7152 + values[2] * .0722;
}

function luminanceContrast(a, b) {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
}

function roleFromRgb(id, name, note, rgb) {
  return { id, name, note, rgb, hex: rgbToHex(...rgb) };
}

function previewRoles() {
  const colors = palette();
  const key = colors[0] || { rgb: hslToRgb(state.hue, state.sat, state.light) };
  const second = colors[1] || { rgb: adjustHslColor(key.rgb, 8, -8) };
  const third = colors[2] || { rgb: hslToRgb(mod(state.hue + 42), clamp(state.sat + 8, 0, 100), clamp(state.light + 4, 0, 100)) };
  const contrast = colors.find(color => Math.abs(mod(color.hue - state.hue + 180) - 180) > 100) || second;
  const shadow = colors[colors.length - 1] || second;
  const core = adjustHslColor(key.rgb, 4, 10);
  const glow = adjustHslColor(key.rgb, 14, 18);
  const accent = third.rgb;
  const rim = contrast.rgb;
  const smoke = mixRgb(adjustHslColor(shadow.rgb, -42, -28), [64, 68, 72], .48);
  const flash = mixRgb(adjustHslColor(accent, 8, 24), [255, 255, 255], .72);
  return [
    roleFromRgb("core", "Core Color", "selected/key color or brightest body", core),
    roleFromRgb("glow", "Glow Color", "brighter saturated core", glow),
    roleFromRgb("accent", "Accent Color", "secondary palette color", accent),
    roleFromRgb("rim", "Edge/Rim Color", "contrasting palette color", rim),
    roleFromRgb("smoke", "Smoke/Residue Color", "dark low-saturation residue", smoke),
    roleFromRgb("flash", "Flash Color", "near-white core/accent hit", flash)
  ];
}

function roleMap() {
  return Object.fromEntries(previewState.roles.map(role => [role.id, role.rgb]));
}

function seeded(i) {
  const x = Math.sin(i * 91.7 + 17.31) * 10000;
  return x - Math.floor(x);
}

function resizePreviewCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = els.preview.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width * dpr));
  const height = Math.max(1, Math.floor(rect.height * dpr));
  if (els.preview.width !== width || els.preview.height !== height) {
    els.preview.width = width;
    els.preview.height = height;
  }
  const ctx = previewState.ctx;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width: rect.width, height: rect.height };
}

function drawBackground(ctx, width, height) {
  const bg = previewBackgrounds[previewControls.background?.value || "dark"];
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, rgba(bg.top, 1));
  gradient.addColorStop(1, rgba(bg.bottom, 1));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = rgba(mixRgb(bg.sample, [255, 255, 255], .18), .12);
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - width * .2, height);
    ctx.stroke();
  }
}

function radial(ctx, x, y, r, stops) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, color, alpha]) => gradient.addColorStop(at, rgba(previewRgb(color), alpha)));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlowOrb(ctx, width, height, roles, intensity) {
  const cx = width * .5;
  const cy = height * .48;
  const size = Math.min(width, height);
  radial(ctx, cx, cy, size * .45, [[0, roles.flash, .92], [.16, roles.core, .9], [.5, roles.glow, .38 * intensity], [1, roles.rim, .03]]);
  radial(ctx, cx, cy, size * .18, [[0, roles.flash, 1], [.56, roles.core, .82], [1, roles.glow, .04]]);
  ctx.strokeStyle = rgba(previewRgb(roles.rim), .34);
  ctx.lineWidth = Math.max(2, size * .012);
  ctx.beginPath();
  ctx.arc(cx, cy, size * .24, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSmokePuff(ctx, width, height, roles, smokeAmount, intensity) {
  ctx.filter = `blur(${Math.max(8, width * .018)}px)`;
  const count = Math.round(7 + smokeAmount * 10);
  for (let i = 0; i < count; i++) {
    const a = seeded(i) * Math.PI * 2;
    const radius = Math.min(width, height) * (.12 + seeded(i + 8) * .14);
    const x = width * (.5 + Math.cos(a) * (.08 + seeded(i + 2) * .22));
    const y = height * (.54 + Math.sin(a) * (.04 + seeded(i + 3) * .16));
    radial(ctx, x, y, radius, [[0, i % 3 ? roles.smoke : roles.accent, .22 * intensity], [1, roles.smoke, 0]]);
  }
  ctx.filter = "none";
  radial(ctx, width * .5, height * .48, Math.min(width, height) * .2, [[0, roles.glow, .24], [1, roles.smoke, 0]]);
}

function drawSparksBurst(ctx, width, height, roles, sparkAmount, intensity) {
  const cx = width * .5;
  const cy = height * .5;
  radial(ctx, cx, cy, Math.min(width, height) * .22, [[0, roles.flash, .9], [.35, roles.core, .48], [1, roles.glow, 0]]);
  const count = Math.round(18 + sparkAmount * 70);
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const a = seeded(i) * Math.PI * 2;
    const len = Math.min(width, height) * (.18 + seeded(i + 1) * .36);
    const inner = Math.min(width, height) * (.06 + seeded(i + 2) * .08);
    const x1 = cx + Math.cos(a) * inner;
    const y1 = cy + Math.sin(a) * inner;
    const x2 = cx + Math.cos(a) * len;
    const y2 = cy + Math.sin(a) * len;
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, rgba(previewRgb(roles.flash), .95 * intensity));
    gradient.addColorStop(1, rgba(previewRgb(i % 2 ? roles.accent : roles.rim), .05));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1 + seeded(i + 5) * 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

function drawBeam(ctx, width, height, roles, sparkAmount, intensity) {
  const y = height * .5;
  const x0 = width * .12;
  const x1 = width * .88;
  ctx.lineCap = "round";
  [70, 38, 16].forEach((lineWidth, i) => {
    ctx.strokeStyle = rgba(previewRgb([roles.glow, roles.core, roles.flash][i]), [.12, .3, .92][i] * intensity);
    ctx.lineWidth = Math.max(2, lineWidth * Math.min(width, height) / 560);
    ctx.beginPath();
    ctx.moveTo(x0, y + height * .05);
    ctx.bezierCurveTo(width * .34, y - height * .16, width * .62, y + height * .15, x1, y - height * .06);
    ctx.stroke();
  });
  const count = Math.round(12 + sparkAmount * 35);
  for (let i = 0; i < count; i++) {
    const t = seeded(i);
    const x = x0 + (x1 - x0) * t;
    const yDot = y + Math.sin(t * Math.PI * 2) * height * .08 + (seeded(i + 4) - .5) * height * .14;
    radial(ctx, x, yDot, 3 + seeded(i + 3) * 7, [[0, roles.flash, .8], [1, roles.accent, 0]]);
  }
}

function drawExplosion(ctx, width, height, roles, smokeAmount, sparkAmount, intensity) {
  const cx = width * .5;
  const cy = height * .52;
  drawSmokePuff(ctx, width, height, roles, smokeAmount * .8, intensity * .9);
  radial(ctx, cx, cy, Math.min(width, height) * .36, [[0, roles.flash, .95], [.22, roles.core, .72], [.58, roles.glow, .3], [1, roles.smoke, 0]]);
  drawSparksBurst(ctx, width, height, roles, sparkAmount * .75, intensity);
  radial(ctx, cx, cy, Math.min(width, height) * .11, [[0, roles.flash, 1], [1, roles.core, 0]]);
}

function drawMagicRing(ctx, width, height, roles, sparkAmount, intensity) {
  const cx = width * .5;
  const cy = height * .5;
  const r = Math.min(width, height) * .28;
  radial(ctx, cx, cy, r * 1.55, [[0, roles.glow, .08], [.55, roles.core, .18], [1, roles.rim, 0]]);
  ctx.lineCap = "round";
  [18, 7, 2].forEach((lineWidth, i) => {
    ctx.strokeStyle = rgba(previewRgb([roles.glow, roles.core, roles.flash][i]), [.2, .7, .95][i] * intensity);
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.arc(cx, cy, r + i * 2, 0, Math.PI * 2);
    ctx.stroke();
  });
  const count = Math.round(10 + sparkAmount * 20);
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2;
    const rr = r + (i % 2 ? 14 : -10);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    radial(ctx, x, y, 5 + seeded(i) * 5, [[0, i % 2 ? roles.accent : roles.flash, .85], [1, roles.rim, 0]]);
  }
}

function updateReadabilityHint(roles) {
  if (!previewControls.hint) return;
  const bg = previewBackgrounds[previewControls.background?.value || "dark"].sample;
  const coreContrast = luminanceContrast(roles.core, bg);
  const glowContrast = luminanceContrast(roles.glow, bg);
  const accentContrast = luminanceContrast(roles.accent, bg);
  const rimContrast = luminanceContrast(roles.rim, bg);
  const maxContrast = Math.max(coreContrast, glowContrast, accentContrast, rimContrast);
  let message = "Strong value contrast";
  if (maxContrast < 1.75) message = "May lose readability on bright backgrounds";
  else if (coreContrast < 2.1 && accentContrast >= 2.1) message = "Hue contrast is strong, but value contrast is low";
  else if (rimContrast < 1.8) message = "Consider darkening the edge/rim color";
  previewControls.hint.textContent = message;
}

function drawVfxPreview() {
  if (!previewState.ctx || !els.preview) return;
  previewState.time += .016;
  const ctx = previewState.ctx;
  const { width, height } = resizePreviewCanvas();
  const roles = Object.fromEntries(previewState.roles.map(role => [role.id, previewRgb(role.rgb)]));
  const intensity = Number(previewControls.intensity?.value || 92) / 100;
  const smokeAmount = Number(previewControls.smoke?.value || 45) / 100;
  const sparkAmount = Number(previewControls.sparks?.value || 58) / 100;
  drawBackground(ctx, width, height);
  ctx.globalCompositeOperation = previewControls.clamp?.checked ? "source-over" : "lighter";
  const mode = previewControls.type?.value || "orb";
  if (mode === "smoke") drawSmokePuff(ctx, width, height, roles, smokeAmount, intensity);
  else if (mode === "sparks") drawSparksBurst(ctx, width, height, roles, sparkAmount, intensity);
  else if (mode === "beam") drawBeam(ctx, width, height, roles, sparkAmount, intensity);
  else if (mode === "explosion") drawExplosion(ctx, width, height, roles, smokeAmount, sparkAmount, intensity);
  else if (mode === "ring") drawMagicRing(ctx, width, height, roles, sparkAmount, intensity);
  else drawGlowOrb(ctx, width, height, roles, intensity);
  ctx.globalCompositeOperation = "source-over";
  requestAnimationFrame(drawVfxPreview);
}

function updateVfxPreviewRoles() {
  if (!els.roleList) return;
  previewState.roles = previewRoles();
  els.roleList.innerHTML = previewState.roles.map(role => `
    <div class="role-item">
      <div class="role-chip" style="background:${role.hex}; color:${role.hex}"></div>
      <div><strong>${role.name}</strong><span>${role.hex} · ${role.note}</span></div>
    </div>
  `).join("");
  updateReadabilityHint(Object.fromEntries(previewState.roles.map(role => [role.id, role.rgb])));
}

function initVfxPreview() {
  if (!els.preview) return;
  const ctx = els.preview.getContext("2d");
  if (!ctx) {
    els.rendererStatus.textContent = "Unavailable";
    return;
  }
  previewState.ctx = ctx;
  els.rendererStatus.textContent = "Canvas 2D";
  Object.values(previewControls).forEach(control => {
    if (control && control !== previewControls.hint) {
      control.addEventListener("input", () => {
        updateReadabilityHint(Object.fromEntries(previewState.roles.map(role => [role.id, role.rgb])));
      });
    }
  });
  if (!previewState.started) {
    previewState.started = true;
    requestAnimationFrame(drawVfxPreview);
  }
}

initReferenceExtractor();
initVfxPreview();
render();
