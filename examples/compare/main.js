import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";
import { selectFlat } from "https://cdn.jsdelivr.net/gh/centralelyon/selectflat@main/selectflat.js";

const SIZE = { width: 800, height: 520 };
const CELL_SIZE = 7;
const FALLBACK_COLORS = ["#0ea5e9", "#8b5cf6", "#22c55e", "#f97316", "#ec4899", "#eab308"];
const selectorPanel = document.querySelector("#selectorPanel");
const selectedPanel = document.querySelector("#selectedPanel");
const overlapPanel = document.querySelector("#overlapPanel");
const aggregateCanvas = document.querySelector("#aggregateCanvas");
const aggregateContext = aggregateCanvas.getContext("2d");
const selectedMeta = document.querySelector("#selectedMeta");
const aggregateMeta = document.querySelector("#aggregateMeta");
const output = document.querySelector("#value");
const addSelected = document.querySelector("#addSelected");
const removeSelected = document.querySelector("#removeSelected");
const aggregateAll = document.querySelector("#aggregateAll");
const clearAggregate = document.querySelector("#clearAggregate");
const saveSelected = document.querySelector("#saveSelected");

const fileIndex = await fetchJson("files.json");
const annotations = await loadAnnotations(fileIndex);
const sceneImage = await imageFromSvg(sceneSvg());
let activeId = annotations.find((annotation) => annotation.id === "desk_top_a")?.id ?? annotations[0].id;
let committedId = activeId;
let aggregateIds = new Set(["desk_top_a", "desk_top_b"].filter((id) => annotations.some((annotation) => annotation.id === id)));
let overlapRegions = [];

const selector = selectFlat({
  title: "Point-set JSON files from files.json",
  description: "preview",
  output: true,
  value: activeId,
  options: annotations.map((annotation, index) => ({
    label: String(index + 1).padStart(2, "0"),
    value: annotation.id
  })),
  layout: {
    size: "1.7rem",
    gap: "0.2rem",
    direction: "row",
    wrap: true
  }
});
selectorPanel.append(selector);

const selectedControl = ImgCtrlPts.createImageControlPoints({
  image: sceneImage,
  width: 520,
  value: activeAnnotation().points,
  label: true,
  tooltip: (index, point) => [
    `${activeAnnotation().label} point ${index + 1}`,
    `x ${point.x.toFixed(1)}%`,
    `y ${point.y.toFixed(1)}%`
  ].join("\n"),
  radius: 8,
  padding: 0.06,
  background: true,
  polygon: true,
  mask: false,
  minPoints: 3,
  maxPoints: 8,
  annotations: [{ ...centroid(activeAnnotation().points), text: activeAnnotation().label }]
});
selectedPanel.append(selectedControl);

const overlapControl = ImgCtrlPts.createImageControlPoints({
  image: aggregateCanvas,
  width: 520,
  value: [],
  label: (index) => index + 1,
  tooltip: (index) => {
    const region = overlapRegions[index];
    return region == null
      ? `overlap ${index + 1}`
      : [
        `overlap ${index + 1}`,
        `${region.maxCount} layers`,
        `${region.areaPx.toFixed(0)} px2`
      ].join("\n");
  },
  drawMode: "points",
  polygon: false,
  mask: false,
  locked: true,
  radius: 9,
  padding: 0.06,
  background: false,
  minPoints: 0,
  maxPoints: 64,
  theme: {
    point: "#dc2626",
    selectedPoint: "#991b1b",
    pointLabel: "#ffffff"
  },
  ariaLabel: "Frozen overlap control points"
});
overlapPanel.append(overlapControl);

selector.addEventListener("input", () => {
  activeId = selector.value;
  loadActiveAnnotation();
});
selector.addEventListener("change", () => {
  activeId = selector.value;
  committedId = activeId;
  loadActiveAnnotation();
});
selectedControl.addEventListener("input", () => {
  drawAggregate();
  renderValue({ dirty: true });
});
addSelected.addEventListener("click", () => {
  aggregateIds.add(activeId);
  drawAggregate();
  renderValue({ added: activeId });
});
removeSelected.addEventListener("click", () => {
  aggregateIds.delete(activeId);
  drawAggregate();
  renderValue({ removed: activeId });
});
aggregateAll.addEventListener("click", () => {
  aggregateIds = new Set(annotations.map((annotation) => annotation.id));
  drawAggregate();
  renderValue({ aggregated: "all" });
});
clearAggregate.addEventListener("click", () => {
  aggregateIds.clear();
  drawAggregate();
  renderValue({ cleared: true });
});
saveSelected.addEventListener("click", () => {
  activeAnnotation().points = selectedControl.getValue();
  drawAggregate();
  renderValue({ saved: activeId });
});

loadActiveAnnotation();

