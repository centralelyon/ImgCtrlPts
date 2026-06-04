import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 800, height: 500 };
const COLORS = [
  "#ef4444",
  "#f59e0b",
  "#84cc16",
  "#14b8a6",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
  "#22c55e",
  "#06b6d4"
];
const INITIAL_CENTERS = [
  { x: 19, y: 23 },
  { x: 45, y: 18 },
  { x: 73, y: 27 },
  { x: 23, y: 58 },
  { x: 54, y: 52 },
  { x: 82, y: 65 },
  { x: 39, y: 83 },
  { x: 66, y: 86 }
];

const gallery = document.querySelector("#gallery");
const videoGenerator = createVideoGenerator();
const imageSource = await imageFromSvg(staticImageSvg());
const videoSource = await videoGenerator.video;

createVoronoiPanel({
  title: "Image Voronoi",
  source: imageSource,
  animate: false,
  centers: INITIAL_CENTERS
});
createVoronoiPanel({
  title: "Video Voronoi",
  source: videoSource,
  animate: true,
  centers: videoObjectCenters(0),
  autoCenters: () => videoObjectCenters(videoGenerator.time())
});

function createVoronoiPanel({ title, source, animate, centers, autoCenters }) {
  const panel = document.createElement("section");
  const header = document.createElement("header");
  const body = document.createElement("div");
  const tools = document.createElement("div");
  const meta = document.createElement("span");
  const output = document.createElement("output");
  const regionCanvas = document.createElement("canvas");
  const control = ImgCtrlPts.createImageControlPoints({
    image: source,
    width: 520,
    value: centers,
    label: (index) => index + 1,
    radius: 8,
    padding: 0.06,
    background: true,
    polygon: false,
    mask: false,
    tooltip: (index, point) => [
      `center ${index + 1}`,
      `x ${point.x.toFixed(1)}%`,
      `y ${point.y.toFixed(1)}%`
    ].join("\n"),
    minPoints: 2,
    annotations: [{ x: 50, y: 50, text: "centers" }],
    animate
  });
  const addButton = button("Add center");
  const removeButton = button("Remove center");
  const resetButton = button("Reset");

  regionCanvas.width = SIZE.width;
  regionCanvas.height = SIZE.height;
  regionCanvas.style.width = "520px";

  panel.className = "panel";
  body.className = "panel-body";
  tools.className = "tools";
  header.append(document.createTextNode(title), meta);
  tools.append(addButton, removeButton, resetButton);
  body.append(control, regionCanvas, tools, output);
  panel.append(header, body);
  gallery.append(panel);

  addButton.addEventListener("click", () => {
    if (autoCenters) {
      return;
    }
    control.addPoint(suggestCenter(control.value.length), { percent: true });
    render();
  });
  removeButton.addEventListener("click", () => {
    if (autoCenters) {
      return;
    }
    control.removePoint(control.value.length - 1);
    render();
  });
  resetButton.addEventListener("click", () => {
    control.setValue(autoCenters ? autoCenters() : centers);
    render();
  });
  control.addEventListener("input", render);

  if (animate) {
    requestAnimationFrame(function loop() {
      render();
      requestAnimationFrame(loop);
    });
  } else {
    render();
  }

  function render() {
    if (autoCenters) {
      control.setValue(autoCenters(), { silent: true });
    }
    const currentCenters = control.getValue();
    const stats = drawVoronoiRegions(regionCanvas, source, currentCenters);
    meta.textContent = `${control.value.length} centers`;
    addButton.disabled = Boolean(autoCenters);
    removeButton.disabled = Boolean(autoCenters) || control.value.length <= 2;
    output.textContent = JSON.stringify({
      centers: currentCenters.map(roundPoint),
      regions: stats
    }, null, 2);
  }
}

function drawVoronoiRegions(canvas, source, centersPct) {
  const context = canvas.getContext("2d");
  const centers = centersPct.map((point) => ({
    x: point.x / 100 * canvas.width,
    y: point.y / 100 * canvas.height
  }));
  const counts = Array(centers.length).fill(0);
  const cell = 5;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  context.save();
  context.globalAlpha = 0.56;

  for (let y = 0; y < canvas.height; y += cell) {
    for (let x = 0; x < canvas.width; x += cell) {
      const index = nearestCenterIndex(x + cell / 2, y + cell / 2, centers);
      counts[index] += cell * cell;
      context.fillStyle = COLORS[index % COLORS.length];
      context.fillRect(x, y, cell, cell);
    }
  }

  context.restore();
  drawVoronoiBoundaries(context, centers, cell);
  drawCenters(context, centers);

  const total = counts.reduce((sum, value) => sum + value, 0);
  return counts.map((area, index) => ({
    id: index + 1,
    color: COLORS[index % COLORS.length],
    area: Number((area / total).toFixed(4))
  }));
}

