import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const VIEWBOX = { width: 800, height: 800 };
const gallery = document.querySelector("#gallery");
const examples = [
  {
    id: "rectangle",
    name: "Rectangle",
    minPoints: 4,
    points: [
      { x: 22, y: 24 },
      { x: 78, y: 24 },
      { x: 78, y: 76 },
      { x: 22, y: 76 }
    ],
    shape: "polygon"
  },
  {
    id: "rotated-rect",
    name: "Rotated Rectangle",
    minPoints: 4,
    points: [
      { x: 33, y: 18 },
      { x: 80, y: 38 },
      { x: 67, y: 82 },
      { x: 20, y: 62 }
    ],
    shape: "polygon"
  },
  {
    id: "triangle",
    name: "Triangle",
    minPoints: 3,
    points: [
      { x: 50, y: 14 },
      { x: 84, y: 82 },
      { x: 16, y: 82 }
    ],
    shape: "polygon"
  },
  {
    id: "hexagon",
    name: "Hexagon",
    minPoints: 6,
    points: regularPolygon({ cx: 50, cy: 50, radius: 34, sides: 6, angleOffset: 30 }),
    shape: "polygon"
  },
  {
    id: "circle",
    name: "Circle",
    minPoints: 8,
    points: regularPolygon({ cx: 50, cy: 50, radius: 34, sides: 16, angleOffset: -90 }),
    shape: "circle",
    generator: (count) => regularPolygon({ cx: 50, cy: 50, radius: 34, sides: count, angleOffset: -90 })
  },
  {
    id: "ellipse",
    name: "Ellipse",
    minPoints: 8,
    points: ellipsePoints({ cx: 50, cy: 50, rx: 38, ry: 24, count: 18, angleOffset: -90 }),
    shape: "ellipse",
    generator: (count) => ellipsePoints({ cx: 50, cy: 50, rx: 38, ry: 24, count, angleOffset: -90 })
  },
  {
    id: "star",
    name: "Star",
    minPoints: 10,
    points: starPoints({ cx: 50, cy: 50, outerRadius: 36, innerRadius: 16, tips: 5, angleOffset: -90 }),
    shape: "star"
  },
  {
    id: "notched",
    name: "Notched Shape",
    minPoints: 8,
    points: [
      { x: 18, y: 24 },
      { x: 82, y: 24 },
      { x: 82, y: 50 },
      { x: 62, y: 50 },
      { x: 62, y: 76 },
      { x: 38, y: 76 },
      { x: 38, y: 50 },
      { x: 18, y: 50 }
    ],
    shape: "polygon"
  }
];

for (const example of examples) {
  await addExample(example);
}

async function addExample(example) {
  const image = await imageFromSvg(shapeSvg(example));
  const card = document.createElement("section");
  const header = document.createElement("header");
  const title = document.createElement("h2");
  const meta = document.createElement("div");
  const tools = document.createElement("div");
  const output = document.createElement("output");
  const control = ImgCtrlPts.createImageControlPoints({
    image,
    width: 360,
    value: example.points,
    interactionMode: "hybrid",
    label: true,
    radius: 8,
    padding: 0.1,
    background: true,
    minPoints: example.minPoints,
    annotations: [{ ...centerPoint(example.points), text: "center" }]
  });

  const modeControl = document.createElement("label");
  const modeSelect = interactionModeSelect();
  const displayControl = document.createElement("label");
  const displaySelect = pointDisplaySelect();
  const addButton = button("Add point");
  const removeButton = button("Remove point");
  const resetButton = button("Reset");

  card.className = "shape-card";
  tools.className = "tools";
  modeControl.className = "mode-control";
  modeControl.textContent = "Mode";
  modeControl.append(modeSelect);
  displayControl.className = "mode-control";
  displayControl.textContent = "Handles";
  displayControl.append(displaySelect);
  title.textContent = example.name;
  header.append(title, meta);
  tools.append(modeControl, displayControl, addButton, removeButton, resetButton);
  card.append(header, control, tools, output);
  gallery.append(card);

  modeSelect.addEventListener("change", () => {
    control.setInteractionMode(modeSelect.value);
    render();
  });
  displaySelect.addEventListener("change", () => {
    control.setPointDisplay(displaySelect.value);
    render();
  });
  addButton.addEventListener("click", () => {
    const next = nextPoint(example, control.getValue());
    control.setValue(next);
    render();
  });
  removeButton.addEventListener("click", () => {
    control.removePoint(control.value.length - 1);
    render();
  });
  resetButton.addEventListener("click", () => {
    control.setValue(example.points);
    render();
  });
  control.addEventListener("input", render);

  render();

  function render() {
    const points = control.getValue();
    const center = centerPoint(points);
    control.setAnnotations([{ ...center, text: "center" }], { silent: true });
    meta.textContent = `${control.value.length} points`;
    removeButton.disabled = control.value.length <= example.minPoints;
    output.textContent = JSON.stringify({
      shape: example.id,
      interactionMode: control.interactionMode,
      pointDisplay: control.pointDisplay,
      center: roundPoint(center),
      points: points.map(roundPoint)
    }, null, 2);
  }
}

