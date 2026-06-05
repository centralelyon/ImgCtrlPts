# ImgCtrlPts

_Image Control Points_ is a pan and zoom module for images, with the ability to add control points and annotations. The module is designed to be used in a variety of applications such as image annotation.

Based on Sylvain Lessage [Observable Notebook](https://observablehq.com/@severo/input-draw-a-box-on-image) 


## HowTo

```js
import ImgCtrlPts from "./packages/javascript/ImgCtrlPts.js";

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
