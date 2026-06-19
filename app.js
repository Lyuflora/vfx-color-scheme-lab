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
  look: document.querySelector("#lookLabel"),
  preview: document.querySelector("#vfxPreview"),
  rendererStatus: document.querySelector("#rendererStatus"),
  roleList: document.querySelector("#roleList")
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
  updateVfxPreviewRoles();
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

initVfxPreview();
render();
