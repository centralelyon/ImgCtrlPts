import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SOURCE_QUAD = [
  { x: 12.3, y: 79.8 },
  { x: 87.7, y: 83.3 },
  { x: 70.3, y: 18 },
  { x: 29.7, y: 15.2 }
];
const DESTINATION_QUAD = [
  { x: 10, y: 86.7 },
  { x: 90, y: 86.7 },
  { x: 90, y: 13.3 },
  { x: 10, y: 13.3 }
];
const ACCENTS = ["#f4d35e", "#65a30d", "#7c3aed", "#ef4444"];
const sourceTemplate = await textFromUrl("../assets/source.svg");

const gallery = document.querySelector("#gallery");
const output = document.querySelector("#value");
const controls = {
  pointCount: document.querySelector("#pointCount"),
  canvasCount: document.querySelector("#canvasCount"),
  controlWidth: document.querySelector("#controlWidth"),
  previewScale: document.querySelector("#previewScale"),
  sampling: document.querySelector("#sampling"),
  optimize: document.querySelector("#optimize"),
  background: document.querySelector("#background"),
  labels: document.querySelector("#labels"),
  rebuild: document.querySelector("#rebuild")
};
const referenceImage = await imageFromUrl("../assets/destination.svg");
let workspaces = [];

for (const control of Object.values(controls)) {
  control.addEventListener("change", rebuild);
}
controls.rebuild.addEventListener("click", rebuild);

await rebuild();

async function rebuild() {
  const config = readConfig();
  const sourcePoints = pointsOnQuad(SOURCE_QUAD, config.pointCount);
  const destinationPoints = pointsOnQuad(DESTINATION_QUAD, config.pointCount);
  const fragment = document.createDocumentFragment();
  workspaces = [];

  for (let index = 0; index < config.canvasCount; index += 1) {
    const sourceImage = await imageFromSvg(sourceSvg(index));
    const section = document.createElement("section");
    const header = document.createElement("div");
    const workspace = ImgCtrlPts.createWarpingWorkspace({
      sourceImage,
      referenceImage,
      width: config.controlWidth,
      sourcePoints,
      destinationPoints,
      label: config.labels,
      background: config.background,
      optimize: config.optimize,
      previewScale: config.previewScale,
      sampling: config.sampling,
      minPoints: 4,
      alpha: 0.76
    });

    section.className = "configuration";
    header.className = "configuration-header";
    header.append(
      textNode(`Canvas ${index + 1}`),
      textNode(`${config.pointCount} points`)
    );
    section.append(header, workspace);
    fragment.append(section);
    workspace.addEventListener("input", renderValue);
    workspaces.push(workspace);
  }

  gallery.replaceChildren(fragment);
  renderValue();
}

function readConfig() {
  const previewScale = controls.previewScale.value === "auto"
    ? undefined
    : Number(controls.previewScale.value);

  return {
    pointCount: Number(controls.pointCount.value),
    canvasCount: Number(controls.canvasCount.value),
    controlWidth: Number(controls.controlWidth.value),
    previewScale,
    sampling: controls.sampling.value,
    optimize: controls.optimize.checked,
    background: controls.background.checked,
    labels: controls.labels.checked
  };
}

function renderValue() {
  const config = readConfig();
  output.textContent = JSON.stringify({
    config,
    canvases: workspaces.map((workspace, index) => ({
      id: index + 1,
      sourcePoints: roundPoints(workspace.value.sourcePoints),
      destinationPoints: roundPoints(workspace.value.destinationPoints),
      previewScale: Number(workspace.value.previewScale.toFixed(3)),
      homography: workspace.value.homography?.map((row) => row.map((number) => Number(number.toFixed(6))))
    }))
  }, null, 2);
}

function pointsOnQuad(quad, count) {
  if (count < 4) {
    throw new Error("ImgCtrlPts configuration examples require at least four points.");
  }

  const points = [];
  for (let index = 0; index < count; index += 1) {
    const position = index / count * 4;
    const edge = Math.min(3, Math.floor(position));
    const t = position - edge;
    const start = quad[edge];
    const end = quad[(edge + 1) % quad.length];
    points.push({
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t
    });
  }
  return points;
}

function sourceSvg(index) {
  const accent = ACCENTS[index % ACCENTS.length];
  return sourceTemplate
    .replace("#f4d35e", accent)
    .replace(">source<", `>source ${index + 1}<`);
}

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load example image."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function imageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load ${url}.`));
    image.src = url;
  });
}

async function textFromUrl(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`);
  }
  return response.text();
}

function roundPoints(points) {
  return points.map((point) => ({
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  }));
}

function textNode(value) {
  return document.createTextNode(value);
}
