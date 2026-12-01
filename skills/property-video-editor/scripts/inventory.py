#!/usr/bin/env python3
"""List every clip/photo/audio in a folder and make a contact sheet per video,
so Claude can *see* the footage before choosing shots.

Usage:
  inventory.py <素材文件夹> --out <工作文件夹>/inventory [--frames 6]

Writes:
  inventory.json        one entry per file (duration, 竖屏/横屏, audio, ...)
  sheets/<name>.jpg     a grid of frames for each video; the frame times are in
                        inventory.json under "sheet_times" (left→right, top→bottom)
"""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pv_common import expand, iter_media, media_info, need  # noqa: E402


def contact_sheet(src: Path, dur: float, out: Path, frames: int) -> list:
    cols = 3
    rows = math.ceil(frames / cols)
    times = [round((i + 0.5) * dur / frames, 2) for i in range(frames)]
    # fps=frames/dur samples evenly; tile packs them into one image.
    vf = f"fps={frames}/{max(dur, 0.1)},scale=360:-2,tile={cols}x{rows}:padding=4:color=white"
    subprocess.run([need("ffmpeg"), "-v", "error", "-y", "-i", str(src), "-vf", vf,
                    "-frames:v", "1", "-q:v", "4", str(out)], check=True)
    return times


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--out", required=True)
    ap.add_argument("--frames", type=int, default=6)
    ap.add_argument("--no-sheets", action="store_true")
    a = ap.parse_args()

    root = expand(a.folder)
    out = expand(a.out)
    (out / "sheets").mkdir(parents=True, exist_ok=True)
    items = []
    for p in iter_media(root):
        info = media_info(p)
        info["rel"] = str(p.relative_to(root))
        if info["kind"] == "video" and info.get("duration") and not a.no_sheets:
            sheet = out / "sheets" / (p.stem + ".jpg")
            try:
                info["sheet_times"] = contact_sheet(p, info["duration"], sheet, a.frames)
                info["sheet"] = str(sheet)
            except subprocess.CalledProcessError:
                info["sheet_error"] = True
        items.append(info)
        print(f"{info['kind']:5}  {info.get('duration') or '':>7}s  {info.get('orientation',''):3}  "
              f"{'有声' if info.get('has_audio') else '无声'}  {info['rel']}")
    (out / "inventory.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n共 {len(items)} 个文件 → {out/'inventory.json'}")


if __name__ == "__main__":
    main()
