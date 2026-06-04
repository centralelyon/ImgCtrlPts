import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 800, height: 500 };
const FPS = 30;
const sourceCanvas = document.createElement("canvas");
const sourceContext = sourceCanvas.getContext("2d");
const video = document.createElement("video");
const videoPanel = document.querySelector("#videoPanel");
const controlPanel = document.querySelector("#controlPanel");
const modelCanvas = document.querySelector("#modelCanvas");
const modelContext = modelCanvas.getContext("2d");
const output = document.querySelector("#value");
const playPause = document.querySelector("#playPause");
const syncNow = document.querySelector("#syncNow");
const autoGroundTruth = document.querySelector("#autoGroundTruth");
const pointCountSelect = document.querySelector("#pointCount");
const speedSelect = document.querySelector("#speed");

let control = null;
let running = true;
let activeStartedAt = performance.now();
let elapsedWhenPaused = 0;
let lastOutput = 0;

sourceCanvas.width = SIZE.width;
sourceCanvas.height = SIZE.height;
modelCanvas.width = SIZE.width;
modelCanvas.height = SIZE.height;
video.width = SIZE.width;
video.height = SIZE.height;
video.muted = true;
video.autoplay = true;
video.playsInline = true;
video.controls = true;

drawGeneratedFrame(0);

if (!sourceCanvas.captureStream) {
  throw new Error("This browser does not support canvas.captureStream().");
}

video.srcObject = sourceCanvas.captureStream(FPS);
videoPanel.append(video);
await video.play();

buildControl();
requestAnimationFrame(tick);

playPause.addEventListener("click", () => setRunning(!running));
video.addEventListener("pause", () => setRunning(false, { syncVideo: false }));
video.addEventListener("play", () => setRunning(true, { syncVideo: false }));
syncNow.addEventListener("click", () => {
  syncControlPoints(snakeTime());
  renderModel();
  renderValue(true);
});
pointCountSelect.addEventListener("change", () => {
  buildControl();
  renderValue(true);
});

function buildControl() {
  const count = pointCount();
  const previous = control;
  control = ImgCtrlPts.createImageControlPoints({
    image: video,
    width: 520,
    value: snakePoints(snakeTime(), count),
    label: (index) => index + 1,
    tooltip: (index, point) => [
      `spine ${index + 1}`,
      `x ${point.x.toFixed(1)}%`,
      `y ${point.y.toFixed(1)}%`
    ].join("\n"),
    segments: segmentPairs(count),
    polygon: false,
    mask: false,
    segmentColor: "#16a34a",
    segmentWidth: 5,
    radius: 7,
    padding: 0.08,
    background: true,
    animate: true,
    minPoints: count,
    maxPoints: count,
    annotations: [{ ...snakePoints(snakeTime(), count)[0], text: "head" }]
  });
  control.addEventListener("input", () => {
    renderModel();
    renderValue(true);
  });
  previous?.stopAnimation?.();
  previous?.remove();
  controlPanel.append(control);
  renderModel();
}

function tick(now) {
  const time = snakeTime(now);
  if (running) {
    drawGeneratedFrame(time);
    if (autoGroundTruth.checked) {
      syncControlPoints(time);
    }
    renderModel();
  }
  renderValue(false, now);
  requestAnimationFrame(tick);
}

function setRunning(nextRunning, options = {}) {
  if (running === nextRunning) {
    return;
  }

  const now = performance.now();
  const syncVideo = options.syncVideo !== false;
  if (!nextRunning) {
    elapsedWhenPaused = animationTime(now);
  }

  running = nextRunning;
  playPause.textContent = running ? "Pause" : "Play";

  if (running) {
    activeStartedAt = now;
    if (syncVideo) {
      video.play();
    }
  } else if (syncVideo) {
    video.pause();
  }
}

function animationTime(now = performance.now()) {
  return running ? elapsedWhenPaused + (now - activeStartedAt) / 1000 : elapsedWhenPaused;
}

function snakeTime(now = performance.now()) {
  return animationTime(now) * Number(speedSelect.value);
}

function syncControlPoints(time) {
  const points = snakePoints(time, pointCount());
  control.setValue(points, { silent: true });
  control.setAnnotations([{ ...points[0], text: "head" }], { silent: true });
}

function drawGeneratedFrame(time) {
  const points = snakePoints(time, pointCount()).map(percentToPx);
  sourceContext.clearRect(0, 0, SIZE.width, SIZE.height);
  drawArena(sourceContext, time);
  drawPellets(sourceContext, time);
  drawSnake(sourceContext, points, {
    edge: "#064e3b",
    body: "#22c55e",
    belly: "#bbf7d0",
    eye: "#111827"
  });
  sourceContext.fillStyle = "#dcfce7";
  sourceContext.font = "800 22px system-ui, sans-serif";
  sourceContext.fillText("snake-game generated video", 28, 42);
  sourceContext.font = "700 18px system-ui, sans-serif";
  sourceContext.fillText(`${time.toFixed(2)}s`, 28, 72);
}

