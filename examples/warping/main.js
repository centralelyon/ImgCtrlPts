import ImgCtrlPts from "../../packages/javascript/ImgCtrlPts.js";

const DEFAULT_URL = "https://upload.wikimedia.org/wikipedia/commons/c/c3/Chess_board_opening_staunton.jpg";
const SOURCE_POINTS = [
  { x: 7, y: 90 },
  { x: 95, y: 77 },
  { x: 77, y: 13 },
  { x: 18, y: 17 }
];
const DESTINATION_POINTS = [
  { x: 12, y: 88 },
  { x: 88, y: 88 },
  { x: 88, y: 12 },
  { x: 12, y: 12 }
];

const app = document.querySelector("#app");
const output = document.querySelector("#value");
const imageUrl = document.querySelector("#imageUrl");
const imageFile = document.querySelector("#imageFile");
const loadUrl = document.querySelector("#loadUrl");
const reset = document.querySelector("#reset");
const referenceImage = await imageFromSvg(chessboardSvg());

let workspace = null;
let sourceUrl = DEFAULT_URL;
let objectUrl = null;

imageUrl.value = DEFAULT_URL;
loadUrl.addEventListener("click", () => loadSource(imageUrl.value.trim() || DEFAULT_URL));
imageUrl.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    loadSource(imageUrl.value.trim() || DEFAULT_URL);
  }
});
imageFile.addEventListener("change", () => {
  const [file] = imageFile.files ?? [];
  if (file == null) {
    return;
  }
  if (objectUrl != null) {
    URL.revokeObjectURL(objectUrl);
  }
  objectUrl = URL.createObjectURL(file);
  loadSource(objectUrl, { label: file.name });
});
reset.addEventListener("click", () => {
  imageUrl.value = DEFAULT_URL;
  imageFile.value = "";
  loadSource(DEFAULT_URL);
});

await loadSource(DEFAULT_URL);

async function loadSource(url, options = {}) {
  output.textContent = JSON.stringify({ loading: options.label ?? url }, null, 2);
  let sourceImage;
  try {
    sourceImage = await imageFromUrl(url);
  } catch (error) {
    output.textContent = JSON.stringify({
      error: error.message,
      image: options.label ?? url
    }, null, 2);
    return;
  }
  sourceUrl = options.label ?? url;

  workspace?.remove();
  workspace = ImgCtrlPts.createWarpingWorkspace({
    sourceImage,
    referenceImage,
    width: 360,
    sourcePoints: SOURCE_POINTS,
    destinationPoints: DESTINATION_POINTS,
    alpha: 0.82,
    background: true,
    optimize: true,
    minPoints: 4
  });
  workspace.addEventListener("input", renderValue);
  app.replaceChildren(workspace);
  renderValue();
}

function renderValue() {
  const value = workspace.value;
  output.textContent = JSON.stringify({
    image: sourceUrl,
    sourcePoints: roundPoints(value.sourcePoints),
    destinationPoints: roundPoints(value.destinationPoints),
    homography: value.homography?.map((row) => row.map((number) => Number(number.toFixed(6))))
  }, null, 2);
}

function chessboardSvg() {
  const size = 720;
  const margin = 72;
  const boardSize = size - margin * 2;
  const cell = boardSize / 8;
  const cells = [];

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      cells.push(`<rect x="${margin + col * cell}" y="${margin + row * cell}" width="${cell}" height="${cell}" fill="${(row + col) % 2 === 0 ? "#f8fafc" : "#0f172a"}"/>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="#d8dde7"/>
  <rect x="${margin}" y="${margin}" width="${boardSize}" height="${boardSize}" fill="#ffffff" stroke="#172033" stroke-width="8"/>
  ${cells.join("")}
</svg>`;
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

function imageFromSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load reference image."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function roundPoints(points) {
  return points.map((point) => ({
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2))
  }));
}
