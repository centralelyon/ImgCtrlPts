import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";
import { selectFlat } from "https://cdn.jsdelivr.net/gh/centralelyon/selectflat@main/selectflat.js";

const SIZE = { width: 800, height: 520 };
const CATEGORY_COLORS = {
  room: "#0ea5e9",
  wall: "#8b5cf6",
  floor: "#22c55e",
  furniture: "#f97316",
  object: "#ec4899",
  triangle: "#eab308"
};
const ORIGINAL_SURFACES = [
  surface("back-wall", "Back wall", "room", "trapezoid", [[28, 17], [72, 17], [82, 77], [18, 77]]),
  surface("ceiling-plane", "Ceiling plane", "room", "quad", [[0, 0], [100, 0], [72, 17], [28, 17]]),
  surface("floor-plane", "Floor plane", "room", "quad", [[18, 77], [82, 77], [100, 100], [0, 100]]),
  surface("left-wall", "Left wall", "room", "quad", [[0, 0], [28, 17], [18, 77], [0, 100]]),
  surface("right-wall", "Right wall", "room", "quad", [[72, 17], [100, 0], [100, 100], [82, 77]]),
  surface("window-left", "Left window pane", "wall", "rect", [[34, 24], [47, 24.8], [46.6, 42.6], [33.2, 41.6]]),
  surface("window-right", "Right window pane", "wall", "rect", [[49.2, 25], [62.5, 26], [64.1, 44.2], [48.6, 43]]),
  surface("window-top", "Window transom", "wall", "rect", [[34.4, 20.8], [61.4, 22.2], [62.5, 26], [34, 24]]),
  surface("door-panel", "Door panel", "wall", "rect", [[69.2, 33.2], [78.2, 36], [78.8, 73.4], [67.2, 70.6]]),
  surface("door-window", "Door window", "wall", "square", [[71.4, 39], [76.3, 40.4], [76.4, 49.4], [70.9, 48.4]]),
  surface("picture-frame", "Picture frame", "wall", "rect", [[18, 28.2], [28.2, 26.6], [29.2, 39.2], [18.4, 40.2]]),
  surface("picture-canvas", "Picture canvas", "wall", "rect", [[19.4, 30], [26.8, 29], [27.4, 37.3], [19.8, 38]]),
  surface("left-cabinet-front", "Left cabinet front", "furniture", "rect", [[11.5, 56.2], [28.4, 53.2], [28.2, 74.7], [11, 82]]),
  surface("left-cabinet-top", "Left cabinet top", "furniture", "quad", [[12.2, 51.2], [28.3, 48.2], [31, 53.3], [11.5, 56.2]]),
  surface("left-cabinet-side", "Left cabinet side", "furniture", "quad", [[28.4, 53.2], [31, 53.3], [31.1, 71.2], [28.2, 74.7]]),
  surface("sofa-back", "Sofa back", "furniture", "quad", [[26.2, 50.4], [49.2, 51.4], [48.1, 61.2], [28.1, 62.2]]),
  surface("sofa-seat", "Sofa seat", "furniture", "quad", [[28.1, 62.2], [48.1, 61.2], [53, 70], [25.4, 72.2]]),
  surface("sofa-left-arm", "Sofa left arm", "furniture", "quad", [[23.2, 58], [28.1, 62.2], [25.4, 72.2], [20.8, 69.6]]),
  surface("table-top", "Coffee table top", "furniture", "quad", [[42, 62], [60.2, 64], [66.9, 72.3], [37.3, 70.1]]),
  surface("table-front", "Coffee table front", "furniture", "quad", [[37.3, 70.1], [66.9, 72.3], [65.8, 80.4], [36.1, 78.4]]),
  surface("table-side", "Coffee table side", "furniture", "quad", [[60.2, 64], [66.9, 72.3], [65.8, 80.4], [59, 72.1]]),
  surface("rug-center", "Rug center", "floor", "quad", [[29, 79.2], [66, 80.2], [77, 94.2], [18, 94.1]]),
  surface("rug-left-triangle", "Rug left triangle", "triangle", "triangle", [[18, 94.1], [29, 79.2], [36, 93.8]]),
  surface("rug-right-triangle", "Rug right triangle", "triangle", "triangle", [[66, 80.2], [77, 94.2], [59, 94]]),
  surface("floor-tile-01", "Floor tile 01", "floor", "quad", [[18, 77], [32, 77.5], [26.5, 88.5], [7, 88.4]]),
  surface("floor-tile-02", "Floor tile 02", "floor", "quad", [[32, 77.5], [47, 77.8], [46, 88.8], [26.5, 88.5]]),
  surface("floor-tile-03", "Floor tile 03", "floor", "quad", [[47, 77.8], [63, 77.9], [66.5, 89], [46, 88.8]]),
  surface("floor-tile-04", "Floor tile 04", "floor", "quad", [[63, 77.9], [82, 77], [92.5, 88.2], [66.5, 89]]),
  surface("floor-tile-05", "Floor tile 05", "floor", "quad", [[7, 88.4], [26.5, 88.5], [18, 100], [0, 100]]),
  surface("floor-tile-06", "Floor tile 06", "floor", "quad", [[26.5, 88.5], [46, 88.8], [43, 100], [18, 100]]),
  surface("floor-tile-07", "Floor tile 07", "floor", "quad", [[46, 88.8], [66.5, 89], [72, 100], [43, 100]]),
  surface("floor-tile-08", "Floor tile 08", "floor", "quad", [[66.5, 89], [92.5, 88.2], [100, 100], [72, 100]]),
  surface("shelf-face", "Shelf face", "furniture", "rect", [[36.8, 49.8], [58.6, 50.7], [60.8, 54.4], [36.1, 53.3]]),
  surface("shelf-left-square", "Shelf left square", "furniture", "square", [[39.3, 42.8], [45.7, 43.1], [45.4, 49.1], [39, 48.9]]),
  surface("shelf-right-square", "Shelf right square", "furniture", "square", [[50.5, 43.2], [56.5, 43.6], [57, 49.4], [50.7, 49.1]]),
  surface("lamp-shade-left", "Lamp shade left", "triangle", "triangle", [[82.5, 47.5], [89.4, 58.8], [76.7, 58.4]]),
  surface("lamp-shade-right", "Lamp shade right", "triangle", "triangle", [[85.8, 45.8], [93.5, 58.3], [89.4, 58.8]]),
  surface("plant-pot", "Plant pot front", "object", "trapezoid", [[78.1, 76.5], [88, 75], [86.1, 86.5], [79.7, 87.1]]),
  surface("plant-leaf-01", "Plant leaf 01", "triangle", "triangle", [[82.2, 67.2], [77, 58.4], [80.8, 74.2]]),
  surface("plant-leaf-02", "Plant leaf 02", "triangle", "triangle", [[84, 66.5], [91.4, 59.2], [85.7, 74.1]]),
  surface("ceiling-panel-left", "Ceiling panel left", "wall", "quad", [[8, 0], [34, 0], [39, 8.5], [23.5, 10.5]]),
  surface("ceiling-panel-right", "Ceiling panel right", "wall", "quad", [[66, 0], [92, 0], [76.5, 10.7], [61, 8.4]])
];

