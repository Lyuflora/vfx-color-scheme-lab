const wheel = document.querySelector("#colorWheel");
const overlay = document.querySelector("#schemeOverlay");
const wctx = wheel.getContext("2d");
const octx = overlay.getContext("2d");
const state = {
  hue: 346,
  sat: 78,
  light: 56,
  scheme: "complementary",
  dragging: false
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
  look: document.querySelector("#lookLabel")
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
  const info = schemeInfo[state.scheme];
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
}

function setHueFromEvent(event) {
  const rect = overlay.getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  state.hue = Math.round(mod(Math.atan2(y, x) * 180 / Math.PI + 90));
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
  render();
});
els.light.addEventListener("input", () => {
  state.light = Number(els.light.value);
  render();
});
els.scheme.addEventListener("change", () => {
  state.scheme = els.scheme.value;
  render();
});
document.querySelectorAll(".method-tile").forEach(tile => {
  tile.addEventListener("click", () => {
    state.scheme = tile.dataset.scheme;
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

render();
