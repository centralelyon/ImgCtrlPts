import assert from "node:assert/strict";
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

test("exports Observable-compatible aliases", () => {
  assert.equal(ImgCtrlPtsDefault, ImgCtrlPts);
  assert.equal(ImgCtrlPtsAlias, ImgCtrlPts);
  assert.equal(ImgCtrlPtsNamedAlias, ImgCtrlPts);
  assert.equal(ImgCtrlPts.createImageControlPoints, createImageControlPoints);
  assert.equal(ImgCtrlPts.version, version);
  assert.equal(version, "0.1.1");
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
});

function assertPointAlmostEqual(actual, expected, epsilon = 1e-9) {
  assert.ok(Math.abs(actual.x - expected.x) <= epsilon, `x expected ${expected.x}, got ${actual.x}`);
  assert.ok(Math.abs(actual.y - expected.y) <= epsilon, `y expected ${expected.y}, got ${actual.y}`);
}