function renderModel() {
  if (control == null) {
    return;
  }
  const points = control.getValue().map(percentToPx);
  modelContext.clearRect(0, 0, SIZE.width, SIZE.height);
  drawArena(modelContext, snakeTime(), { plain: true });
  drawSnake(modelContext, points, {
    edge: "#14532d",
    body: "#16a34a",
    belly: "#dcfce7",
    eye: "#111827"
  });
  for (const [index, point] of points.entries()) {
    modelContext.beginPath();
    modelContext.arc(point.x, point.y, 5, 0, Math.PI * 2);
    modelContext.fillStyle = "#111827";
    modelContext.fill();
    modelContext.fillStyle = "#ffffff";
    modelContext.font = "700 10px system-ui, sans-serif";
    modelContext.textAlign = "center";
    modelContext.textBaseline = "middle";
    modelContext.fillText(String(index + 1), point.x, point.y);
  }
  modelContext.fillStyle = "#172033";
  modelContext.font = "800 18px system-ui, sans-serif";
  modelContext.fillText("model from ImgCtrlPts.value", 28, 38);
}

function snakePoints(time, count) {
  const points = [];
  for (let index = 0; index < count; index += 1) {
    const t = time * 0.92 - index * 0.24;
    const drift = index / Math.max(1, count - 1);
    const x = 50 + 29 * Math.sin(t * 0.92) + 8 * Math.sin(t * 2.3) - drift * 2;
    const y = 50 + 22 * Math.cos(t * 0.76) + 6 * Math.sin(t * 1.9 + 0.8);
    points.push(clampPoint({ x, y }));
  }
  return points;
}

function drawArena(context, time, options = {}) {
  context.save();
  context.fillStyle = options.plain ? "#ecfdf5" : "#052e16";
  context.fillRect(0, 0, SIZE.width, SIZE.height);
  context.strokeStyle = options.plain ? "#bbf7d0" : "rgba(187, 247, 208, 0.18)";
  context.lineWidth = 1;
  const offset = options.plain ? 0 : (time * 28) % 40;
  for (let x = -offset; x <= SIZE.width; x += 40) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, SIZE.height);
    context.stroke();
  }
  for (let y = -offset; y <= SIZE.height; y += 40) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(SIZE.width, y);
    context.stroke();
  }
  context.restore();
}

function drawPellets(context, time) {
  context.save();
  const pellets = [
    { x: 17, y: 26 },
    { x: 83, y: 24 },
    { x: 73, y: 76 },
    { x: 28, y: 82 },
    { x: 52, y: 50 }
  ];
  for (const [index, pellet] of pellets.entries()) {
    const point = percentToPx({
      x: pellet.x + Math.sin(time * 0.6 + index) * 1.2,
      y: pellet.y + Math.cos(time * 0.7 + index) * 1.2
    });
    context.beginPath();
    context.arc(point.x, point.y, 8, 0, Math.PI * 2);
    context.fillStyle = index % 2 === 0 ? "#facc15" : "#f97316";
    context.fill();
  }
  context.restore();
}

function drawSnake(context, points, colors) {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  for (let index = points.length - 1; index > 0; index -= 1) {
    const width = 10 + (points.length - index) / points.length * 20;
    context.beginPath();
    context.moveTo(points[index].x, points[index].y);
    context.lineTo(points[index - 1].x, points[index - 1].y);
    context.strokeStyle = colors.edge;
    context.lineWidth = width + 5;
    context.stroke();
    context.strokeStyle = colors.body;
    context.lineWidth = width;
    context.stroke();
  }

  const head = points[0];
  const neck = points[1] ?? points[0];
  const angle = Math.atan2(head.y - neck.y, head.x - neck.x);
  context.beginPath();
  context.arc(head.x, head.y, 18, 0, Math.PI * 2);
  context.fillStyle = colors.body;
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = colors.edge;
  context.stroke();
  context.beginPath();
  context.arc(head.x - Math.sin(angle) * 6 + Math.cos(angle) * 7, head.y + Math.cos(angle) * 6 + Math.sin(angle) * 7, 3, 0, Math.PI * 2);
  context.arc(head.x + Math.sin(angle) * 6 + Math.cos(angle) * 7, head.y - Math.cos(angle) * 6 + Math.sin(angle) * 7, 3, 0, Math.PI * 2);
  context.fillStyle = colors.eye;
  context.fill();

  for (let index = 3; index < points.length; index += 3) {
    const point = points[index];
    context.beginPath();
    context.arc(point.x, point.y, 4, 0, Math.PI * 2);
    context.fillStyle = colors.belly;
    context.fill();
  }
  context.restore();
}

function renderValue(force = false, now = performance.now()) {
  if (control == null || (!force && now - lastOutput < 220)) {
    return;
  }
  lastOutput = now;
  const points = control.getValue();
  output.textContent = JSON.stringify({
    timeSeconds: Number(animationTime(now).toFixed(3)),
    snakeTime: Number(snakeTime(now).toFixed(3)),
    autoGroundTruth: autoGroundTruth.checked,
    pointCount: points.length,
    head: roundPoint(points[0]),
    tail: roundPoint(points[points.length - 1]),
    points: points.map(roundPoint)
  }, null, 2);
}

function pointCount() {
  return Number(pointCountSelect.value);
}

function segmentPairs(count) {
  return Array.from({ length: Math.max(0, count - 1) }, (_, index) => [index, index + 1]);
}

function percentToPx(point) {
  return {
    x: point.x / 100 * SIZE.width,
    y: point.y / 100 * SIZE.height
  };
}

function clampPoint(point) {
  return {
    x: Math.max(4, Math.min(96, point.x)),
    y: Math.max(5, Math.min(95, point.y))
  };
}

function roundPoint(point) {
  return {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  };
}