function shapeSvg(example) {
  const points = example.points.map(percentToSvg);
  const path = pointsToPath(points);
  const guideDots = points
    .map((point, index) => `<circle cx="${point.x}" cy="${point.y}" r="7" fill="#111827"/><text x="${point.x}" y="${point.y - 13}" text-anchor="middle" font-size="16" font-weight="700" fill="#111827">${index + 1}</text>`)
    .join("");
  const shape = groundTruthShape(example, points, path);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEWBOX.width}" height="${VIEWBOX.height}" viewBox="0 0 ${VIEWBOX.width} ${VIEWBOX.height}">
  <rect width="${VIEWBOX.width}" height="${VIEWBOX.height}" fill="#f1f5f9"/>
  ${gridSvg()}
  ${shape}
  <path d="${path}" fill="none" stroke="#0f172a" stroke-width="5" stroke-dasharray="12 9" opacity="0.9"/>
  ${guideDots}
  <text x="40" y="44" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#172033">${example.name}</text>
</svg>`;
}

function groundTruthShape(example, points, path) {
  if (example.shape === "circle") {
    const center = percentToSvg({ x: 50, y: 50 });
    const radius = 34 / 100 * VIEWBOX.width;
    return `<circle cx="${center.x}" cy="${center.y}" r="${radius}" fill="#38bdf8" fill-opacity="0.5" stroke="#0369a1" stroke-width="8"/>`;
  }

  if (example.shape === "ellipse") {
    const center = percentToSvg({ x: 50, y: 50 });
    const rx = 38 / 100 * VIEWBOX.width;
    const ry = 24 / 100 * VIEWBOX.height;
    return `<ellipse cx="${center.x}" cy="${center.y}" rx="${rx}" ry="${ry}" fill="#a78bfa" fill-opacity="0.48" stroke="#6d28d9" stroke-width="8"/>`;
  }

  return `<path d="${path}" fill="#34d399" fill-opacity="0.48" stroke="#047857" stroke-width="8" stroke-linejoin="round"/>`;
}

function nextPoint(example, currentPoints) {
  if (example.generator) {
    return example.generator(currentPoints.length + 1);
  }

  const points = currentPoints.slice();
  let longestIndex = 0;
  let longestLength = -Infinity;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const length = Math.hypot(next.x - current.x, next.y - current.y);
    if (length > longestLength) {
      longestLength = length;
      longestIndex = index;
    }
  }
  const a = points[longestIndex];
  const b = points[(longestIndex + 1) % points.length];
  points.splice(longestIndex + 1, 0, {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2
  });
  return points;
}

function gridSvg() {
  const parts = [];
  for (let value = 80; value < VIEWBOX.width; value += 100) {
    parts.push(`M${value} 48 V${VIEWBOX.height - 48}`);
  }
  for (let value = 80; value < VIEWBOX.height; value += 100) {
    parts.push(`M48 ${value} H${VIEWBOX.width - 48}`);
  }
  return `<path d="${parts.join(" ")}" stroke="#d8e0ea" stroke-width="2"/>`;
}

function regularPolygon({ cx, cy, radius, sides, angleOffset = 0 }) {
  return Array.from({ length: sides }, (_, index) => {
    const angle = (angleOffset + index * 360 / sides) * Math.PI / 180;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius
    };
  });
}

function ellipsePoints({ cx, cy, rx, ry, count, angleOffset = 0 }) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (angleOffset + index * 360 / count) * Math.PI / 180;
    return {
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry
    };
  });
}

function starPoints({ cx, cy, outerRadius, innerRadius, tips, angleOffset = 0 }) {
  return Array.from({ length: tips * 2 }, (_, index) => {
    const angle = (angleOffset + index * 180 / tips) * Math.PI / 180;
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius
    };
  });
}

function pointsToPath(points) {
  return points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ") + " Z";
}

function percentToSvg(point) {
  return {
    x: point.x / 100 * VIEWBOX.width,
    y: point.y / 100 * VIEWBOX.height
  };
}

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load generated shape image."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function roundPoint(point) {
  return {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  };
}

function interactionModeSelect() {
  const select = document.createElement("select");
  const modes = [
    ["hybrid", "Move + edit"],
    ["points", "Edit points"],
    ["shape", "Move shape"],
    ["scale", "Scale center"]
  ];

  for (const [value, label] of modes) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === "hybrid";
    select.append(option);
  }

  return select;
}

function pointDisplaySelect(defaultValue = "numbered") {
  const select = document.createElement("select");
  const modes = [
    ["numbered", "Numbers"],
    ["dots", "Small dots"]
  ];

  for (const [value, label] of modes) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === defaultValue;
    select.append(option);
  }

  return select;
}

function centerPoint(points) {
  const total = points.reduce((sum, point) => ({
    x: sum.x + point.x,
    y: sum.y + point.y
  }), { x: 0, y: 0 });

  return {
    x: total.x / points.length,
    y: total.y / points.length
  };
}

function button(text) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = text;
  return element;
}
