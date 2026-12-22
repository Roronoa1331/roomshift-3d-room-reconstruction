# Local video reconstruction

The optional CLI runs three local stages. FFmpeg samples and scales frames. PyCOLMAP extracts SIFT features and matches the sampled images on CPU. Incremental structure from motion estimates camera intrinsics, camera poses and sparse 3D points. See the upstream [PyCOLMAP reference](https://colmap.github.io/pycolmap/pycolmap.html).

## Capture

Use one lens and a steady exposure. Move the camera sideways as well as forward so nearby and distant features change relative positions. Keep overlap between adjacent views. Textured surfaces are easier to match than blank walls, glossy reflections or moving objects. Choose footage you have permission to process.

The default settings sample four frames per second and stop at 120 frames. Increase `--fps` for a short clip or trim a long clip before processing. Matching work grows with the number of frame pairs. The CLI accepts up to 240 sampled frames.

## Output

`summary.json` reports the sample rate, sampled frame count and each component's registered frame and point counts. Each component contains standard COLMAP text files and a colored `points.ply` cloud. Components are ordered by registered view count and then point count. Load `points.ply` in a point-cloud viewer or open the text models in COLMAP. Multiple components have independent coordinate frames. Estimate a similarity transform with common landmarks and a measured reference before combining them or measuring in metres.

The synthetic browser scan is a teaching fixture. The original demo includes the precomputed survey and procedural scenes from the original room project. Its camera poses, object bounds and depth derive from the known procedural scene. The local CLI uses image matches to recover the sparse geometry. Dense surfaces, floor plans and furniture need a separate modeling step.

## Troubleshooting

- If FFmpeg is missing, install it, reopen the terminal and run `ffmpeg -version`.
- If sampling returns fewer than eight frames, choose a longer clip or a higher `--fps`.
- If no model registers, use more overlapping views with sideways motion. A static pan from a single position provides little triangulation baseline.
- If the result consists of several components, check for a rapid turn, a dark corridor or another gap in visual overlap.
