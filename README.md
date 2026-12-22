# ROOMSHIFT · 3D Room Reconstruction and Floor Planner

ROOMSHIFT is an open-source toolkit for inspecting a room scan, comparing furniture layouts in a browser and recovering sparse 3D geometry from a local video. The viewer and the reconstruction CLI run without an account, API key or paid service.

[**Open the original interactive demo**](https://roronoa1331.github.io/roomshift-3d-room-reconstruction/original/) · [Synthetic developer demo](https://roronoa1331.github.io/roomshift-3d-room-reconstruction/) · [Reconstruct a video](#reconstruct-a-video) · [Contribute](CONTRIBUTING.md)

![The original ROOMSHIFT studio with the reconstructed room and its style presets](docs/original-demo.jpg)

The original demo keeps the local ROOMSHIFT interface, reconstructed room, six redesigns, floor plans, gallery, 360° views and transformation film. The public footage and sampled source frames have screen and paper details covered. The room recording omits microphone audio. The film retains its original synthesized score.

## What you can do

- **Room scan** shows the synthetic clip alongside projected furniture bounds, rendered depth, surface points and aligned camera views. Open **Real room video** to play the owner-authorized edit of the original room capture.
- **3D Studio** lets you change finishes and lighting, move furniture and compare six layout presets with a baseline.
- **Floor plan** estimates walking clearance, measures distances, tests new furniture footprints and exports SVG.
- **Saved layouts** stores versions in the browser and exports editable JSON or glTF binary (GLB). The budget planner uses illustrative prices you can edit.
- **Reconstruction CLI** runs FFmpeg and COLMAP on the CPU to recover a sparse point cloud and camera poses from your own footage.

The demo uses generated geometry, camera poses, depth and object bounds. The CLI produces separate COLMAP text models and PLY clouds for inspection in tools such as COLMAP, MeshLab or Blender. The browser planner currently edits the bundled room. Building a floor plan or furniture mesh from a CLI result requires separate modeling.

## Run locally

Install Node.js 22.22+ or Node.js 24 and use a recent browser with WebGL 2 for 3D. The floor plan works without WebGL.

```sh
git clone https://github.com/Roronoa1331/roomshift-3d-room-reconstruction.git
cd roomshift-3d-room-reconstruction
npm ci
npm run dev
```

Open [the original demo](http://127.0.0.1:5178/original/) or [the synthetic developer app](http://127.0.0.1:5178/). For a production build, run `npm run build` followed by `npm run preview` and open the address printed by Vite. The output in `dist/` can be served by a static web server, including from a subdirectory.

To package the original demo as a single HTML file, run `npm run portable:original` and open `standalone/ROOMSHIFT-Original.html`. Use `npm run portable` for the synthetic developer app. The browser uses its own storage for layouts. Export JSON to move layouts between browsers or between the hosted and local app. Retailer searches open external sites when selected.

## Reconstruct a video

Install Python 3.13 and [FFmpeg](https://ffmpeg.org/download.html) on your PATH. Create a virtual environment.

```sh
python -m venv .venv
```

On macOS or Linux

```sh
.venv/bin/python -m pip install -r tools/requirements.txt
.venv/bin/python tools/reconstruct.py public/scan/source.mp4 --output local/demo-scan --fps 8
```

On Windows PowerShell

```powershell
.\.venv\Scripts\python.exe -m pip install -r tools/requirements.txt
.\.venv\Scripts\python.exe tools/reconstruct.py public/scan/source.mp4 --output local/demo-scan --fps 8
```

Replace the sample clip with your video to process it locally. Use a new output directory for each run. The tool writes `summary.json` and, for each recovered component, a `points.ply` file plus text models containing camera intrinsics, image poses and 3D points. Keep private footage and derived files under the ignored `local/` folder or outside the checkout. See the [reconstruction guide](docs/reconstruction.md) for capture tips and format details.

Monocular reconstruction recovers geometry up to an arbitrary scale, rotation and translation. Use a measured reference to align and scale a real scan. Use direct measurements for physical fit decisions.

## Develop

| Location | Purpose |
| --- | --- |
| `src/` | Synthetic React and Three.js studio, layout state, geometry and exports |
| `original/` | Original ROOMSHIFT viewer and its Vite build |
| `modeling/`, `demo/` | Procedural room, synthetic camera renderer and asset manifest |
| `public/` | Generated viewer assets and third-party notices |
| `tools/` | Optional local reconstruction CLI |
| `scripts/` | Asset generation, packaging and automated checks |

```sh
npm test
npm run build
npx playwright-core install chromium
npm run test:browser
```

The demo assets are included in the checkout. To regenerate the synthetic assets, install FFmpeg and Playwright Chromium, then run `npm run demo`. Regeneration updates the asset manifest. See [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow and [SECURITY.md](SECURITY.md) for vulnerability reporting.

## License

Project code and synthetic demo assets are released under the [MIT License](LICENSE). The original room video, original room-specific models, and their rendered images and film are owner-authorized case study media. Rights to those assets remain with their owner. The original viewer's source code is under MIT. Dependencies and fonts retain their own terms. See [third-party notices](public/THIRD-PARTY.txt).
