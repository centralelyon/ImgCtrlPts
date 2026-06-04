import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SIZE = { width: 800, height: 520 };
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
const CANONICAL_QUAD = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 }
];
const CANONICAL_POSE = [
  { x: 50, y: 10 },
  { x: 50, y: 22 },
  { x: 40, y: 24 },
  { x: 32, y: 38 },
  { x: 25, y: 52 },
  { x: 60, y: 24 },
  { x: 69, y: 38 },
  { x: 76, y: 52 },
  { x: 50, y: 49 },
  { x: 43, y: 51 },
  { x: 40, y: 70 },
  { x: 39, y: 90 },
  { x: 57, y: 51 },
  { x: 60, y: 70 },
  { x: 61, y: 90 },
  { x: 47, y: 8 },
  { x: 53, y: 8 },
  { x: 44, y: 10 },
  { x: 56, y: 10 },
  { x: 64, y: 96 },
  { x: 59, y: 96 },
  { x: 57, y: 91 },
  { x: 36, y: 96 },
  { x: 41, y: 96 },
  { x: 43, y: 91 }
];
const SOURCE_QUAD = [
  { x: 226, y: 82 },
  { x: 548, y: 114 },
  { x: 626, y: 458 },
  { x: 176, y: 424 }
];
const TARGET_QUAD = [
  { x: 408, y: 66 },
  { x: 690, y: 128 },
  { x: 624, y: 456 },
  { x: 284, y: 404 }
];

const sourcePanel = document.querySelector("#sourcePanel");
const targetPanel = document.querySelector("#targetPanel");
const overlayCanvas = document.querySelector("#overlayCanvas");
const overlayContext = overlayCanvas.getContext("2d");
const output = document.querySelector("#value");
const resetSource = document.querySelector("#resetSource");
const resetTarget = document.querySelector("#resetTarget");
const applyRetarget = document.querySelector("#applyRetarget");

const sourcePointsPx = projectPose(SOURCE_QUAD);
const targetTheoreticalPx = projectPose(TARGET_QUAD);
const sourceInitial = sourcePointsPx.map(pxToPct);
const targetInitial = targetTheoreticalPx.map(pxToPct);
const sourceImage = await imageFromSvg(sourceSvg(sourcePointsPx));
const targetImage = await imageFromSvg(targetSvg(targetTheoreticalPx));

const sourceControl = ImgCtrlPts.createImageControlPoints({
  image: sourceImage,
  width: 520,
  value: sourceInitial,
  label: (index) => index,
  tooltip: jointTooltip,
  segments: BODY_25_EDGES,
  polygon: false,
  mask: false,
  segmentColor: "#0f766e",
  segmentWidth: 3,
  radius: 7,
  padding: 0.06,
  background: true,
  minPoints: BODY_25.length,
  maxPoints: BODY_25.length,
  annotations: [{ ...sourceInitial[1], text: "source joints" }]
});
const targetControl = ImgCtrlPts.createImageControlPoints({
  image: targetImage,
  width: 520,
  value: targetInitial,
  label: (index) => index,
  tooltip: jointTooltip,
  segments: BODY_25_EDGES,
  polygon: false,
  mask: false,
  segmentColor: "#7c3aed",
  segmentWidth: 3,
  radius: 7,
  padding: 0.06,
  background: true,
  minPoints: BODY_25.length,
  maxPoints: BODY_25.length,
  annotations: [{ ...targetInitial[1], text: "theoretical" }]
});

sourcePanel.append(sourceControl);
targetPanel.append(targetControl);

sourceControl.addEventListener("input", render);
targetControl.addEventListener("input", render);
resetSource.addEventListener("click", () => {
  sourceControl.setValue(sourceInitial);
  sourceControl.setAnnotations([{ ...sourceInitial[1], text: "source joints" }], { silent: true });
  render();
});
resetTarget.addEventListener("click", () => {
  targetControl.setValue(targetInitial);
  targetControl.setAnnotations([{ ...targetInitial[1], text: "theoretical" }], { silent: true });
  render();
});
applyRetarget.addEventListener("click", () => {
  const points = retargetedPointsPct();
  targetControl.setValue(points);
  targetControl.setAnnotations([{ ...points[1], text: "retargeted" }], { silent: true });
  render();
});

render();

function render() {
  const retargetedPx = retargetedPointsPx();
  const targetPx = targetControl.getValue().map(pctToPx);
  const distances = retargetedPx.map((point, index) => Math.hypot(point.x - targetPx[index].x, point.y - targetPx[index].y));
  const meanError = distances.reduce((sum, value) => sum + value, 0) / distances.length;

  overlayContext.clearRect(0, 0, SIZE.width, SIZE.height);
  overlayContext.drawImage(targetImage, 0, 0, SIZE.width, SIZE.height);
  drawQuad(overlayContext, TARGET_QUAD, "rgba(124, 58, 237, 0.6)");
  drawSkeleton(overlayContext, targetPx, {
    edge: "rgba(17, 24, 39, 0.38)",
    joint: "#64748b",
    label: "#ffffff",
    lineWidth: 5,
    radius: 6,
    dashed: true
  });
  drawSkeleton(overlayContext, retargetedPx, {
    edge: "#0284c7",
    joint: "#0f172a",
    label: "#ffffff",
    lineWidth: 6,
    radius: 7
  });
  overlayContext.fillStyle = "#172033";
  overlayContext.font = "800 18px system-ui, sans-serif";
  overlayContext.fillText("cyan = source joints retargeted by homography", 28, 38);
  overlayContext.fillStyle = "#475467";
  overlayContext.font = "700 14px system-ui, sans-serif";
  overlayContext.fillText("gray dashed = target theoretical joints", 28, 62);

  output.textContent = JSON.stringify({
    homography: "source perspective quad -> target perspective quad",
    meanJointErrorPx: Number(meanError.toFixed(2)),
    maxJointErrorPx: Number(Math.max(...distances).toFixed(2)),
    sourceJoints: sourceControl.getValue().map(roundPoint),
    targetTheoreticalJoints: targetControl.getValue().map(roundPoint),
    retargetedJoints: retargetedPointsPct().map(roundPoint),
    perJointErrorPx: distances.map((distance, index) => ({
      index,
      joint: BODY_25[index],
      error: Number(distance.toFixed(2))
    }))
  }, null, 2);
}

