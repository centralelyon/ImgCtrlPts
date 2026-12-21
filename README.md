# ImgCtrlPts

_Image Control Points to pan and zoom images and flexible region section._ 

It is designed for images, with the ability to add control points and annotations. The module is designed to be used in a variety of applications such as image annotation.

Based on Sylvain Lessage [Observable Notebook](https://observablehq.com/@severo/input-draw-a-box-on-image) 

## Install / import

```js
import ImgCtrlPts from "imgctrlpts";
// or: import { createImageControlPoints } from "imgctrlpts";
```

For local development in this repo:

```js
import ImgCtrlPts from "./packages/javascript/ImgCtrlPts.js";
```

## Basic use

```js
const image = new Image();
image.src = "./image.jpg";
await image.decode();

const control = ImgCtrlPts.createImageControlPoints({
  image,
  width: 640, // display width in px; height keeps image aspect ratio
  value: [
    { x: 20, y: 10 }, // percentages of image size
    { x: 80, y: 10 },
    { x: 95, y: 90 },
    { x: 5, y: 90 }
  ]
});

control.addEventListener("input", () => {
  console.log(control.value); // updated points, in percent coordinates
});

document.body.append(control);
```

## Parameters

`createImageControlPoints(config)` accepts:

- `image` (required): `HTMLImageElement`, `SVGImageElement`, `HTMLCanvasElement`, or video-like element.
- `value`: initial points as `[{ x, y }, ...]` in percent coordinates (`0..100`). Default is a 4-point polygon.
- `width` / `height`: displayed canvas size in px. If one is omitted, aspect ratio is preserved.
- `zoom`: enable pan/zoom interactions. Default: `true`.
- `label`: show point labels. Default: `true` (`false` when `pointDisplay: "dots"`).
- `annotations`: labels to draw on the image, e.g. `[{ x: 50, y: 50, text: "center" }]`.
- `polygon`: draw polygon between points. Default: `true`.
- `segments`: optional point links as index pairs, e.g. `[[0, 1], [1, 2]]`.
- `constraint`: keep points inside `"image"` (default when clamping is enabled) or a custom `{ type: "polygon" | "path", points }`.
- `interactionMode`: `"points"` (default), `"shape"`, `"hybrid"`, or `"scale"`.
- `pointDisplay`: `"numbered"` (default) or `"dots"`.
- `addPointOnDoubleClick`: add a point on double click. Default: `true`.
- `minPoints` / `maxPoints`: point count limits.
- `locked` / `readonly`: disable point edits.
- `optimize`: batch redraws with `requestAnimationFrame`. Default: `true`.

The returned element is a `<canvas>` with the current points in `control.value`.

## Useful methods

- `control.getValue()` / `control.setValue(points)`
- `control.addPoint(point)` / `control.removePoint(index)`
- `control.setAnnotations(annotations)`
- `control.setInteractionMode(mode)` / `control.setPointDisplay(display)`
- `control.resetTransform()`

## Development

```bash
npm test
```
