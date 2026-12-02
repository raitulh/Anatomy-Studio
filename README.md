# Anatomy Studio

Independent, browser-based anatomy study site inspired by the public Anatomy Atelier experience.

## Deploy to Vercel

Import this repository into Vercel with the repository root as the Root Directory. The checked-in `vercel.json` serves `dist` directly, with no install command, build command, or environment variables. Organ Studio opens at `/` and Full Body Atlas opens at `/atlas/`.

## Run locally

Start a static HTTP server from the project directory: `python -m http.server 8080 --directory dist`, then open `http://localhost:8080/`. Opening the HTML file directly is not supported because it uses ES modules. There is no build step, account, or runtime package installation. Notes and completed lessons stay in the current browser.

The main renderer uses Three.js with OrbitControls. The reduced-detail fallback renders simplified geometry on a 2D canvas if WebGL is unavailable; it still supports rotation, zoom, slicing, and individual region selection. Nine original GLB paths are listed in `dist/data.js` and resolve under the [Human Reference Atlas organ model collection](https://cdn.humanatlas.io/digital-objects/ref-organ/). The included derivative model assets use simplified geometry.

3D models: Human Reference Atlas (HuBMAP), Kristen Browne, Heidi Schlehlein and contributors, from Visible Human, Allen and SBU source material as applicable. See the [Human Reference Atlas 3D Reference Object Library](https://humanatlas.io/3d-reference-library) and the [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/). The included Three.js distribution retains its MIT notice. Educational only, not a medical reference; some structure pins and all tissue diagrams are schematic.

## Textured specimen modes

Heart and brain use Mint's CC0 [heart](https://mint.gg/free-3d-models/anatomical-human-heart) and [brain](https://mint.gg/free-3d-models/anatomical-human-brain) surface models. Lungs with trachea use [Innerscene's CC0 model](https://www.innerscene.com/tools/library/3d-parts/lungs-with-trachea-respiratory-system-1d019b26). The alternate Structures mode retains the HRA anatomical reference. Textured models are teaching illustrations; approximate pins are not clinical segmentation.

The software renderer uses depth-buffered Gouraud shading and optional UV texture maps, with an internal resolution cap for interaction. Use the mesh preparation script only to regenerate derivatives of a model whose source and reuse rights have been verified.

## Full Body Atlas integration
`dist/index.html` is Organ Studio and `dist/atlas/index.html` is Full Body Atlas.
The shared workspace navigation lives in `dist/workspace.css`. Organ cards open
body-region deep links, while supported atlas structures return to the matching
specimen. Both views live on the same origin. The full-body assets are adapted
from BodyParts3D, © The Database Center for Life Science (CC BY 4.0); see Model
credits in the atlas for source and license links. The body is a reference for
education, not a diagnostic tool.