function retargetedPointsPx() {
  const matrix = ImgCtrlPts.computeHomography(SOURCE_QUAD, TARGET_QUAD);
  return sourceControl.getValue()
    .map(pctToPx)
    .map((point) => ImgCtrlPts.applyHomography(matrix, point));
}

function retargetedPointsPct() {
  return retargetedPointsPx().map(pxToPct);
}

function projectPose(quad) {
  const matrix = ImgCtrlPts.computeHomography(CANONICAL_QUAD, quad);
  return CANONICAL_POSE.map((point) => ImgCtrlPts.applyHomography(matrix, point));
}

function sourceSvg(points) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}" viewBox="0 0 ${SIZE.width} ${SIZE.height}">
  <rect width="${SIZE.width}" height="${SIZE.height}" fill="#eef2f7"/>
  ${gridSvg("#d8e0ea")}
  ${quadSvg(SOURCE_QUAD, "#99f6e4", "#0f766e")}
  ${skeletonSvg(points, "#0f766e", 0.7, 8)}
  <path d="M92 438 C198 370 342 356 512 380 C638 397 718 368 764 316" fill="none" stroke="#94a3b8" stroke-width="16" stroke-linecap="round" opacity="0.55"/>
  <text x="28" y="42" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#172033">source static image</text>
  <text x="28" y="70" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#475467">drag BODY_25 joints on the perspective figure</text>
</svg>`;
}

function targetSvg(points) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}" viewBox="0 0 ${SIZE.width} ${SIZE.height}">
  <rect width="${SIZE.width}" height="${SIZE.height}" fill="#f8fafc"/>
  ${gridSvg("#e2e8f0")}
  <path d="M0 418 L800 322 L800 520 L0 520 Z" fill="#e5e7eb"/>
  <path d="M92 444 C230 384 348 374 512 392 C636 407 714 378 772 334" fill="none" stroke="#cbd5e1" stroke-width="18" stroke-linecap="round"/>
  ${quadSvg(TARGET_QUAD, "#ddd6fe", "#7c3aed")}
  ${skeletonSvg(points, "#7c3aed", 0.32, 7)}
  <text x="28" y="42" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#172033">target static image</text>
  <text x="28" y="70" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#475467">purple ghost = theoretical target joints</text>
</svg>`;
}

function gridSvg(color) {
  const parts = [];
  for (let x = 80; x < SIZE.width; x += 80) {
    parts.push(`M${x} 0 V${SIZE.height}`);
  }
  for (let y = 80; y < SIZE.height; y += 80) {
    parts.push(`M0 ${y} H${SIZE.width}`);
  }
  return `<path d="${parts.join(" ")}" fill="none" stroke="${color}" stroke-width="1.4"/>`;
}

function quadSvg(points, fill, stroke) {
  return `<path d="${pointsToPath(points)}" fill="${fill}" fill-opacity="0.42" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>`;
}

function skeletonSvg(points, color, opacity, width) {
  const lines = BODY_25_EDGES
    .map(([a, b]) => `<line x1="${points[a].x.toFixed(2)}" y1="${points[a].y.toFixed(2)}" x2="${points[b].x.toFixed(2)}" y2="${points[b].y.toFixed(2)}"/>`)
    .join("");
  const dots = points
    .map((point) => `<circle cx="${point.x.toFixed(2)}" cy="${point.y.toFixed(2)}" r="${Math.max(4, width - 1)}"/>`)
    .join("");
  return `<g opacity="${opacity}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="${color}">${lines}${dots}</g>`;
}

function drawSkeleton(context, points, style) {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = style.edge;
  context.lineWidth = style.lineWidth;
  if (style.dashed) {
    context.setLineDash([9, 8]);
  }
  for (const [a, b] of BODY_25_EDGES) {
    context.beginPath();
    context.moveTo(points[a].x, points[a].y);
    context.lineTo(points[b].x, points[b].y);
    context.stroke();
  }
  context.setLineDash([]);

  for (const [index, point] of points.entries()) {
    context.beginPath();
    context.arc(point.x, point.y, style.radius, 0, Math.PI * 2);
    context.fillStyle = style.joint;
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = "#ffffff";
    context.stroke();
    context.fillStyle = style.label;
    context.font = "700 9px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(index), point.x, point.y);
  }
  context.restore();
}

function drawQuad(context, points, color) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.setLineDash([10, 8]);
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) {
    context.lineTo(point.x, point.y);
  }
  context.closePath();
  context.stroke();
  context.restore();
}

function pointsToPath(points) {
  return points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ") + " Z";
}

function jointTooltip(index, point) {
  return [
    `${index}: ${BODY_25[index]}`,
    `x ${point.x.toFixed(1)}%`,
    `y ${point.y.toFixed(1)}%`
  ].join("\n");
}

function pctToPx(point) {
  return {
    x: point.x / 100 * SIZE.width,
    y: point.y / 100 * SIZE.height
  };
}

function pxToPct(point) {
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

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load generated SVG image."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}
