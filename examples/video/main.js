import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 800, height: 450 };
const FPS = 30;
const POINT_COUNT = 10;
const sourceCanvas = document.createElement("canvas");
const sourceContext = sourceCanvas.getContext("2d");
const video = document.createElement("video");
const output = document.querySelector("#value");
const videoPanel = document.querySelector("#videoPanel");
const controlPanel = document.querySelector("#controlPanel");
const playPause = document.querySelector("#playPause");
const syncNow = document.querySelector("#syncNow");
const autoGroundTruth = document.querySelector("#autoGroundTruth");

let control = null;
let running = true;
let activeStartedAt = performance.now();
let elapsedWhenPaused = 0;
let lastOutput = 0;

sourceCanvas.width = SIZE.width;
sourceCanvas.height = SIZE.height;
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

control = ImgCtrlPts.createImageControlPoints({
  image: video,
  width: 520,
  value: groundTruthPoints(0),
  label: true,
  radius: 8,
  padding: 0.08,
  background: true,
  animate: true,
  minPoints: POINT_COUNT,
  maxPoints: POINT_COUNT,
  annotations: [{ x: 50, y: 50, text: "tracking" }]
});
controlPanel.append(control);

playPause.addEventListener("click", () => {
  setRunning(!running);
});

video.addEventListener("pause", () => setRunning(false, { syncVideo: false }));
video.addEventListener("play", () => setRunning(true, { syncVideo: false }));

syncNow.addEventListener("click", () => {
  syncControlPoints(animationTime());
  renderValue(true);
});

requestAnimationFrame(tick);

function tick(now) {
  const time = animationTime(now);
  if (running) {
    drawGeneratedFrame(time);
    if (autoGroundTruth.checked) {
      syncControlPoints(time);
    }
  }
  renderValue(false, now);
  requestAnimationFrame(tick);
}

function setRunning(nextRunning, options = {}) {
  if (running === nextRunning) {
    return;
  }

  const syncVideo = options.syncVideo !== false;
  const now = performance.now();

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
  } else {
    if (syncVideo) {
      video.pause();
    }
  }
}

function animationTime(now = performance.now()) {
  return running ? elapsedWhenPaused + (now - activeStartedAt) / 1000 : elapsedWhenPaused;
}

function syncControlPoints(time) {
  control.setValue(groundTruthPoints(time), { silent: true });
  control.setAnnotations([{ ...centerPoint(time), text: "tracking" }], { silent: true });
}

function drawGeneratedFrame(time) {
  const points = groundTruthPoints(time).map(percentToPx);
  const center = percentToPx(centerPoint(time));
  const hue = 190 + 45 * Math.sin(time * 0.8);

  sourceContext.clearRect(0, 0, SIZE.width, SIZE.height);
  sourceContext.fillStyle = "#eef2f7";
  sourceContext.fillRect(0, 0, SIZE.width, SIZE.height);
  drawGrid(sourceContext);
  drawPath(sourceContext, points, `hsla(${hue}, 74%, 50%, 0.5)`, "#0f5268", 8);
  drawCenterTrail(sourceContext, time);
  sourceContext.fillStyle = "#111827";
  sourceContext.font = "700 22px system-ui, sans-serif";
  sourceContext.fillText("generated ground-truth video", 28, 42);
  sourceContext.font = "700 18px system-ui, sans-serif";
  sourceContext.fillText(`${time.toFixed(2)}s`, 28, 72);

  for (const [index, point] of points.entries()) {
    sourceContext.beginPath();
    sourceContext.arc(point.x, point.y, 7, 0, Math.PI * 2);
    sourceContext.fillStyle = "#111827";
    sourceContext.fill();
    sourceContext.fillStyle = "#ffffff";
    sourceContext.font = "700 11px system-ui, sans-serif";
    sourceContext.textAlign = "center";
    sourceContext.textBaseline = "middle";
    sourceContext.fillText(String(index + 1), point.x, point.y);
  }

  sourceContext.beginPath();
  sourceContext.arc(center.x, center.y, 5, 0, Math.PI * 2);
  sourceContext.fillStyle = "#dc2626";
  sourceContext.fill();
}

function groundTruthPoints(time) {
  const center = centerPoint(time);
  const rotation = -90 + time * 36;
  const outerRadius = 15 + 2.5 * Math.sin(time * 1.4);
  const innerRadius = 7 + 2 * Math.cos(time * 1.1);

  return Array.from({ length: POINT_COUNT }, (_, index) => {
    const angle = (rotation + index * 360 / POINT_COUNT) * Math.PI / 180;
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const wobble = 1 + 0.08 * Math.sin(time * 2 + index);
    return {
      x: center.x + Math.cos(angle) * radius * wobble,
      y: center.y + Math.sin(angle) * radius * wobble * 1.18
    };
  });
}

function centerPoint(time) {
  return {
    x: 50 + 20 * Math.sin(time * 0.65),
    y: 50 + 13 * Math.cos(time * 0.9)
  };
}

function drawGrid(context) {
  context.save();
  context.strokeStyle = "#d8e0ea";
  context.lineWidth = 1.5;
  for (let x = 80; x < SIZE.width; x += 80) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, SIZE.height);
    context.stroke();
  }
  for (let y = 75; y < SIZE.height; y += 75) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(SIZE.width, y);
    context.stroke();
  }
  context.restore();
}

function drawCenterTrail(context, time) {
  context.save();
  context.strokeStyle = "rgba(220, 38, 38, 0.34)";
  context.lineWidth = 4;
  context.beginPath();
  for (let index = 0; index <= 80; index += 1) {
    const trailTime = time - (80 - index) * 0.06;
    const point = percentToPx(centerPoint(trailTime));
    if (index === 0) {
      context.moveTo(point.x, point.y);
    } else {
      context.lineTo(point.x, point.y);
    }
  }
  context.stroke();
  context.restore();
}

function drawPath(context, points, fill, stroke, lineWidth) {
  context.save();
  context.beginPath();
  for (const [index, point] of points.entries()) {
    if (index === 0) {
      context.moveTo(point.x, point.y);
    } else {
      context.lineTo(point.x, point.y);
    }
  }
  context.closePath();
  context.fillStyle = fill;
  context.strokeStyle = stroke;
  context.lineWidth = lineWidth;
  context.lineJoin = "round";
  context.fill();
  context.stroke();
  context.restore();
}

function renderValue(force = false, now = performance.now()) {
  if (!force && now - lastOutput < 180) {
    return;
  }
  lastOutput = now;
  output.textContent = JSON.stringify({
    timeSeconds: Number(animationTime(now).toFixed(3)),
    autoGroundTruth: autoGroundTruth.checked,
    points: control.getValue().map(roundPoint)
  }, null, 2);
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
