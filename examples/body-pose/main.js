import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 800, height: 600 };
const FPS = 30;
const BODY_25 = [
  "Nose",
  "Neck",
  "RShoulder",
  "RElbow",
  "RWrist",
  "LShoulder",
  "LElbow",
  "LWrist",
  "MidHip",
  "RHip",
  "RKnee",
  "RAnkle",
  "LHip",
  "LKnee",
  "LAnkle",
  "REye",
  "LEye",
  "REar",
  "LEar",
  "LBigToe",
  "LSmallToe",
  "LHeel",
  "RBigToe",
  "RSmallToe",
  "RHeel"
];
const BODY_25_EDGES = [
  [1, 8],
  [1, 2],
  [2, 3],
  [3, 4],
  [1, 5],
  [5, 6],
  [6, 7],
  [8, 9],
  [9, 10],
  [10, 11],
  [8, 12],
  [12, 13],
  [13, 14],
  [0, 1],
  [0, 15],
  [15, 17],
  [0, 16],
  [16, 18],
  [14, 19],
  [19, 20],
  [14, 21],
  [11, 22],
  [22, 23],
  [11, 24]
];

const sourceCanvas = document.createElement("canvas");
const sourceContext = sourceCanvas.getContext("2d");
const video = document.createElement("video");
const skeletonCanvas = document.querySelector("#skeletonCanvas");
const skeletonContext = skeletonCanvas.getContext("2d");
const videoPanel = document.querySelector("#videoPanel");
const controlPanel = document.querySelector("#controlPanel");
const output = document.querySelector("#value");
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
skeletonCanvas.width = SIZE.width;
skeletonCanvas.height = SIZE.height;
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
  value: posePoints(0),
  label: (index) => index,
  tooltip: (index) => `${index}: ${BODY_25[index]}`,
  segments: BODY_25_EDGES,
  polygon: false,
  mask: false,
  segmentColor: "#7c3aed",
  segmentWidth: 3,
  radius: 7,
  padding: 0.08,
  background: true,
  animate: true,
  minPoints: BODY_25.length,
  maxPoints: BODY_25.length,
  annotations: [{ ...posePoints(0)[1], text: "BODY_25" }]
});
controlPanel.append(control);
control.addEventListener("input", () => {
  renderSkeleton();
  renderValue(true);
});

playPause.addEventListener("click", () => setRunning(!running));
video.addEventListener("pause", () => setRunning(false, { syncVideo: false }));
video.addEventListener("play", () => setRunning(true, { syncVideo: false }));
syncNow.addEventListener("click", () => {
  syncPose(animationTime());
  renderSkeleton();
  renderValue(true);
});

renderSkeleton();
requestAnimationFrame(tick);