function loadActiveAnnotation() {
  const annotation = activeAnnotation();
  selectedControl.setValue(annotation.points, { silent: true });
  selectedControl.setAnnotations([{ ...centroid(annotation.points), text: annotation.label }], { silent: true });
  selectedControl.redraw();
  drawAggregate();
  renderValue();
}

function drawAggregate() {
  aggregateContext.clearRect(0, 0, SIZE.width, SIZE.height);
  aggregateContext.drawImage(sceneImage, 0, 0, SIZE.width, SIZE.height);

  const aggregated = aggregateAnnotations();
  for (const annotation of aggregated) {
    drawPolygon(aggregateContext, currentPoints(annotation), {
      fill: annotation.color,
      stroke: annotation.color,
      alpha: 0.22,
      lineWidth: 2
    });
  }

  overlapRegions = drawOverlapHeatmap(aggregateContext, aggregated);
  overlapControl.setValue(overlapRegions.map((region) => region.point), { silent: true });
  overlapControl.redraw();

  selectedMeta.textContent = `${annotationIndex(activeAnnotation()) + 1}/${annotations.length}`;
  aggregateMeta.textContent = `${aggregated.length} sets, ${overlapRegions.length} overlap regions`;
}

function drawOverlapHeatmap(context, aggregated) {
  if (aggregated.length < 2) {
    return [];
  }

  const columns = Math.ceil(SIZE.width / CELL_SIZE);
  const rows = Math.ceil(SIZE.height / CELL_SIZE);
  const counts = Array.from({ length: rows }, () => Array(columns).fill(0));

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const point = {
        x: Math.min(SIZE.width - 1, column * CELL_SIZE + CELL_SIZE / 2),
        y: Math.min(SIZE.height - 1, row * CELL_SIZE + CELL_SIZE / 2)
      };
      let count = 0;
      for (const annotation of aggregated) {
        if (pointInPolygon(point, currentPoints(annotation).map(percentToPx))) {
          count += 1;
        }
      }
      counts[row][column] = count;
    }
  }

  context.save();
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const count = counts[row][column];
      if (count < 2) {
        continue;
      }
      context.fillStyle = heatColor(count, aggregated.length);
      context.fillRect(column * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    }
  }
  context.restore();

  return overlapComponents(counts)
    .sort((a, b) => b.areaPx - a.areaPx)
    .slice(0, 24);
}

function overlapComponents(counts) {
  const rows = counts.length;
  const columns = counts[0]?.length ?? 0;
  const seen = Array.from({ length: rows }, () => Array(columns).fill(false));
  const regions = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      if (seen[row][column] || counts[row][column] < 2) {
        continue;
      }

      const queue = [{ row, column }];
      let cursor = 0;
      let cells = 0;
      let sumX = 0;
      let sumY = 0;
      let maxCount = 0;
      seen[row][column] = true;

      while (cursor < queue.length) {
        const cell = queue[cursor];
        cursor += 1;
        const count = counts[cell.row][cell.column];
        const x = cell.column * CELL_SIZE + CELL_SIZE / 2;
        const y = cell.row * CELL_SIZE + CELL_SIZE / 2;
        cells += 1;
        sumX += x;
        sumY += y;
        maxCount = Math.max(maxCount, count);

        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nextRow = cell.row + dr;
          const nextColumn = cell.column + dc;
          if (
            nextRow < 0 ||
            nextColumn < 0 ||
            nextRow >= rows ||
            nextColumn >= columns ||
            seen[nextRow][nextColumn] ||
            counts[nextRow][nextColumn] < 2
          ) {
            continue;
          }
          seen[nextRow][nextColumn] = true;
          queue.push({ row: nextRow, column: nextColumn });
        }
      }

      if (cells >= 4) {
        regions.push({
          point: pxToPercent({ x: sumX / cells, y: sumY / cells }),
          cells,
          areaPx: cells * CELL_SIZE * CELL_SIZE,
          maxCount
        });
      }
    }
  }

  return regions;
}

function renderValue(status = {}) {
  const annotation = activeAnnotation();
  output.textContent = JSON.stringify({
    filesIndex: "files.json",
    activeId,
    committedId,
    activeFile: annotation.file,
    activeLabel: annotation.label,
    activePoints: selectedControl.getValue().map(roundPoint),
    aggregatedIds: [...aggregateIds],
    overlapRegions: overlapRegions.map((region) => ({
      point: roundPoint(region.point),
      cells: region.cells,
      areaPx: Number(region.areaPx.toFixed(0)),
      maxCount: region.maxCount
    })),
    status
  }, null, 2);
}

