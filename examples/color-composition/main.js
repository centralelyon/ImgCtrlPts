import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 800, height: 520 };
const CHANNELS = [
  { key: "R", name: "red", color: [239, 68, 68], point: { x: 30, y: 33 } },
  { key: "G", name: "green", color: [34, 197, 94], point: { x: 70, y: 34 } },
  { key: "B", name: "blue", color: [59, 130, 246], point: { x: 41, y: 72 } },
  { key: "Y", name: "yellow", color: [250, 204, 21], point: { x: 67, y: 70 } }
];

const baseCanvas = document.createElement("canvas");
const baseContext = baseCanvas.getContext("2d");
const compositionCanvas = document.querySelector("#compositionCanvas");
const compositionContext = compositionCanvas.getContext("2d");
const controlPanel = document.querySelector("#controlPanel");
const upsetPlot = document.querySelector("#upsetPlot");
const output = document.querySelector("#value");
const modeSelect = document.querySelector("#mode");
const shapeSelect = document.querySelector("#shape");
const radiusInput = document.querySelector("#radius");
const radiusValue = document.querySelector("#radiusValue");
const alphaInput = document.querySelector("#alpha");
const alphaValue = document.querySelector("#alphaValue");
const reset = document.querySelector("#reset");

let renderFrame = null;

baseCanvas.width = SIZE.width;
baseCanvas.height = SIZE.height;
compositionCanvas.width = SIZE.width;
compositionCanvas.height = SIZE.height;
drawBase();

const control = ImgCtrlPts.createImageControlPoints({
  image: baseCanvas,
  width: 520,
  value: CHANNELS.map((channel) => channel.point),
  label: (index) => CHANNELS[index].key,
  tooltip: (index, point) => [
    CHANNELS[index].name,
    `x ${point.x.toFixed(1)}%`,
    `y ${point.y.toFixed(1)}%`
  ].join("\n"),
  polygon: false,
  mask: false,
  radius: 9,
  padding: 0.06,
  background: true,
  minPoints: CHANNELS.length,
  maxPoints: CHANNELS.length,
  annotations: [{ x: 50, y: 50, text: "color field" }]
});
controlPanel.append(control);

control.addEventListener("input", requestRender);
for (const input of [modeSelect, shapeSelect, radiusInput, alphaInput]) {
  input.addEventListener("input", requestRender);
}
reset.addEventListener("click", () => {
  control.setValue(CHANNELS.map((channel) => channel.point));
  requestRender();
});

requestRender();

function requestRender() {
  radiusValue.textContent = radiusInput.value;
  alphaValue.textContent = Number(alphaInput.value).toFixed(2);
  if (renderFrame != null) {
    return;
  }
  renderFrame = requestAnimationFrame(() => {
    renderFrame = null;
    renderComposition();
  });
}

function renderComposition() {
  const anchors = control.getValue().map(percentToPx);
  const mode = modeSelect.value;
  const shape = shapeSelect.value;
  const radius = Number(radiusInput.value);
  const alpha = Number(alphaInput.value);
  const imageData = compositionContext.createImageData(SIZE.width, SIZE.height);
  const pixels = imageData.data;
  const intersections = new Map();

  for (let y = 0; y < SIZE.height; y += 1) {
    for (let x = 0; x < SIZE.width; x += 1) {
      const offset = (y * SIZE.width + x) * 4;
      const weights = anchors.map((anchor, index) => shapeWeight(x, y, anchor, radius, shape, index));
      const key = intersectionKey(weights);
      const color = composeColor(weights, mode, alpha);
      if (key !== "") {
        intersections.set(key, (intersections.get(key) ?? 0) + 1);
      }
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
      pixels[offset + 3] = 255;
    }
  }

  compositionContext.putImageData(imageData, 0, 0);
  drawCompositionOverlay(compositionContext, anchors, radius, shape);
  const intersectionRows = intersectionData(intersections);
  renderUpsetPlot(intersectionRows);
  output.textContent = JSON.stringify({
    mode,
    shape,
    radius,
    alpha,
    intersections: intersectionRows.map((row) => ({
      sets: row.keys,
      pixels: row.count,
      percent: Number((row.count * 100 / (SIZE.width * SIZE.height)).toFixed(2))
    })),
    anchors: control.getValue().map((point, index) => ({
      id: CHANNELS[index].key,
      color: CHANNELS[index].name,
      x: Number(point.x.toFixed(2)),
      y: Number(point.y.toFixed(2))
    }))
  }, null, 2);
}

function intersectionKey(weights) {
  return weights
    .map((weight, index) => weight > 0 ? CHANNELS[index].key : "")
    .filter(Boolean)
    .join("");
}

