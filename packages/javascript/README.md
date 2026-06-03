# ImgCtrlPts

Canvas controls for image control points, annotations, and browser-side
homography warping.

```js
import ImgCtrlPts from "imgctrlpts";

const control = ImgCtrlPts.createImageControlPoints({ image });
```

Use `optimize: true` on controls or workspaces for requestAnimationFrame
redraw batching and faster warped previews. It is enabled by default.

See the repository README and `examples/warping/` for usage.