const surfaces = ORIGINAL_SURFACES.map(cloneSurface);
const selectorPanel = document.querySelector("#selectorPanel");
const controlPanel = document.querySelector("#controlPanel");
const overviewCanvas = document.querySelector("#overviewCanvas");
const overviewContext = overviewCanvas.getContext("2d");
const selectionMeta = document.querySelector("#selectionMeta");
const output = document.querySelector("#value");
const savePoints = document.querySelector("#savePoints");
const resetSurface = document.querySelector("#resetSurface");
const showAll = document.querySelector("#showAll");
const interactionMode = document.querySelector("#interactionMode");
const pointDisplay = document.querySelector("#pointDisplay");
const sceneImage = await imageFromSvg(indoorSceneSvg());
let activeId = surfaces[0].id;
let committedId = activeId;
let showAllAnnotations = true;

const selector = selectFlat({
  title: "Surface index",
  description: "selected",
  output: true,
  value: activeId,
  options: surfaces.map((surfaceItem, index) => ({
    label: String(index + 1).padStart(2, "0"),
    value: surfaceItem.id
  })),
  layout: {
    size: "1.7rem",
    gap: "0.2rem",
    direction: "row",
    wrap: true
  }
});
selectorPanel.append(selector);

const control = ImgCtrlPts.createImageControlPoints({
  image: sceneImage,
  width: 520,
  value: activeSurface().points,
  interactionMode: interactionMode.value,
  pointDisplay: pointDisplay.value,
  label: true,
  tooltip: (index, point) => [
    `${activeSurface().label} point ${index + 1}`,
    `x ${point.x.toFixed(1)}%`,
    `y ${point.y.toFixed(1)}%`
  ].join("\n"),
  radius: 8,
  padding: 0.06,
  background: true,
  minPoints: 3,
  maxPoints: 8,
  annotations: [{ ...centroid(activeSurface().points), text: "selected" }]
});
controlPanel.append(control);

