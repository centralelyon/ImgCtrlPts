# ImgCtrlPts

Canvas controls for image control points, annotations, and browser-side
homography warping.

```js
import ImgCtrlPts from "imgctrlpts";

console.log(ImgCtrlPts.version);
// import { version } from "imgctrlpts";

const control = ImgCtrlPts.createImageControlPoints({ image });
```

Use `optimize: true` on controls or workspaces for requestAnimationFrame
redraw batching and faster warped previews. It is enabled by default.

Use `interactionMode: "shape"` to move the whole shape while keeping individual
control points locked, `"hybrid"` to combine whole-shape dragging with
individual point edits, and `"scale"` to drag handles as center-fixed uniform
scaling. Switch later with `control.setInteractionMode(mode)`.

Use `pointDisplay: "dots"` for smaller unnumbered handle circles, and switch
later with `control.setPointDisplay(display)`.

Use `constraint: "image"` to keep points inside the image, or pass
`constraint: { type: "polygon", points }` / `{ type: "path", points }` to keep
points inside a custom region or on a custom stroke.

See the repository README, `examples/warping/`, and
`examples/swimming-pool/` for usage.
