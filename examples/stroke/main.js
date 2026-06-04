import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 800, height: 500 };
const MAX_POINTS = 48;
const sourceCanvas = document.createElement("canvas");
const sourceContext = sourceCanvas.getContext("2d");
const drawCanvas = document.querySelector("#drawCanvas");
const drawContext = drawCanvas.getContext("2d");
const resultCanvas = document.querySelector("#resultCanvas");
const resultContext = resultCanvas.getContext("2d");
const controlPanel = document.querySelector("#controlPanel");
const output = document.querySelector("#value");
const sampleCountSelect = document.querySelector("#sampleCount");
const resample = document.querySelector("#resample");
const defaultStroke = document.querySelector("#defaultStroke");
const clear = document.querySelector("#clear");

let rawStroke = defaultRawStroke();
let draftStroke = [];
let drawing = false;

sourceCanvas.width = SIZE.width;
sourceCanvas.height = SIZE.height;
drawCanvas.width = SIZE.width;
drawCanvas.height = SIZE.height;
resultCanvas.width = SIZE.width;
resultCanvas.height = SIZE.height;

drawStrokeImage(rawStroke);

const control = ImgCtrlPts.createImageControlPoints({
  image: sourceCanvas,
  width: 520,
  value: sampleStroke(rawStroke, sampleCount()),
  label: true,
  tooltip: (index, point) => [
    `sample ${index + 1}`,
    `x ${point.x.toFixed(1)}%`,
    `y ${point.y.toFixed(1)}%`
  ].join("\n"),
  segments: segmentPairs(MAX_POINTS),
  polygon: false,
  mask: false,
  segmentColor: "#0ea5e9",
  segmentWidth: 4,
  radius: 7,
  padding: 0.08,
  background: true,
  minPoints: 0,
  maxPoints: MAX_POINTS,
  annotations: [{ x: 50, y: 50, text: "sampled" }]
});
controlPanel.append(control);

control.addEventListener("input", renderResult);
sampleCountSelect.addEventListener("change", () => {
  resampleCurrentStroke();
});
resample.addEventListener("click", resampleCurrentStroke);
defaultStroke.addEventListener("click", () => {
  rawStroke = defaultRawStroke();
  drawStrokeImage(rawStroke);
  resampleCurrentStroke();
});
clear.addEventListener("click", () => {
  rawStroke = [];
  draftStroke = [];
  drawStrokeImage(rawStroke);
  control.setValue([]);
  control.redraw();
  renderResult();
});

drawCanvas.addEventListener("pointerdown", (event) => {
  drawing = true;
  draftStroke = [canvasPoint(event, drawCanvas)];
  drawCanvas.setPointerCapture?.(event.pointerId);
  drawStrokeImage(draftStroke, { draft: true });
  event.preventDefault();
});

drawCanvas.addEventListener("pointermove", (event) => {
  if (!drawing) {
    return;
  }
  const point = canvasPoint(event, drawCanvas);
  const previous = draftStroke[draftStroke.length - 1];
  if (previous == null || Math.hypot(point.x - previous.x, point.y - previous.y) >= 3) {
    draftStroke.push(point);
    drawStrokeImage(draftStroke, { draft: true });
  }
  event.preventDefault();
});

drawCanvas.addEventListener("pointerup", finishStroke);
drawCanvas.addEventListener("pointercancel", finishStroke);

renderResult();

function finishStroke(event) {
  if (!drawing) {
    return;
  }
  drawing = false;
  drawCanvas.releasePointerCapture?.(event.pointerId);
  if (draftStroke.length >= 2) {
    rawStroke = draftStroke.slice();
    drawStrokeImage(rawStroke);
    resampleCurrentStroke();
  }
  event.preventDefault();
}

function resampleCurrentStroke() {
  const points = sampleStroke(rawStroke, sampleCount());
  control.setValue(points);
  control.setAnnotations(points.length > 0 ? [{ ...points[0], text: "start" }] : [], { silent: true });
  control.redraw();
  renderResult();
}

function drawStrokeImage(points, options = {}) {
  for (const context of [sourceContext, drawContext]) {
    context.clearRect(0, 0, SIZE.width, SIZE.height);
    drawGrid(context);
    if (points.length > 0) {
      drawPolyline(context, points, {
        color: options.draft ? "#0369a1" : "#0f172a",
        width: options.draft ? 5 : 7,
        alpha: options.draft ? 0.75 : 0.88
      });
    }
    context.fillStyle = "#172033";
    context.font = "800 22px system-ui, sans-serif";
    context.fillText("draw a stroke, release to sample", 28, 42);
  }
}

