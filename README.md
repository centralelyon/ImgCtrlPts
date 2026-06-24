# ImgCtrlPts

_Image Control Points_ is a pan and zoom module for images, with the ability to add control points and annotations. The module is designed to be used in a variety of applications such as image annotation.

Based on Sylvain Lessage [Observable Notebook](https://observablehq.com/@severo/input-draw-a-box-on-image) 


## HowTo

```js
import ImgCtrlPts from "./packages/javascript/ImgCtrlPts.js";

console.log(ImgCtrlPts.version);

// Or with a named package import:
// import { version } from "imgctrlpts";

const control = ImgCtrlPts.createImageControlPoints({
  image,
  width: 640,
  zoom: true,
  label: true,
  value: [
    { x: 20, y: 10 },
    { x: 80, y: 10 },
    { x: 95, y: 90 },
    { x: 5, y: 90 }
  ],
  annotations: [{ x: 50, y: 50, text: "center" }]
});

control.addEventListener("input", () => {
  console.log(control.value);
});

document.body.append(control);
```

For Observable notebooks, use the same `viewof` pattern as the referenced
`drawBoxOnImage` notebook:

```js
viewof points = ImgCtrlPts.createImageControlPoints({
  image: await FileAttachment("pool.jpg").image(),
  width,
  zoom: true,
  label: true
})
```

## Observable Cells

Create a new Observable notebook and paste these cells. The default import uses
the repository file through jsDelivr so the example can run before an npm
publish. Use a dynamic import cell in Observable notebooks; a static default
import from a full URL will raise a parser `SyntaxError`.

```js
ImgCtrlPts = (await import("https://cdn.jsdelivr.net/gh/centralelyon/ImgCtrlPts@main/packages/javascript/ImgCtrlPts.js")).default
```

After npm publish:

```js
ImgCtrlPts = (await import("npm:imgctrlpts")).default
```

```js
sourceURL = "https://cdn.jsdelivr.net/gh/centralelyon/ImgCtrlPts@main/examples/assets/source.svg"
```

```js
destinationURL = "https://cdn.jsdelivr.net/gh/centralelyon/ImgCtrlPts@main/examples/assets/destination.svg"
```

```js
imageFromUrl = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load ${url}.`));
    image.src = url;
  })
```

```js
sourceImage = imageFromUrl(sourceURL)
```

```js
referenceImage = imageFromUrl(destinationURL)
```

```js
viewof points = ImgCtrlPts.createImageControlPoints({
  image: sourceImage,
  width: Math.min(width, 720),
  zoom: true,
  label: true,
  radius: 8,
  padding: 0.08,
  value: [
    { x: 12.3, y: 79.8 },
    { x: 87.7, y: 83.3 },
    { x: 70.3, y: 18 },
    { x: 29.7, y: 15.2 }
  ],
  annotations: [
    { x: 50, y: 50, text: "center" }
  ]
})
```

```js
pointsInPixels = points.map((point) => ImgCtrlPts.pctToPx(point, sourceImage))
```

```js
viewof calibration = ImgCtrlPts.createWarpingWorkspace({
  sourceImage,
  referenceImage,
  width: Math.min(360, Math.max(280, width / 3 - 20)),
  sourcePoints: [
    { x: 12.3, y: 79.8 },
    { x: 87.7, y: 83.3 },
    { x: 70.3, y: 18 },
    { x: 29.7, y: 15.2 }
  ],
  destinationPoints: [
    { x: 10, y: 86.7 },
    { x: 90, y: 86.7 },
    { x: 90, y: 13.3 },
    { x: 10, y: 13.3 }
  ],
  alpha: 0.78,
  background: true,
  optimize: true
})
```

```js
calibrationJson = ({
  sourcePoints: calibration.sourcePoints,
  destinationPoints: calibration.destinationPoints,
  sourcePointsPx: calibration.sourcePointsPx,
  destinationPointsPx: calibration.destinationPointsPx,
  homography: calibration.homography
})
```

```js
DOM.download(
  new Blob([JSON.stringify(calibrationJson, null, 2)], { type: "application/json" }),
  "ImgCtrlPts-calibration.json",
  "Download calibration JSON"
)
```

If you want to use uploaded images instead of the generated SVG images, replace
the `sourceImage` and `referenceImage` cells with:

```js
sourceImage = FileAttachment("source.svg").image()
```

```js
referenceImage = FileAttachment("destination.svg").image()
```

The returned canvas has:

- `value`: editable control points in `{x, y}` percentages of image size.
- `setValue(points)`: replace the control points.
- `getPointsPx()`: return the points in image pixels.
- `setAnnotations(annotations)`: draw annotation markers and labels.
- `addPoint(point)` / `removePoint(index)`: update points programmatically.
- `redraw()`: useful for video frames or custom render loops.

Labels are numeric by default. Use `label: false` to hide them, or pass a
function/array to customize them.

Set `drawMode: "points"` or `polygon: false` and `mask: false` when the
points are independent sites rather than one polygon outline. For connected
landmarks such as skeletons, pass segment pairs:

```js
ImgCtrlPts.createImageControlPoints({
  image,
  value: joints,
  drawMode: "segments",
  segments: [[1, 8], [1, 2], [2, 3]],
  tooltip: (index, point) => `joint ${index}\nx ${point.x.toFixed(1)}%`
});
```

`tooltip` accepts `true`, a string, an array, or a function. The tooltip is
also mirrored to the canvas `title` attribute on hover.

Use `interactionMode` to choose how pointer drags update points:

- `"points"` edits one control point at a time.
- `"shape"` locks individual handles and drags the whole polygon, outline, or
  segment set as one rigid shape.
- `"hybrid"` drags the shape from its body or outline, while still allowing
  individual control-point dragging from handles.
- `"scale"` drags the shape from its body or outline, and scales all points
  uniformly around the current point centroid when a handle is dragged, so the
  center stays fixed during scaling.

The shorthands `mode: "shape"`, `mode: "hybrid"`, and `mode: "scale"` are also
accepted. Use `control.setInteractionMode("points")`,
`control.setInteractionMode("shape")`, `control.setInteractionMode("hybrid")`,
or `control.setInteractionMode("scale")` to switch at runtime.

Use `pointDisplay: "dots"` to draw smaller unnumbered handle circles while
keeping the larger hit target for dragging. The default
`pointDisplay: "numbered"` keeps the numbered control-point handles. Switch at
runtime with `control.setPointDisplay("dots")` or
`control.setPointDisplay("numbered")`.

Set `locked: true` to freeze user edits while still allowing programmatic
`setValue()` updates. The aliases `frozen: true` and `readonly: true` are also
accepted.

Use `constraint` to restrict where points can move. The default is `"image"`,
which keeps points inside the image. Pass `false` with `clampToImage: false` to
allow points outside the image, or pass a custom polygon/path constraint:

```js
ImgCtrlPts.createImageControlPoints({
  image,
  value: tableCorners,
  constraint: {
    type: "polygon",
    points: [
      { x: 10, y: 72 },
      { x: 90, y: 72 },
      { x: 72, y: 34 },
      { x: 28, y: 34 }
    ]
  }
});