function drawVoronoiBoundaries(context, centers, cell) {
  context.save();
  context.strokeStyle = "rgba(255, 255, 255, 0.8)";
  context.lineWidth = 1;

  for (let y = cell; y < context.canvas.height; y += cell) {
    for (let x = cell; x < context.canvas.width; x += cell) {
      const current = nearestCenterIndex(x, y, centers);
      const left = nearestCenterIndex(x - cell, y, centers);
      const top = nearestCenterIndex(x, y - cell, centers);
      if (current !== left) {
        context.beginPath();
        context.moveTo(x - cell / 2, y - cell);
        context.lineTo(x - cell / 2, y);
        context.stroke();
      }
      if (current !== top) {
        context.beginPath();
        context.moveTo(x - cell, y - cell / 2);
        context.lineTo(x, y - cell / 2);
        context.stroke();
      }
    }
  }

  context.restore();
}

function drawCenters(context, centers) {
  context.save();
  for (const [index, point] of centers.entries()) {
    context.beginPath();
    context.arc(point.x, point.y, 9, 0, Math.PI * 2);
    context.fillStyle = COLORS[index % COLORS.length];
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = "#ffffff";
    context.stroke();
    context.fillStyle = "#ffffff";
    context.font = "700 12px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(index + 1), point.x, point.y);
  }
  context.restore();
}

function nearestCenterIndex(x, y, centers) {
  let bestIndex = 0;
  let bestDistance = Infinity;
  for (let index = 0; index < centers.length; index += 1) {
    const center = centers[index];
    const distance = (x - center.x) ** 2 + (y - center.y) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }
  return bestIndex;
}

function suggestCenter(index) {
  const angle = index * 2.399963229728653;
  const radius = 8 + (index % 4) * 7;
  return {
    x: Math.max(8, Math.min(92, 50 + Math.cos(angle) * radius)),
    y: Math.max(8, Math.min(92, 50 + Math.sin(angle) * radius))
  };
}

function createVideoGenerator() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const video = document.createElement("video");
  let currentTime = 0;
  const startedAt = performance.now();
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  video.width = SIZE.width;
  video.height = SIZE.height;
  video.muted = true;
  video.autoplay = true;
  video.playsInline = true;
  video.controls = true;

  if (!canvas.captureStream) {
    throw new Error("This browser does not support canvas.captureStream().");
  }

  video.srcObject = canvas.captureStream(30);
  const ready = video.play().then(() => video);

  requestAnimationFrame(function loop(now) {
    currentTime = (now - startedAt) / 1000;
    drawVideoFrame(context, currentTime);
    requestAnimationFrame(loop);
  });

  return {
    video: ready,
    time: () => currentTime
  };
}

function drawVideoFrame(context, time) {
  context.clearRect(0, 0, SIZE.width, SIZE.height);
  context.fillStyle = "#e2e8f0";
  context.fillRect(0, 0, SIZE.width, SIZE.height);
  drawImageGrid(context);
  for (const [index, center] of videoObjectCenters(time).entries()) {
    const x = center.x / 100 * SIZE.width;
    const y = center.y / 100 * SIZE.height;
    context.beginPath();
    context.arc(x, y, 38 + 12 * Math.sin(time + index), 0, Math.PI * 2);
    context.fillStyle = COLORS[index % COLORS.length] + "66";
    context.fill();
  }
  context.fillStyle = "#111827";
  context.font = "700 24px system-ui, sans-serif";
  context.fillText("video source", 28, 42);
  context.font = "700 18px system-ui, sans-serif";
  context.fillText(`${time.toFixed(2)}s`, 28, 72);
}

function videoObjectCenters(time) {
  return Array.from({ length: 7 }, (_, index) => ({
    x: (80 + index * 110 + Math.sin(time * 1.4 + index) * 28) / SIZE.width * 100,
    y: (250 + Math.cos(time * 1.1 + index * 0.7) * 115) / SIZE.height * 100
  }));
}

function staticImageSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}" viewBox="0 0 ${SIZE.width} ${SIZE.height}">
  <rect width="${SIZE.width}" height="${SIZE.height}" fill="#e2e8f0"/>
  <path d="M80 80 H720 M80 180 H720 M80 280 H720 M80 380 H720 M160 48 V452 M320 48 V452 M480 48 V452 M640 48 V452" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="86" y="86" width="218" height="168" rx="12" fill="#38bdf8" opacity="0.58"/>
  <circle cx="522" cy="170" r="92" fill="#f97316" opacity="0.5"/>
  <path d="M504 294 L716 406 L434 436 Z" fill="#22c55e" opacity="0.5"/>
  <circle cx="250" cy="376" r="74" fill="#a78bfa" opacity="0.56"/>
  <text x="28" y="42" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#111827">image source</text>
</svg>`;
}

function drawImageGrid(context) {
  context.save();
  context.strokeStyle = "#cbd5e1";
  context.lineWidth = 2;
  for (let x = 80; x < SIZE.width; x += 80) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, SIZE.height);
    context.stroke();
  }
  for (let y = 80; y < SIZE.height; y += 80) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(SIZE.width, y);
    context.stroke();
  }
  context.restore();
}

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load generated image."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function roundPoint(point) {
  return {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  };
}

function button(text) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = text;
  return element;
}