selector.addEventListener("input", () => {
  activeId = selector.value;
  loadActiveSurface({ silent: true });
});
selector.addEventListener("change", () => {
  committedId = selector.value;
  activeId = committedId;
  loadActiveSurface({ silent: true });
});
control.addEventListener("input", () => {
  drawOverview();
  renderValue({ dirty: true });
});
savePoints.addEventListener("click", () => {
  activeSurface().points = control.getValue();
  committedId = activeId;
  drawOverview();
  renderValue({ saved: true });
});
resetSurface.addEventListener("click", () => {
  const original = ORIGINAL_SURFACES.find((surfaceItem) => surfaceItem.id === activeId);
  activeSurface().points = original.points.map((point) => ({ ...point }));
  loadActiveSurface();
});
showAll.addEventListener("click", () => {
  showAllAnnotations = !showAllAnnotations;
  showAll.textContent = showAllAnnotations ? "Hide all" : "Show all";
  drawOverview();
});
interactionMode.addEventListener("change", () => {
  control.setInteractionMode(interactionMode.value);
  renderValue();
});
pointDisplay.addEventListener("change", () => {
  control.setPointDisplay(pointDisplay.value);
  renderValue();
});

showAll.textContent = "Hide all";
loadActiveSurface();

function loadActiveSurface(options = {}) {
  const current = activeSurface();
  control.setValue(current.points, { silent: true });
  control.setAnnotations([{ ...centroid(current.points), text: current.label }], { silent: true });
  if (!options.silent) {
    control.redraw();
  }
  drawOverview();
  renderValue();
}

function drawOverview() {
  overviewContext.clearRect(0, 0, SIZE.width, SIZE.height);
  overviewContext.drawImage(sceneImage, 0, 0, SIZE.width, SIZE.height);

  const selectedPoints = control.getValue();
  if (showAllAnnotations) {
    for (const surfaceItem of surfaces) {
      if (surfaceItem.id === activeId) {
        continue;
      }
      drawSurface(overviewContext, surfaceItem.points, {
        fill: colorFor(surfaceItem),
        stroke: colorFor(surfaceItem),
        alpha: 0.13,
        lineWidth: 1.5
      });
      drawLabel(overviewContext, surfaceItem.points, surfaceIndex(surfaceItem) + 1, "#334155");
    }
  }

  drawSurface(overviewContext, selectedPoints, {
    fill: colorFor(activeSurface()),
    stroke: "#111827",
    alpha: 0.44,
    lineWidth: 4
  });
  drawVertices(overviewContext, selectedPoints);

  selectionMeta.textContent = `${surfaceIndex(activeSurface()) + 1}/${surfaces.length} ${activeSurface().shape}`;
}

function renderValue(status = {}) {
  const current = activeSurface();
  output.textContent = JSON.stringify({
    activeId,
    committedId,
    label: current.label,
    category: current.category,
    shape: current.shape,
    interactionMode: control.interactionMode,
    pointDisplay: control.pointDisplay,
    status,
    points: control.getValue().map(roundPoint),
    annotatedSurfaces: surfaces.length
  }, null, 2);
}

function drawSurface(context, points, style) {
  const pixelPoints = points.map(percentToPx);
  context.save();
  context.beginPath();
  for (const [index, point] of pixelPoints.entries()) {
    if (index === 0) {
      context.moveTo(point.x, point.y);
    } else {
      context.lineTo(point.x, point.y);
    }
  }
  context.closePath();
  context.fillStyle = style.fill;
  context.globalAlpha = style.alpha;
  context.fill();
  context.globalAlpha = 1;
  context.strokeStyle = style.stroke;
  context.lineWidth = style.lineWidth;
  context.lineJoin = "round";
  context.stroke();
  context.restore();
}

