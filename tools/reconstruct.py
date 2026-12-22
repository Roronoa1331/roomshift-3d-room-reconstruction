"""Recover a sparse point cloud and camera poses from a local video using CPU COLMAP."""
from argparse import ArgumentParser
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory


def reconstruct(source: Path, output: Path, fps: float, limit: int):
    import pycolmap as colmap

    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg is required. Install it and add it to PATH.")
    if not source.is_file():
        raise RuntimeError("The input must be an existing local video file.")
    if output.exists():
        raise RuntimeError("Choose a new output directory.")
    output.parent.mkdir(parents=True, exist_ok=True)
    # Use fresh working data for each run. Publish only completed reconstruction files.
    with TemporaryDirectory(prefix=".roomshift-", dir=output.parent) as scratch:
        root = Path(scratch)
        frames = root / "frames"
        models = root / "models"
        staged = root / "result"
        for directory in (frames, models, staged):
            directory.mkdir()
        subprocess.run(
            [ffmpeg, "-nostdin", "-hide_banner", "-loglevel", "error", "-i", str(source),
             "-vf", f"fps={fps},scale=w='min(iw,1600)':h=-2", "-frames:v", str(limit),
             "-q:v", "2", str(frames / "%06d.jpg")],
            check=True,
        )
        count = len(list(frames.glob("*.jpg")))
        if count < 8:
            raise RuntimeError("Fewer than eight frames were sampled. Try a longer clip or higher --fps.")
        database = root / "database.db"
        extraction = colmap.FeatureExtractionOptions(num_threads=4, use_gpu=False)
        extraction.sift.max_num_features = 4096
        colmap.extract_features(
            database, frames, camera_mode=colmap.CameraMode.SINGLE,
            reader_options=colmap.ImageReaderOptions(camera_model="SIMPLE_RADIAL"),
            extraction_options=extraction, device=colmap.Device.cpu,
        )
        colmap.match_exhaustive(
            database, matching_options=colmap.FeatureMatchingOptions(num_threads=4, use_gpu=False),
            device=colmap.Device.cpu,
        )
        options = colmap.IncrementalPipelineOptions(
            min_model_size=4, num_threads=4, random_seed=36, max_num_models=5,
        )
        options.mapper.init_min_tri_angle = 6
        recovered = colmap.incremental_mapping(database, frames, models, options=options)
        if not recovered:
            raise RuntimeError("No connected model found. Try a slower clip with sideways camera motion and more textured surfaces.")
        report = []
        ordered = sorted(recovered.values(), key=lambda model: (-model.num_reg_images(), -model.num_points3D()))
        for index, model in enumerate(ordered, start=1):
            if model.num_points3D() == 0:
                continue
            component = staged / f"component-{index}"
            component.mkdir()
            model.write_text(component)
            model.export_PLY(component / "points.ply")
            report.append({
                "directory": component.name,
                "registered_frames": model.num_reg_images(),
                "points": model.num_points3D(),
            })
        if not report:
            raise RuntimeError("The solver returned no triangulated points.")
        (staged / "summary.json").write_text(json.dumps({
            "sampled_frames": count, "sampling_fps": fps, "units": "arbitrary",
            "components": report,
        }, indent=2) + "\n", encoding="utf-8")
        staged.rename(output)
        return report


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("--output", type=Path, required=True, help="new directory for models and summary")
    parser.add_argument("--fps", type=float, default=4, help="sample frames per second (default: 4)")
    parser.add_argument("--max-frames", type=int, default=120, help="stop after this many sampled frames")
    args = parser.parse_args()
    if not 0.1 <= args.fps <= 30 or not 8 <= args.max_frames <= 240:
        parser.error("--fps must be within 0.1–30 and --max-frames within 8–240")
    output = args.output.resolve()
    workspace = Path(__file__).resolve().parents[1]
    if output.is_relative_to(workspace) and not output.is_relative_to(workspace / "local"):
        parser.error("use local/ or a directory outside the checkout for derived room data")
    try:
        result = reconstruct(args.video.resolve(), output, args.fps, args.max_frames)
    except ImportError:
        print("Install the optional dependencies from tools/requirements.txt.", file=sys.stderr)
        return 1
    except (RuntimeError, OSError, subprocess.CalledProcessError) as error:
        print(f"Reconstruction failed: {error}", file=sys.stderr)
        return 1
    print(f"Saved {len(result)} sparse component(s) to {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