ImgCtrlPts.createImageControlPoints({
  image,
  value: sampledEdgePoints,
  drawMode: "segments",
  constraint: {
    type: "path",
    points: tableEdgePoints
  }
});
```

Constraint points are percentages by default. Use `units: "px"` for image
pixels. A custom function can also be supplied and should return the projected
image-pixel point.

## Warping

The module also includes homography helpers and a side-by-side calibration
workspace:

```js
import ImgCtrlPts from "./packages/javascript/ImgCtrlPts.js";

const workspace = ImgCtrlPts.createWarpingWorkspace({
  sourceImage,
  referenceImage,
  width: 420,
  sourcePoints,
  destinationPoints,
  alpha: 0.8,
  optimize: true
});

workspace.addEventListener("input", () => {
  console.log(workspace.value.homography);
});

workspace.addPointPair();
workspace.removePointPair();

document.body.append(workspace);
```

`optimize` defaults to `true`. It batches drag redraws, caches source image
pixels where possible, and renders the warped preview at display scale. Set
`optimize: false` or `previewScale: 1` when a full-resolution preview is more
important than interaction speed.


Create a flatdir with the images to annotate and use the `SelectFlatImages` module to select one of them as the source image for annotation. This module is based on Pierre Le Ripoll's [Observable Notebook](https://observablehq.com/@pierreleripoll/selectflatimages-).

## Examples

Run a local static server:

```sh
python3 -m http.server 8143 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:8143/examples/
```

The uploadable image warping example is available at:

```text
http://127.0.0.1:8143/examples/warping/
```

It starts with the Wikimedia chess-board photo, and also accepts an image URL
or local image upload as the source image.

The swimming pool calibration example is available at:

```text
http://127.0.0.1:8143/examples/swimming-pool/
```

It pairs source camera and pool plan points, constrains both sets to the pool
surfaces, and renders the combined homography preview.

The table tennis table example is available at:

```text
http://127.0.0.1:8143/examples/table-tennis-table/
```

It shows top, side, and end table views with polygon and path constraints.

The indoor surface scrubber example is available at:

```text
http://127.0.0.1:8143/examples/indoor-surfaces/
```

It uses `centralelyon/selectflat` to quickly preview and commit selections from
a long list of pre-annotated 3D room surfaces, then edits the selected surface
with ImgCtrlPts control points.

The compare example is available at:

```text
http://127.0.0.1:8143/examples/compare/
```

It loads annotation JSON files through a Flatdir-style `files.json`, browses
them with `centralelyon/selectflat`, aggregates selected point sets in a shared
canvas, and highlights overlapping regions with locked ImgCtrlPts control
points.
