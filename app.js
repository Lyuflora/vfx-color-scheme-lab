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
  gl: null,
  program: null,
  buffer: null,
  uniforms: {},
  roles: null,
  started: false
};

function rgb01(rgb) {
  return rgb.map(v => v / 255);
}

function mixRgb(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function previewRoles() {
  const colors = palette();
  const key = colors[0] || { rgb: hslToRgb(state.hue, state.sat, state.light), hex: rgbToHex(...hslToRgb(state.hue, state.sat, state.light)) };
  const edge = colors[1] || key;
  const accent = colors[2] || edge;
  const smokeSource = colors[colors.length - 1] || key;
  const coreRgb = mixRgb(key.rgb, [255, 255, 255], .28);
  const smokeRgb = mixRgb(smokeSource.rgb, [68, 72, 82], .64);
  return [
    { id: "core", name: "Core Energy", note: "bright inner emission", rgb: coreRgb, hex: rgbToHex(...coreRgb) },
    { id: "glow", name: "Additive Glow", note: "soft bloom body", rgb: key.rgb, hex: key.hex },
    { id: "rim", name: "Rim Light", note: "edge contrast", rgb: edge.rgb, hex: edge.hex },
    { id: "smoke", name: "Volume Smoke", note: "desaturated fade", rgb: smokeRgb, hex: rgbToHex(...smokeRgb) },
    { id: "spark", name: "Sparks", note: "fast accent hits", rgb: accent.rgb, hex: accent.hex || rgbToHex(...accent.rgb) },
    { id: "contact", name: "Contact Color", note: "ground response", rgb: mixRgb(edge.rgb, [255, 255, 255], .12), hex: rgbToHex(...mixRgb(edge.rgb, [255, 255, 255], .12)) }
  ];
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

function createPreviewProgram(gl) {
  const vertex = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
      v_uv = a_position * 0.5 + 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;
  const fragment = `
    precision highp float;
    varying vec2 v_uv;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec3 u_core;
    uniform vec3 u_glow;
    uniform vec3 u_rim;
    uniform vec3 u_smoke;
    uniform vec3 u_spark;
    uniform vec3 u_contact;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float sphereHit(vec3 ro, vec3 rd, vec3 center, float radius) {
      vec3 oc = ro - center;
      float b = dot(oc, rd);
      float c = dot(oc, oc) - radius * radius;
      float h = b * b - c;
      if (h < 0.0) return -1.0;
      return -b - sqrt(h);
    }

    float ring(vec2 uv, float radius, float width) {
      return 1.0 - smoothstep(width, width + 0.015, abs(length(uv) - radius));
    }

    float beam(vec2 uv, float x, float width) {
      return exp(-abs(uv.x - x) / width) * smoothstep(-0.75, 0.18, uv.y) * (1.0 - smoothstep(0.15, 0.78, uv.y));
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / min(u_resolution.x, u_resolution.y);
      vec2 suv = uv;
      suv.x += sin(u_time * 0.22) * 0.04;
      vec3 ro = vec3(0.0, 0.04, 3.1);
      vec3 rd = normalize(vec3(suv * vec2(1.0, 0.86), -1.75));
      vec3 color = vec3(0.012, 0.014, 0.02);

      float floorLine = smoothstep(0.022, 0.0, abs(uv.y + 0.56));
      float floorFade = smoothstep(1.28, 0.1, length(vec2(uv.x * 0.85, uv.y + 0.56)));
      color += u_contact * floorLine * floorFade * 0.55;

      float t = sphereHit(ro, rd, vec3(0.0, 0.0, 0.0), 0.72);
      if (t > 0.0) {
        vec3 p = ro + rd * t;
        vec3 n = normalize(p);
        float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 2.4);
        float bands = 0.5 + 0.5 * sin((atan(n.z, n.x) + u_time * 0.85) * 7.0 + n.y * 9.0);
        float pulse = 0.72 + 0.28 * sin(u_time * 2.2);
        color += u_glow * (0.35 + bands * 0.22) * pulse;
        color += u_core * pow(max(n.y * 0.5 + 0.5, 0.0), 2.2) * 0.85;
        color += u_rim * fresnel * 1.85;
      }

      float halo = exp(-length(uv) * 2.6) * (0.54 + 0.46 * sin(u_time * 1.7));
      color += u_glow * halo * 0.72;
      color += u_rim * ring(vec2(uv.x * 0.92, uv.y + 0.03), 0.82 + sin(u_time * 0.65) * 0.03, 0.018) * 0.95;
      color += u_core * beam(uv, sin(u_time * 0.6) * 0.07, 0.035) * 0.46;

      float smoke = 0.0;
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        vec2 center = vec2(sin(fi * 2.1 + u_time * 0.18) * 0.34, -0.36 + fi * 0.09 + sin(u_time * 0.2 + fi) * 0.025);
        float blob = exp(-dot(uv - center, uv - center) * (2.0 + fi * 0.25));
        smoke += blob * 0.16;
      }
      color = mix(color, u_smoke, clamp(smoke, 0.0, 0.58));

      for (int i = 0; i < 28; i++) {
        float fi = float(i);
        float seed = hash(vec2(fi, fi * 3.17));
        float a = seed * 6.28318 + u_time * (0.35 + hash(vec2(fi, 1.0)) * 0.9);
        float r = 0.62 + hash(vec2(fi, 2.0)) * 0.85;
        vec2 pos = vec2(cos(a) * r, sin(a * 1.2) * r * 0.48 + 0.02);
        float spark = exp(-dot(uv - pos, uv - pos) * 920.0);
        color += u_spark * spark * (0.7 + seed);
      }

      float vignette = smoothstep(1.55, 0.18, length(uv));
      color *= vignette;
      color += pow(max(color - 0.28, 0.0), vec3(1.25)) * 0.5;
      gl_FragColor = vec4(pow(color, vec3(0.82)), 1.0);
    }
  `;
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }
  return program;
}

function initVfxPreview() {
  if (!els.preview) return;
  const gl = els.preview.getContext("webgl", { antialias: true, alpha: false });
  if (!gl) {
    els.rendererStatus.textContent = "Unavailable";
    els.preview.style.display = "none";
    return;
  }
  try {
    const program = createPreviewProgram(gl);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    previewState.gl = gl;
    previewState.program = program;
    previewState.buffer = buffer;
    previewState.uniforms = {
      position: gl.getAttribLocation(program, "a_position"),
      resolution: gl.getUniformLocation(program, "u_resolution"),
      time: gl.getUniformLocation(program, "u_time"),
      core: gl.getUniformLocation(program, "u_core"),
      glow: gl.getUniformLocation(program, "u_glow"),
      rim: gl.getUniformLocation(program, "u_rim"),
      smoke: gl.getUniformLocation(program, "u_smoke"),
      spark: gl.getUniformLocation(program, "u_spark"),
      contact: gl.getUniformLocation(program, "u_contact")
    };
    els.rendererStatus.textContent = "WebGL Live";
    updateVfxPreviewRoles();
    if (!previewState.started) {
      previewState.started = true;
      requestAnimationFrame(drawVfxPreview);
    }
  } catch (error) {
    els.rendererStatus.textContent = "Shader Error";
    console.error(error);
  }
}

function updateVfxPreviewRoles() {
  if (!els.roleList) return;
  const roles = previewRoles();
  previewState.roles = roles;
  els.roleList.innerHTML = roles.map(role => `
    <div class="role-item">
      <div class="role-chip" style="background:${role.hex}; color:${role.hex}"></div>
      <div><strong>${role.name}</strong><span>${role.hex} · ${role.note}</span></div>
    </div>
  `).join("");
}

function drawVfxPreview(time) {
  const { gl, program, buffer, uniforms, roles } = previewState;
  if (!gl || !program || !roles) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = els.preview.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width * dpr));
  const height = Math.max(1, Math.floor(rect.height * dpr));
  if (els.preview.width !== width || els.preview.height !== height) {
    els.preview.width = width;
    els.preview.height = height;
  }
  gl.viewport(0, 0, width, height);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(uniforms.position);
  gl.vertexAttribPointer(uniforms.position, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(uniforms.resolution, width, height);
  gl.uniform1f(uniforms.time, time * 0.001);
  const roleById = Object.fromEntries(roles.map(role => [role.id, role]));
  gl.uniform3fv(uniforms.core, rgb01(roleById.core.rgb));
  gl.uniform3fv(uniforms.glow, rgb01(roleById.glow.rgb));
  gl.uniform3fv(uniforms.rim, rgb01(roleById.rim.rgb));
  gl.uniform3fv(uniforms.smoke, rgb01(roleById.smoke.rgb));
  gl.uniform3fv(uniforms.spark, rgb01(roleById.spark.rgb));
  gl.uniform3fv(uniforms.contact, rgb01(roleById.contact.rgb));
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  requestAnimationFrame(drawVfxPreview);
}

initVfxPreview();
render();