function tick(now) {
  const time = animationTime(now);
  if (running) {
    drawGeneratedFrame(time);
    if (autoGroundTruth.checked) {
      syncPose(time);
    }
    renderSkeleton();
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

function syncPose(time) {
  const points = posePoints(time);
  control.setValue(points, { silent: true });
  control.setAnnotations([{ ...points[1], text: "BODY_25" }], { silent: true });
}

function drawGeneratedFrame(time) {
  const points = posePoints(time).map(percentToPx);
  sourceContext.clearRect(0, 0, SIZE.width, SIZE.height);
  sourceContext.fillStyle = "#eef2f7";
  sourceContext.fillRect(0, 0, SIZE.width, SIZE.height);
  drawScene(sourceContext, time);
  drawSkeleton(sourceContext, points, {
    edge: "#0f5268",
    joint: "#111827",
    label: "#ffffff",
    lineWidth: 8,
    radius: 7
  });
  sourceContext.fillStyle = "#111827";
  sourceContext.font = "700 22px system-ui, sans-serif";
  sourceContext.fillText("generated BODY_25 walking video", 28, 42);
  sourceContext.font = "700 18px system-ui, sans-serif";
  sourceContext.fillText(`${time.toFixed(2)}s`, 28, 72);
}

function renderSkeleton() {
  const points = control.getValue().map(percentToPx);
  skeletonContext.clearRect(0, 0, SIZE.width, SIZE.height);
  skeletonContext.fillStyle = "#f8fafc";
  skeletonContext.fillRect(0, 0, SIZE.width, SIZE.height);
  drawScene(skeletonContext, animationTime(), { minimal: true });
  drawSkeleton(skeletonContext, points, {
    edge: "#7c3aed",
    joint: "#111827",
    label: "#ffffff",
    lineWidth: 7,
    radius: 7
  });
  skeletonContext.fillStyle = "#344054";
  skeletonContext.font = "700 18px system-ui, sans-serif";
  skeletonContext.fillText("derived from ImgCtrlPts.value", 28, 38);
}

function posePoints(time) {
  const phase = time * Math.PI * 2 * 0.88;
  const cx = 50 + 7 * Math.sin(time * 0.45);
  const bob = 1.1 * Math.sin(phase * 2);
  const lean = 1.2 * Math.sin(phase);
  const points = Array.from({ length: BODY_25.length }, () => ({ x: cx, y: 50 }));

  points[8] = { x: cx, y: 59 + bob };
  points[1] = { x: cx + lean * 0.45, y: 35 + bob };
  points[0] = { x: cx + lean * 0.85, y: 25 + bob };
  points[15] = { x: points[0].x - 2.1, y: points[0].y - 1.3 };
  points[16] = { x: points[0].x + 2.1, y: points[0].y - 1.3 };
  points[17] = { x: points[0].x - 4.3, y: points[0].y + 0.4 };
  points[18] = { x: points[0].x + 4.3, y: points[0].y + 0.4 };

  points[2] = { x: cx - 9.5 + lean * 0.25, y: 37 + bob };
  points[5] = { x: cx + 9.5 + lean * 0.25, y: 37 + bob };
  applyArm(points, 2, 3, 4, phase + Math.PI, -1);
  applyArm(points, 5, 6, 7, phase, 1);

  points[9] = { x: cx - 6.4, y: 61 + bob };
  points[12] = { x: cx + 6.4, y: 61 + bob };
  applyLeg(points, 9, 10, 11, 22, 23, 24, phase, -1);
  applyLeg(points, 12, 13, 14, 19, 20, 21, phase + Math.PI, 1);

  return points.map(clampPoint);
}

function applyArm(points, shoulderIndex, elbowIndex, wristIndex, phase, side) {
  const shoulder = points[shoulderIndex];
  const swing = Math.sin(phase);
  points[elbowIndex] = {
    x: shoulder.x + side * (5.5 + 3 * swing),
    y: shoulder.y + 11.5
  };
  points[wristIndex] = {
    x: shoulder.x + side * (8.5 + 6.5 * swing),
    y: shoulder.y + 24
  };
}

function applyLeg(points, hipIndex, kneeIndex, ankleIndex, bigToeIndex, smallToeIndex, heelIndex, phase, side) {
  const hip = points[hipIndex];
  const swing = Math.sin(phase);
  const lift = Math.max(0, swing) * 3.6;
  const planted = Math.max(0, -swing);
  points[kneeIndex] = {
    x: hip.x + side * (2.4 + 6.8 * swing),
    y: hip.y + 15.5 - lift
  };
  points[ankleIndex] = {
    x: hip.x + side * (3.5 + 10.5 * swing),
    y: hip.y + 31 - lift * 0.7
  };
  points[bigToeIndex] = {
    x: points[ankleIndex].x + side * (5.8 + planted * 2),
    y: points[ankleIndex].y + 2.4
  };
  points[smallToeIndex] = {
    x: points[ankleIndex].x + side * (4.1 + planted * 1.7),
    y: points[ankleIndex].y + 4.2
  };
  points[heelIndex] = {
    x: points[ankleIndex].x - side * 2.6,
    y: points[ankleIndex].y + 2
  };
}

function drawScene(context, time, options = {}) {
  context.save();
  context.strokeStyle = "#d8e0ea";
  context.lineWidth = 1.4;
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
  context.strokeStyle = options.minimal ? "#c7d2fe" : "#64748b";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, SIZE.height * 0.93);
  context.lineTo(SIZE.width, SIZE.height * 0.93);
  context.stroke();
  if (!options.minimal) {
    context.fillStyle = "#cbd5e1";
    for (let x = -80 + (time * 60) % 80; x < SIZE.width + 80; x += 80) {
      context.fillRect(x, SIZE.height * 0.93 + 16, 36, 5);
    }
  }
  context.restore();
}

function drawSkeleton(context, points, style) {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = style.edge;
  context.lineWidth = style.lineWidth;
  for (const [a, b] of BODY_25_EDGES) {
    context.beginPath();
    context.moveTo(points[a].x, points[a].y);
    context.lineTo(points[b].x, points[b].y);
    context.stroke();
  }

  for (const [index, point] of points.entries()) {
    context.beginPath();
    context.arc(point.x, point.y, style.radius, 0, Math.PI * 2);
    context.fillStyle = style.joint;
    context.fill();
    context.fillStyle = style.label;
    context.font = "700 10px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(index), point.x, point.y);
  }
  context.restore();
}

function renderValue(force = false, now = performance.now()) {
  if (!force && now - lastOutput < 220) {
    return;
  }
  lastOutput = now;
  output.textContent = JSON.stringify({
    timeSeconds: Number(animationTime(now).toFixed(3)),
    autoGroundTruth: autoGroundTruth.checked,
    body25: body25FromControlPoints()
  }, null, 2);
}

function body25FromControlPoints() {
  return Object.fromEntries(control.getValue().map((point, index) => [
    `${index}_${BODY_25[index]}`,
    roundPoint(point)
  ]));
}

function percentToPx(point) {
  return {
    x: point.x / 100 * SIZE.width,
    y: point.y / 100 * SIZE.height
  };
}

function clampPoint(point) {
  return {
    x: Math.max(3, Math.min(97, point.x)),
    y: Math.max(3, Math.min(97, point.y))
  };
}

function roundPoint(point) {
  return {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  };
}