function intersectionData(intersections) {
  return [...intersections.entries()]
    .map(([key, count]) => ({
      key,
      keys: [...key],
      count
    }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

function renderUpsetPlot(rows) {
  const maxCount = Math.max(1, ...rows.map((row) => row.count));
  upsetPlot.replaceChildren(...rows.map((row) => {
    const item = document.createElement("div");
    const sets = document.createElement("div");
    const bar = document.createElement("div");
    const count = document.createElement("div");
    item.className = "upset-row";
    sets.className = "upset-sets";
    bar.className = "upset-bar";
    count.className = "upset-count";
    bar.style.width = `${Math.max(2, row.count * 100 / maxCount)}%`;
    count.textContent = row.count.toLocaleString("en-US");
    sets.replaceChildren(...CHANNELS.map((channel) => {
      const dot = document.createElement("span");
      dot.className = "upset-dot";
      dot.dataset.active = row.keys.includes(channel.key) ? "true" : "false";
      dot.style.background = row.keys.includes(channel.key)
        ? `rgb(${channel.color.join(",")})`
        : "#ffffff";
      dot.title = channel.name;
      return dot;
    }));
    item.append(sets, bar, count);
    return item;
  }));
}

function composeColor(weights, mode, alpha) {
  if (mode === "add") {
    const color = [2, 6, 23];
    for (const [index, weight] of weights.entries()) {
      const amount = weight * alpha;
      color[0] += CHANNELS[index].color[0] * amount;
      color[1] += CHANNELS[index].color[1] * amount;
      color[2] += CHANNELS[index].color[2] * amount;
    }
    return color.map(clampByte);
  }

  if (mode === "subtract") {
    const color = [255, 255, 255];
    for (const [index, weight] of weights.entries()) {
      const amount = weight * alpha;
      color[0] -= (255 - CHANNELS[index].color[0]) * amount;
      color[1] -= (255 - CHANNELS[index].color[1]) * amount;
      color[2] -= (255 - CHANNELS[index].color[2]) * amount;
    }
    return color.map(clampByte);
  }

  const color = [248, 250, 252];
  for (const [index, weight] of weights.entries()) {
    const amount = weight * alpha;
    color[0] = color[0] * (1 - amount) + CHANNELS[index].color[0] * amount;
    color[1] = color[1] * (1 - amount) + CHANNELS[index].color[1] * amount;
    color[2] = color[2] * (1 - amount) + CHANNELS[index].color[2] * amount;
  }
  return color.map(clampByte);
}

function shapeWeight(x, y, anchor, radius, shape, index) {
  if (shape === "squares") {
    const d = Math.max(Math.abs(x - anchor.x), Math.abs(y - anchor.y));
    return softEdge(d, radius);
  }

  if (shape === "triangles") {
    const points = trianglePoints(anchor, radius, -90 + index * 35);
    return pointInTriangle({ x, y }, points[0], points[1], points[2]) ? 1 : 0;
  }

  return softEdge(Math.hypot(x - anchor.x, y - anchor.y), radius);
}

function softEdge(distance, radius) {
  const edge = Math.max(8, radius * 0.28);
  if (distance <= radius - edge) {
    return 1;
  }
  if (distance >= radius) {
    return 0;
  }
  const t = (distance - (radius - edge)) / edge;
  return 1 - t * t * (3 - 2 * t);
}

function drawBase() {
  baseContext.clearRect(0, 0, SIZE.width, SIZE.height);
  baseContext.fillStyle = "#f8fafc";
  baseContext.fillRect(0, 0, SIZE.width, SIZE.height);
  baseContext.strokeStyle = "#d8e0ea";
  baseContext.lineWidth = 1.4;
  for (let x = 80; x < SIZE.width; x += 80) {
    baseContext.beginPath();
    baseContext.moveTo(x, 0);
    baseContext.lineTo(x, SIZE.height);
    baseContext.stroke();
  }
  for (let y = 80; y < SIZE.height; y += 80) {
    baseContext.beginPath();
    baseContext.moveTo(0, y);
    baseContext.lineTo(SIZE.width, y);
    baseContext.stroke();
  }
  baseContext.fillStyle = "#172033";
  baseContext.font = "800 22px system-ui, sans-serif";
  baseContext.fillText("move color anchors", 28, 42);
  baseContext.font = "700 14px system-ui, sans-serif";
  baseContext.fillStyle = "#475467";
  baseContext.fillText("R, G, B, and Y define the merged color field", 28, 68);
}

function drawCompositionOverlay(context, anchors, radius, shape) {
  context.save();
  context.lineWidth = 2;
  context.font = "800 13px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const [index, anchor] of anchors.entries()) {
    context.strokeStyle = `rgb(${CHANNELS[index].color.join(",")})`;
    context.fillStyle = "rgba(255, 255, 255, 0.82)";
    if (shape === "squares") {
      context.strokeRect(anchor.x - radius, anchor.y - radius, radius * 2, radius * 2);
    } else if (shape === "triangles") {
      const points = trianglePoints(anchor, radius, -90 + index * 35);
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      context.lineTo(points[1].x, points[1].y);
      context.lineTo(points[2].x, points[2].y);
      context.closePath();
      context.stroke();
    } else {
      context.beginPath();
      context.arc(anchor.x, anchor.y, radius, 0, Math.PI * 2);
      context.stroke();
    }
    context.beginPath();
    context.arc(anchor.x, anchor.y, 13, 0, Math.PI * 2);
    context.fillStyle = `rgb(${CHANNELS[index].color.join(",")})`;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = "#ffffff";
    context.stroke();
    context.fillStyle = "#ffffff";
    context.fillText(CHANNELS[index].key, anchor.x, anchor.y);
  }
  context.restore();
}

function trianglePoints(anchor, radius, degrees) {
  return [0, 1, 2].map((index) => {
    const angle = (degrees + index * 120) * Math.PI / 180;
    return {
      x: anchor.x + Math.cos(angle) * radius,
      y: anchor.y + Math.sin(angle) * radius
    };
  });
}

function pointInTriangle(point, a, b, c) {
  const d1 = sign(point, a, b);
  const d2 = sign(point, b, c);
  const d3 = sign(point, c, a);
  const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNegative && hasPositive);
}

function sign(p1, p2, p3) {
  return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
}

function percentToPx(point) {
  return {
    x: point.x / 100 * SIZE.width,
    y: point.y / 100 * SIZE.height
  };
}

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}