function renderResult() {
  const points = control.getValue();
  const pixelPoints = points.map(percentToPx);
  resultContext.clearRect(0, 0, SIZE.width, SIZE.height);
  resultContext.fillStyle = "#f8fafc";
  resultContext.fillRect(0, 0, SIZE.width, SIZE.height);
  drawGrid(resultContext);
  if (rawStroke.length > 1) {
    drawPolyline(resultContext, rawStroke, {
      color: "#94a3b8",
      width: 5,
      alpha: 0.55
    });
  }
  if (pixelPoints.length > 1) {
    drawPolyline(resultContext, pixelPoints, {
      color: "#0284c7",
      width: 6,
      alpha: 0.92
    });
  }
  for (const [index, point] of pixelPoints.entries()) {
    resultContext.beginPath();
    resultContext.arc(point.x, point.y, 7, 0, Math.PI * 2);
    resultContext.fillStyle = "#111827";
    resultContext.fill();
    resultContext.fillStyle = "#ffffff";
    resultContext.font = "700 10px system-ui, sans-serif";
    resultContext.textAlign = "center";
    resultContext.textBaseline = "middle";
    resultContext.fillText(String(index + 1), point.x, point.y);
  }
  resultContext.fillStyle = "#172033";
  resultContext.font = "800 18px system-ui, sans-serif";
  resultContext.fillText("edited point sequence", 28, 38);

  output.textContent = JSON.stringify({
    requestedSamples: sampleCount(),
    rawStrokePoints: rawStroke.length,
    sampledPoints: points.length,
    pathLengthPixels: Number(pathLength(rawStroke).toFixed(1)),
    points: points.map(roundPoint)
  }, null, 2);
}

function sampleStroke(points, count) {
  if (points.length === 0) {
    return [];
  }
  if (points.length === 1 || count <= 1) {
    return [pxToPercent(points[0])];
  }

  const distances = [0];
  for (let index = 1; index < points.length; index += 1) {
    distances[index] = distances[index - 1] + Math.hypot(
      points[index].x - points[index - 1].x,
      points[index].y - points[index - 1].y
    );
  }
  const total = distances[distances.length - 1];
  if (total === 0) {
    return Array.from({ length: count }, () => pxToPercent(points[0]));
  }

  const samples = [];
  let segmentIndex = 1;
  for (let sampleIndex = 0; sampleIndex < count; sampleIndex += 1) {
    const target = total * sampleIndex / Math.max(1, count - 1);
    while (segmentIndex < distances.length - 1 && distances[segmentIndex] < target) {
      segmentIndex += 1;
    }
    const previousDistance = distances[segmentIndex - 1];
    const nextDistance = distances[segmentIndex];
    const amount = nextDistance === previousDistance
      ? 0
      : (target - previousDistance) / (nextDistance - previousDistance);
    const a = points[segmentIndex - 1];
    const b = points[segmentIndex];
    samples.push(pxToPercent({
      x: a.x + (b.x - a.x) * amount,
      y: a.y + (b.y - a.y) * amount
    }));
  }
  return samples;
}

function defaultRawStroke() {
  return Array.from({ length: 120 }, (_, index) => {
    const t = index / 119;
    return {
      x: 80 + t * 640,
      y: 250 + Math.sin(t * Math.PI * 2.4) * 105 + Math.sin(t * Math.PI * 7) * 20
    };
  });
}

function drawGrid(context) {
  context.save();
  context.fillStyle = "#f8fafc";
  context.fillRect(0, 0, SIZE.width, SIZE.height);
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
  context.restore();
}

function drawPolyline(context, points, style) {
  if (points.length === 0) {
    return;
  }
  context.save();
  context.globalAlpha = style.alpha;
  context.strokeStyle = style.color;
  context.lineWidth = style.width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  for (const [index, point] of points.entries()) {
    if (index === 0) {
      context.moveTo(point.x, point.y);
    } else {
      context.lineTo(point.x, point.y);
    }
  }
  context.stroke();
  context.restore();
}

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

function segmentPairs(count) {
  return Array.from({ length: Math.max(0, count - 1) }, (_, index) => [index, index + 1]);
}

function sampleCount() {
  return Number(sampleCountSelect.value);
}

function pathLength(points) {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
  }
  return total;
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
