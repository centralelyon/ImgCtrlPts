import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 900, height: 560 };
const gallery = document.querySelector("#gallery");
const views = [
  {
    id: "top-plan",
    name: "Top Plan",
    constraintLabel: "polygon region",
    points: [
      { x: 14, y: 18 },
      { x: 86, y: 18 },
      { x: 86, y: 82 },
      { x: 14, y: 82 }
    ],
    constraint: {
      type: "polygon",
      points: [
        { x: 14, y: 18 },
        { x: 86, y: 18 },
        { x: 86, y: 82 },
        { x: 14, y: 82 }
      ]
    },
    polygon: true
  },
  {
    id: "player-side",
    name: "Player Side",
    constraintLabel: "perspective table area",
    points: [
      { x: 10, y: 73 },
      { x: 90, y: 73 },
      { x: 72, y: 34 },
      { x: 28, y: 34 }
    ],
    constraint: {
      type: "polygon",
      points: [
        { x: 8, y: 76 },
        { x: 92, y: 76 },
        { x: 72, y: 32 },
        { x: 28, y: 32 }
      ]
    },
    polygon: true
  },
  {
    id: "right-sideline",
    name: "Right Sideline",
    constraintLabel: "edge path",
    points: [
      { x: 79, y: 78 },
      { x: 70, y: 65 },
      { x: 60, y: 52 },
      { x: 48, y: 38 }
    ],
    constraint: {
      type: "path",
      points: [
        { x: 79, y: 78 },
        { x: 69, y: 64 },
        { x: 58, y: 50 },
        { x: 47, y: 36 }
      ]
    },
    polygon: false
  },
  {
    id: "end-line",
    name: "End Line",
    constraintLabel: "stroke samples",
    points: [
      { x: 18, y: 69 },
      { x: 38, y: 66 },
      { x: 62, y: 66 },
      { x: 82, y: 69 }
    ],
    constraint: {
      type: "path",
      points: [
        { x: 18, y: 69 },
        { x: 38, y: 66 },
        { x: 62, y: 66 },
        { x: 82, y: 69 }
      ]
    },
    polygon: false
  }
];

for (const view of views) {
  await addView(view);
}

async function addView(view) {
  const image = await imageFromSvg(tableSvg(view));
  const card = document.createElement("section");
  const header = document.createElement("header");
  const title = document.createElement("h2");
  const constraint = document.createElement("div");
  const output = document.createElement("output");
  const control = ImgCtrlPts.createImageControlPoints({
    image,
    width: 390,
    value: view.points,
    constraint: view.constraint,
    interactionMode: "hybrid",
    label: true,
    tooltip: (index, point) => [
      `point ${index + 1}`,
      `x ${point.x.toFixed(1)}%`,
      `y ${point.y.toFixed(1)}%`
    ].join("\n"),
    drawMode: view.polygon ? "polygon" : "segments",
    polygon: view.polygon,
    mask: false,
    segments: view.polygon ? [] : segmentPairs(view.points.length),
    segmentColor: "#f97316",
    segmentWidth: 4,
    radius: 7,
    padding: 0.06,
    background: true,
    minPoints: view.points.length,
    maxPoints: view.points.length,
    theme: {
      constraintFill: "rgba(249, 115, 22, 0.12)",
      constraintStroke: "rgba(194, 65, 12, 0.9)",
      point: "#111827",
      selectedPoint: "#dc2626",
      polygon: "#0f766e"
    }
  });

  card.className = "view-card";
  constraint.className = "constraint";
  title.textContent = view.name;
  constraint.textContent = view.constraintLabel;
  header.append(title, constraint);
  card.append(header, control, output);
  gallery.append(card);

  control.addEventListener("input", render);
  render();

  function render() {
    output.textContent = JSON.stringify({
      view: view.id,
      constraint: control.getConstraint(),
      points: control.getValue().map(roundPoint)
    }, null, 2);
  }
}

function tableSvg(view) {
  const table = tableShape(view);
  const path = view.constraint.type === "path"
    ? pathFromPoints(view.constraint.points)
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}" viewBox="0 0 ${SIZE.width} ${SIZE.height}">
  <defs>
    <linearGradient id="floor" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#f8fafc"/>
      <stop offset="1" stop-color="#dbe4ef"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE.width}" height="${SIZE.height}" fill="#eef2f7"/>
  <rect x="0" y="0" width="${SIZE.width}" height="${SIZE.height}" fill="url(#floor)"/>
  ${table}
  ${path ? `<path d="${path}" fill="none" stroke="#f97316" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>` : ""}
  <text x="36" y="48" font-family="system-ui, sans-serif" font-size="26" font-weight="800" fill="#172033">${view.name}</text>
</svg>`;
}

function tableShape(view) {
  if (view.id === "top-plan") {
    return `<rect x="126" y="101" width="648" height="358" rx="8" fill="#0f766e" stroke="#0f172a" stroke-width="8"/>
  <line x1="450" y1="101" x2="450" y2="459" stroke="#ffffff" stroke-width="5"/>
  <line x1="126" y1="280" x2="774" y2="280" stroke="#ffffff" stroke-width="4"/>
  <line x1="122" y1="280" x2="778" y2="280" stroke="#172033" stroke-width="14" opacity="0.55"/>`;
  }

  if (view.id === "player-side") {
    return `<path d="M72 426 L828 426 L648 179 L252 179 Z" fill="#0f766e" stroke="#0f172a" stroke-width="8" stroke-linejoin="round"/>
  <path d="M252 179 L648 179" stroke="#ffffff" stroke-width="5"/>
  <path d="M72 426 L828 426" stroke="#ffffff" stroke-width="5"/>
  <path d="M450 426 L450 179" stroke="#ffffff" stroke-width="4"/>
  <path d="M249 173 L651 173" stroke="#172033" stroke-width="12" opacity="0.58"/>`;
  }

  if (view.id === "right-sideline") {
    return `<path d="M717 437 L423 202 L62 307 L352 466 Z" fill="#0f766e" stroke="#0f172a" stroke-width="8" stroke-linejoin="round"/>
  <path d="M423 202 L62 307" stroke="#ffffff" stroke-width="5"/>
  <path d="M717 437 L352 466" stroke="#ffffff" stroke-width="5"/>
  <path d="M423 202 L352 466" stroke="#ffffff" stroke-width="4"/>
  <path d="M729 444 L416 195" stroke="#f97316" stroke-width="8" opacity="0.38"/>`;
  }

  return `<path d="M157 386 C271 368 633 368 743 386 L795 443 C636 414 265 414 105 443 Z" fill="#0f766e" stroke="#0f172a" stroke-width="8" stroke-linejoin="round"/>
  <path d="M157 386 C271 368 633 368 743 386" stroke="#ffffff" stroke-width="5"/>
  <path d="M105 443 C265 414 636 414 795 443" stroke="#ffffff" stroke-width="5"/>
  <path d="M450 373 L450 427" stroke="#ffffff" stroke-width="4"/>
  <path d="M157 386 C271 368 633 368 743 386" stroke="#f97316" stroke-width="8" opacity="0.36"/>`;
}

function pathFromPoints(points) {
  return points
    .map((point, index) => {
      const x = point.x / 100 * SIZE.width;
      const y = point.y / 100 * SIZE.height;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function segmentPairs(count) {
  return Array.from({ length: Math.max(0, count - 1) }, (_, index) => [index, index + 1]);
}

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load table tennis view."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function roundPoint(point) {
  return {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  };
}
