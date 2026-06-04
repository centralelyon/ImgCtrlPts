import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SOURCE_POINTS = [
  { x: 12.3, y: 79.8 },
  { x: 87.7, y: 83.3 },
  { x: 70.3, y: 18 },
  { x: 29.7, y: 15.2 }
];

const DESTINATION_POINTS = [
  { x: 10, y: 86.7 },
  { x: 90, y: 86.7 },
  { x: 90, y: 13.3 },
  { x: 10, y: 13.3 }
];

const SOURCE_ACCENTS = ["#f4d35e", "#65a30d", "#7c3aed", "#ef4444"];
const sourceTemplate = await textFromUrl("../assets/source.svg");
const app = document.querySelector("#app");
const output = document.querySelector("#value");
const finalCanvas = document.querySelector("#finalWarping");
const calibrationSelect = document.querySelector("#calibrationSelect");
const addPointButton = document.querySelector("#addPointPair");
const removePointButton = document.querySelector("#removePointPair");
const addCanvasButton = document.querySelector("#addCalibration");
const removeCanvasButton = document.querySelector("#removeCalibration");
const referenceImage = await imageFromUrl("../assets/destination.svg");
const layerCanvas = document.createElement("canvas");
const pairs = [];
let activePair = null;
let renderFrame = null;

addPointButton.addEventListener("click", () => {
  activePair?.workspace.addPointPair();
  renderAll();
});

removePointButton.addEventListener("click", () => {
  activePair?.workspace.removePointPair();
  renderAll();
});

calibrationSelect.addEventListener("change", () => {
  setActivePair(pairs[Number(calibrationSelect.value)]);
  renderAll();
});

addCanvasButton.addEventListener("click", async () => {
  await addCanvasPair();
  renderAll();
});

removeCanvasButton.addEventListener("click", () => {
  if (pairs.length <= 1 || activePair == null) {
    return;
  }

  const index = pairs.indexOf(activePair);
  activePair.workspace.remove();
  pairs.splice(index, 1);
  syncCalibrationSelect();
  setActivePair(pairs[Math.max(0, index - 1)]);
  renderAll();
});

await addCanvasPair();
renderAll();

async function addCanvasPair() {
  const index = pairs.length;
  const sourceImage = await imageFromSvg(sourceSvg(index));
  const workspace = ImgCtrlPts.createWarpingWorkspace({
    sourceImage,
    referenceImage,
    width: 360,
    sourcePoints: SOURCE_POINTS,
    destinationPoints: DESTINATION_POINTS,
    alpha: 0.78,
    background: true,
    optimize: true,
    minPoints: 4
  });
  const pair = { workspace, sourceImage };

  workspace.addEventListener("pointerdown", () => setActivePair(pair));
  workspace.addEventListener("focusin", () => setActivePair(pair));
  workspace.addEventListener("input", scheduleRender);
  app.append(workspace);
  pairs.push(pair);
  syncCalibrationSelect();
  setActivePair(pair);

  return pair;
}

function setActivePair(pair) {
  activePair = pair;
  for (const item of pairs) {
    item.workspace.dataset.active = item === pair ? "true" : "false";
  }
  calibrationSelect.value = String(Math.max(0, pairs.indexOf(pair)));
  syncButtons();
}

function syncCalibrationSelect() {
  calibrationSelect.replaceChildren(...pairs.map((pair, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `Canvas ${index + 1}`;
    return option;
  }));
}

function scheduleRender() {
  if (renderFrame == null) {
    renderFrame = requestAnimationFrame(() => {
      renderFrame = null;
      renderAll();
    });
  }
}

function renderAll() {
  renderFinalWarp();
  renderValue();
  syncButtons();
}

function renderFinalWarp() {
  const referenceWidth = referenceImage.naturalWidth || referenceImage.width;
  const referenceHeight = referenceImage.naturalHeight || referenceImage.height;
  const displayWidth = Math.min(760, referenceWidth);
  const scale = displayWidth / referenceWidth;
  const finalSize = {
    width: Math.max(1, Math.round(referenceWidth * scale)),
    height: Math.max(1, Math.round(referenceHeight * scale))
  };
  const context = finalCanvas.getContext("2d");

  finalCanvas.width = finalSize.width;
  finalCanvas.height = finalSize.height;
  finalCanvas.style.width = `${displayWidth}px`;
  finalCanvas.style.maxWidth = "100%";
  context.clearRect(0, 0, finalSize.width, finalSize.height);
  context.drawImage(referenceImage, 0, 0, finalSize.width, finalSize.height);

  for (const pair of pairs) {
    const value = pair.workspace.value;
    const count = Math.min(value.sourcePointsPx.length, value.destinationPointsPx.length);
    if (count < 4) {
      continue;
    }

    const layer = ImgCtrlPts.warpImageToCanvas({
      sourceImage: pair.sourceImage,
      destinationSize: finalSize,
      sourcePoints: value.sourcePointsPx.slice(0, count),
      destinationPoints: value.destinationPointsPx.slice(0, count).map((point) => ({
        x: point.x * scale,
        y: point.y * scale
      })),
      canvas: layerCanvas,
      alpha: 0.56,
      optimize: true,
      sampling: "nearest"
    });
    context.drawImage(layer, 0, 0);
  }
}

function renderValue() {
  output.textContent = JSON.stringify({
    calibrations: pairs.map((pair, index) => {
      const value = pair.workspace.value;
      return {
        id: index + 1,
        sourcePoints: roundPoints(value.sourcePoints),
        destinationPoints: roundPoints(value.destinationPoints),
        homography: value.homography?.map((row) => row.map((number) => Number(number.toFixed(6))))
      };
    })
  }, null, 2);
}

function syncButtons() {
  const sourceCount = activePair?.workspace.controls.source.value.length ?? 0;
  removePointButton.disabled = sourceCount <= 4;
  removeCanvasButton.disabled = pairs.length <= 1;
}

function sourceSvg(index) {
  const accent = SOURCE_ACCENTS[index % SOURCE_ACCENTS.length];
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
