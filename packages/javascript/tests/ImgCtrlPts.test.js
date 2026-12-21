import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  default as ImgCtrlPtsDefault,
  ImgCtrlPts,
  applyHomography,
  computeHomography,
  createImageControlPoints,
  createWarpingWorkspace,
  drawBoxOnImage,
  intrinsicHeight,
  intrinsicWidth,
  invertHomography,
  pctToPx,
  pxToPct,
  version,
  warpImageToCanvas
} from "../ImgCtrlPts.js";
import ImgCtrlPtsAlias, { ImgCtrlPts as ImgCtrlPtsNamedAlias } from "../img-control-points.js";

const packageVersion = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8")
).version;

test("exports Observable-compatible aliases", () => {
  assert.equal(ImgCtrlPtsDefault, ImgCtrlPts);
  assert.equal(ImgCtrlPtsAlias, ImgCtrlPts);
  assert.equal(ImgCtrlPtsNamedAlias, ImgCtrlPts);
  assert.equal(ImgCtrlPts.createImageControlPoints, createImageControlPoints);
  assert.equal(ImgCtrlPts.version, version);
  assert.equal(version, packageVersion);
  assert.equal(drawBoxOnImage, createImageControlPoints);
  assert.equal(typeof createWarpingWorkspace, "function");
  assert.equal(typeof warpImageToCanvas, "function");
});

test("reads intrinsic size from image-like values", () => {
  const image = { naturalWidth: 640, naturalHeight: 360 };
  assert.equal(intrinsicWidth(image), 640);
  assert.equal(intrinsicHeight(image), 360);
});

test("falls back to element size when video metadata dimensions are not ready", () => {
  const video = { videoWidth: 0, videoHeight: 0, width: 800, height: 450 };
  assert.equal(intrinsicWidth(video), 800);
  assert.equal(intrinsicHeight(video), 450);
});

test("converts percentage points to pixels and back", () => {
  const image = { width: 800, height: 400 };

  assert.deepEqual(pctToPx({ x: 25, y: 50 }, image), { x: 200, y: 200 });
  assert.deepEqual(pxToPct({ x: 200, y: 200 }, image), { x: 25, y: 50 });
  assert.deepEqual(pctToPx([{ x: 0, y: 0 }, { x: 100, y: 100 }], image), [
    { x: 0, y: 0 },
    { x: 800, y: 400 }
  ]);
});

test("computes a homography that maps four source points to destination points", () => {
  const source = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 }
  ];
  const destination = [
    { x: 2, y: 3 },
    { x: 12, y: 4 },
    { x: 11, y: 18 },
    { x: 1, y: 13 }
  ];
  const matrix = computeHomography(source, destination);

  for (let index = 0; index < source.length; index += 1) {
    assertPointAlmostEqual(applyHomography(matrix, source[index]), destination[index]);
  }
});

test("inverts a homography", () => {
  const source = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 }
  ];
  const destination = [
    { x: 4, y: 1 },
    { x: 14, y: 2 },
    { x: 13, y: 12 },
    { x: 3, y: 11 }
  ];
  const matrix = computeHomography(source, destination);
  const inverse = invertHomography(matrix);
  const original = { x: 3.25, y: 6.75 };
  const warped = applyHomography(matrix, original);

  assertPointAlmostEqual(applyHomography(inverse, warped), original);
});

test("rejects degenerate homography inputs", () => {
  assert.throws(
    () => computeHomography([{ x: 0, y: 0 }], [{ x: 0, y: 0 }]),
    /at least four/
  );
});

test("browser-only APIs report a clear error outside the browser", () => {
  assert.throws(
    () => createImageControlPoints({ image: { width: 1, height: 1 } }),
    /requires a browser document/
  );
  assert.throws(
    () => warpImageToCanvas({ sourceImage: { width: 1, height: 1 } }),
    /requires a browser document/
  );
  assert.throws(
    () => createWarpingWorkspace({ sourceImage: { width: 1, height: 1 } }),
    /requires a browser document/
  );
});

test("pct/px conversions support arrays and validate inputs", () => {
  const size = { width: 200, height: 100 };
  assert.deepEqual(pctToPx({ x: 0, y: 100 }, size), { x: 0, y: 100 });
  assert.deepEqual(pxToPct([{ x: 100, y: 25 }, { x: 0, y: 0 }], size), [
    { x: 50, y: 25 },
    { x: 0, y: 0 }
  ]);
  assert.throws(() => pctToPx({ x: 1, y: 2 }, {}), /image width/);
  assert.throws(() => pxToPct({ x: "a", y: 2 }, size), /finite x and y/);
});

test("intrinsic size supports natural/video sizes and rejects invalid values", () => {
  assert.equal(intrinsicWidth({ naturalWidth: 320, naturalHeight: 240 }), 320);
  assert.equal(intrinsicHeight({ videoWidth: 1920, videoHeight: 1080 }), 1080);
  assert.equal(intrinsicWidth({ width: 500, height: 250 }), 500);
  assert.throws(() => intrinsicWidth({ width: 0, height: 10 }), /image width/);
  assert.throws(() => intrinsicHeight({}), /image width and height/);
});

test("computeHomography uses extra correspondences (least squares)", () => {
  const source = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
    { x: 5, y: 5 }
  ];
  const destination = source.map((point) => ({ x: point.x + 3, y: point.y - 2 }));
  const matrix = computeHomography(source, destination);
  for (const point of source) {
    assertPointAlmostEqual(applyHomography(matrix, point), { x: point.x + 3, y: point.y - 2 }, 1e-7);
  }
});

test("computeHomography rejects mismatched/invalid point pairs", () => {
  const quad = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 }
  ];
  assert.throws(() => computeHomography(quad, quad.slice(0, 3)), /at least four/);
  assert.throws(() => computeHomography([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }], quad), /rank-deficient|singular|solve/i);
});

test("applyHomography and invertHomography validate matrix errors", () => {
  const matrix = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1]
  ];
  assert.deepEqual(applyHomography(matrix, { x: 4, y: 5 }), { x: 4, y: 5 });

  const singular = [
    [1, 2, 3],
    [2, 4, 6],
    [0, 0, 1]
  ];
  assert.throws(() => invertHomography(singular), /singular/);
  assert.throws(() => applyHomography([[1, 0], [0, 1]], { x: 1, y: 2 }), /3x3 matrix/);

  const atInfinity = [
    [1, 0, 0],
    [0, 1, 0],
    [1, 0, -1]
  ];
  assert.throws(() => applyHomography(atInfinity, { x: 1, y: 2 }), /zero homogeneous/);
});

function assertPointAlmostEqual(actual, expected, epsilon = 1e-9) {
  assert.ok(Math.abs(actual.x - expected.x) <= epsilon, `x expected ${expected.x}, got ${actual.x}`);
  assert.ok(Math.abs(actual.y - expected.y) <= epsilon, `y expected ${expected.y}, got ${actual.y}`);
}