function drawVertices(context, points) {
  context.save();
  context.font = "800 11px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const [index, point] of points.map(percentToPx).entries()) {
    context.beginPath();
    context.arc(point.x, point.y, 8, 0, Math.PI * 2);
    context.fillStyle = "#111827";
    context.fill();
    context.fillStyle = "#ffffff";
    context.fillText(String(index + 1), point.x, point.y);
  }
  context.restore();
}

function drawLabel(context, points, label, color) {
  const center = percentToPx(centroid(points));
  context.save();
  context.beginPath();
  context.arc(center.x, center.y, 9, 0, Math.PI * 2);
  context.fillStyle = "rgba(255, 255, 255, 0.82)";
  context.fill();
  context.strokeStyle = color;
  context.lineWidth = 1.4;
  context.stroke();
  context.fillStyle = color;
  context.font = "800 9px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(label), center.x, center.y);
  context.restore();
}

function indoorSceneSvg() {
  const surfaceMarkup = surfaces
    .map((surfaceItem) => `<path d="${pathFromPct(surfaceItem.points)}" fill="${colorFor(surfaceItem)}" fill-opacity="0.22" stroke="${colorFor(surfaceItem)}" stroke-width="1.2" stroke-linejoin="round"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}" viewBox="0 0 ${SIZE.width} ${SIZE.height}">
  <rect width="${SIZE.width}" height="${SIZE.height}" fill="#e8edf4"/>
  <path d="${pathFromPct(points("0,0 100,0 72,17 28,17"))}" fill="#dfe7f2"/>
  <path d="${pathFromPct(points("0,0 28,17 18,77 0,100"))}" fill="#d9e3ef"/>
  <path d="${pathFromPct(points("72,17 100,0 100,100 82,77"))}" fill="#cfd9e8"/>
  <path d="${pathFromPct(points("28,17 72,17 82,77 18,77"))}" fill="#f4f7fb"/>
  <path d="${pathFromPct(points("18,77 82,77 100,100 0,100"))}" fill="#d8dde7"/>
  <path d="M${px(18, 77)} L${px(82, 77)} M${px(28, 17)} L${px(18, 77)} M${px(72, 17)} L${px(82, 77)}" stroke="#9aa7bb" stroke-width="2.4" fill="none"/>
  ${surfaceMarkup}
  <path d="${pathFromPct(points("0,100 18,77 82,77 100,100"))}" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="10 8"/>
  <path d="M${px(29, 79.2)} L${px(18, 94.1)} M${px(66, 80.2)} L${px(77, 94.2)} M${px(47, 77.8)} L${px(43, 100)}" stroke="#94a3b8" stroke-width="1.5" fill="none"/>
  <text x="28" y="42" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#172033">pre-annotated indoor scene</text>
  <text x="28" y="70" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#475467">${surfaces.length} surface polygons</text>
</svg>`;
}

function surface(id, label, category, shape, coordinates) {
  return {
    id,
    label,
    category,
    shape,
    points: coordinates.map(([x, y]) => ({ x, y }))
  };
}

function cloneSurface(surfaceItem) {
  return {
    ...surfaceItem,
    points: surfaceItem.points.map((point) => ({ ...point }))
  };
}

function activeSurface() {
  return surfaces.find((surfaceItem) => surfaceItem.id === activeId) ?? surfaces[0];
}

function surfaceIndex(surfaceItem) {
  return surfaces.findIndex((candidate) => candidate.id === surfaceItem.id);
}

function colorFor(surfaceItem) {
  return CATEGORY_COLORS[surfaceItem.category] ?? "#64748b";
}

function centroid(points) {
  const total = points.reduce((sum, point) => ({
    x: sum.x + point.x,
    y: sum.y + point.y
  }), { x: 0, y: 0 });
  return {
    x: total.x / points.length,
    y: total.y / points.length
  };
}

function pathFromPct(pointsValue) {
  return pointsValue.map((point, index) => {
    const pixel = percentToPx(point);
    return `${index === 0 ? "M" : "L"}${pixel.x.toFixed(1)} ${pixel.y.toFixed(1)}`;
  }).join(" ") + " Z";
}

function points(value) {
  return value.split(" ").map((pair) => {
    const [x, y] = pair.split(",").map(Number);
    return { x, y };
  });
}

function px(x, y) {
  const point = percentToPx({ x, y });
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
}

function percentToPx(point) {
  return {
    x: point.x / 100 * SIZE.width,
    y: point.y / 100 * SIZE.height
  };
}

function roundPoint(point) {
  return {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  };
}

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load generated indoor scene SVG."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}