async function loadAnnotations(index) {
  const entries = index
    .filter((entry) => entry.type === "file" && entry.name.endsWith(".json"));
  return Promise.all(entries.map(async (entry, index) => {
    const annotation = await fetchJson(entryUrl(entry));
    const points = annotation.points ?? annotation.calibration?.srcPct1 ?? annotation.srcPct1;
    if (!Array.isArray(points) || points.length < 3) {
      throw new Error(`${entry.name} must contain points or calibration.srcPct1.`);
    }
    const id = annotation.id ?? entry.name.replace(/\.json$/i, "");
    return {
      ...annotation,
      id,
      label: annotation.label ?? id.replace(/_/g, " "),
      shape: annotation.shape ?? (points.length === 3 ? "triangle" : "quad"),
      color: annotation.color ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length],
      file: entry.name,
      points: points.map((point) => ({ x: Number(point.x), y: Number(point.y) }))
    };
  }));
}

function entryUrl(entry) {
  const rawPath = String(entry.path ?? "");
  const normalized = rawPath === "." || rawPath === "/" || rawPath === ""
    ? ""
    : rawPath.replace(/^\.?\//, "").replace(/^\/+/, "");
  const prefix = normalized === "" || normalized.endsWith("/") ? normalized : `${normalized}/`;
  return `${prefix}${entry.name}`;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`);
  }
  return response.json();
}

function activeAnnotation() {
  return annotations.find((annotation) => annotation.id === activeId) ?? annotations[0];
}

function aggregateAnnotations() {
  return annotations.filter((annotation) => aggregateIds.has(annotation.id));
}

function currentPoints(annotation) {
  return annotation.id === activeId ? selectedControl.getValue() : annotation.points;
}

function annotationIndex(annotation) {
  return annotations.findIndex((candidate) => candidate.id === annotation.id);
}

function drawPolygon(context, points, style) {
  const pixels = points.map(percentToPx);
  context.save();
  context.beginPath();
  for (const [index, point] of pixels.entries()) {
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

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const current = polygon[index];
    const last = polygon[previous];
    const intersects = current.y > point.y !== last.y > point.y &&
      point.x < (last.x - current.x) * (point.y - current.y) / (last.y - current.y) + current.x;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

function heatColor(count, total) {
  const ratio = Math.min(1, (count - 1) / Math.max(1, total - 1));
  if (ratio > 0.66) {
    return "rgba(220, 38, 38, 0.76)";
  }
  if (ratio > 0.34) {
    return "rgba(249, 115, 22, 0.68)";
  }
  return "rgba(250, 204, 21, 0.58)";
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

function sceneSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}" viewBox="0 0 ${SIZE.width} ${SIZE.height}">
  <rect width="${SIZE.width}" height="${SIZE.height}" fill="#e8edf4"/>
  <path d="M0 0 H800 L590 118 L218 118 Z" fill="#dbe4f0"/>
  <path d="M218 118 H590 L708 388 H102 Z" fill="#f8fafc"/>
  <path d="M102 388 H708 L800 520 H0 Z" fill="#d6dce7"/>
  <path d="M0 0 L218 118 L102 388 L0 520 Z" fill="#d2dbe8"/>
  <path d="M800 0 L590 118 L708 388 L800 520 Z" fill="#c8d2e2"/>
  <path d="M94 116 L280 96 L284 228 L96 242 Z" fill="#ede9fe" stroke="#8b5cf6" stroke-width="5"/>
  <path d="M356 150 L505 154 L494 260 L348 254 Z" fill="#dbeafe" stroke="#2563eb" stroke-width="8"/>
  <path d="M206 300 L516 289 L627 370 L146 383 Z" fill="#fed7aa" stroke="#ea580c" stroke-width="8"/>
  <path d="M146 383 L627 370 L600 451 L163 459 Z" fill="#fdba74" stroke="#c2410c" stroke-width="6"/>
  <path d="M564 334 L698 338 L714 402 L543 397 Z" fill="#fce7f3" stroke="#db2777" stroke-width="6"/>
  <path d="M412 8 L500 68 L348 70 Z" fill="#fef3c7" stroke="#ca8a04" stroke-width="5"/>
  <path d="M0 426 L274 392 L572 520 H0 Z" fill="#bbf7d0" opacity="0.5"/>
  <path d="M0 0 L218 118 M800 0 L590 118 M102 388 H708 M218 118 L102 388 M590 118 L708 388" stroke="#94a3b8" stroke-width="2" fill="none"/>
  <text x="28" y="42" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#172033">compare JSON point sets</text>
  <text x="28" y="70" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#475467">annotations loaded from files.json via Flatdir-style entries</text>
</svg>`;
}

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load generated compare scene."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function percentToPx(point) {
  return {
    x: point.x / 100 * SIZE.width,
    y: point.y / 100 * SIZE.height
  };
}

function pxToPercent(point) {
  return {
    x: point.x / SIZE.width * 100,
    y: point.y / SIZE.height * 100
  };
}

function roundPoint(point) {
  return {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  };
}
