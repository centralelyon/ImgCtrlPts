import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const SOURCE_POINTS = [
  { x: 12.3, y: 79.8 },
  { x: 87.7, y: 83.3 },
  { x: 70.3, y: 18 },
  { x: 29.7, y: 15.2 }
];

const DESTINATION_POINTS = [
  { x: 7, y: 88 },
  { x: 93, y: 88 },
  { x: 93, y: 12 },
  { x: 7, y: 12 }
];

const SOURCE_ACCENTS = ["#f97316", "#84cc16", "#7c3aed", "#dc2626"];
const app = document.querySelector("#app");
const output = document.querySelector("#value");
const finalCanvas = document.querySelector("#finalWarping");
const calibrationSelect = document.querySelector("#calibrationSelect");
const addPointButton = document.querySelector("#addPointPair");
const removePointButton = document.querySelector("#removePointPair");
const addCanvasButton = document.querySelector("#addCalibration");
const removeCanvasButton = document.querySelector("#removeCalibration");
const referenceImage = await imageFromSvg(poolPlanSvg());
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
    sourceConstraint: { type: "polygon", points: SOURCE_POINTS },
    destinationConstraint: { type: "polygon", points: DESTINATION_POINTS },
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
  const laneFill = index % 2 === 0 ? "#bae6fd" : "#a5f3fc";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
  <rect width="900" height="600" fill="#eff6ff"/>
  <path d="M74 520 L790 540 L633 108 L267 91 Z" fill="${laneFill}" stroke="#075985" stroke-width="10" stroke-linejoin="round"/>
  <path d="M171 432 L729 450" stroke="#0e7490" stroke-width="5" opacity="0.72"/>
  <path d="M238 344 L686 358" stroke="#0e7490" stroke-width="4" opacity="0.62"/>
  <path d="M292 260 L657 268" stroke="#0e7490" stroke-width="3" opacity="0.52"/>
  <path d="M333 194 L642 199" stroke="#0e7490" stroke-width="3" opacity="0.45"/>
  <path d="M204 515 L329 96" stroke="#0284c7" stroke-width="4" opacity="0.58"/>
  <path d="M353 526 L408 99" stroke="#0284c7" stroke-width="4" opacity="0.58"/>
  <path d="M513 531 L490 101" stroke="#0284c7" stroke-width="4" opacity="0.58"/>
  <path d="M668 536 L570 105" stroke="#0284c7" stroke-width="4" opacity="0.58"/>
  <path d="M74 520 L790 540 L633 108 L267 91 Z" fill="none" stroke="${accent}" stroke-width="8" stroke-linejoin="round" stroke-dasharray="16 12"/>
  <text x="42" y="54" font-family="system-ui, sans-serif" font-size="28" font-weight="800" fill="#172033">swimming pool camera ${index + 1}</text>
</svg>`;
}

function poolPlanSvg() {
  const lanes = Array.from({ length: 8 }, (_, index) => {
    const y = 72 + index * 57;
    return `<line x1="63" y1="${y}" x2="837" y2="${y}" stroke="#0369a1" stroke-width="3" opacity="0.48"/>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
  <rect width="900" height="600" fill="#f8fafc"/>
  <rect x="63" y="72" width="774" height="456" rx="8" fill="#bae6fd" stroke="#075985" stroke-width="10"/>
  ${lanes}
  <line x1="450" y1="72" x2="450" y2="528" stroke="#0f172a" stroke-width="4" opacity="0.36"/>
  <text x="42" y="50" font-family="system-ui, sans-serif" font-size="28" font-weight="800" fill="#172033">swimming pool plan</text>
</svg>`;
}

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load example image."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function roundPoints(points) {
  return points.map((point) => ({
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  }));
}
