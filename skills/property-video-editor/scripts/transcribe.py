#!/usr/bin/env python3
"""Transcribe talking clips (口播) with faster-whisper, word by word.

Usage:
  transcribe.py <clip> [<clip> ...] --out <工作文件夹>/transcripts
                [--model small] [--lang zh|en|ms|auto] [--prompt "项目名, 地名..."]

Writes, per clip:
  <stem>.json  {"src", "language", "segments":[{"start","end","text","words":[{"start","end","word"}]}]}
  <stem>.txt   readable transcript with [start-end] per sentence — read this to
               find 口误 / 重复 / 停顿 and pick the in/out points for the plan.

Times are seconds in the ORIGINAL clip. make_subtitles.py maps them onto the
edited timeline later.
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pv_common import expand, need  # noqa: E402


def load_audio(path):
    """Decode to 16 kHz mono float32 with ffmpeg (avoids faster-whisper's PyAV,
    whose newer releases break its decoder)."""
    import subprocess
    import numpy as np
    raw = subprocess.run([need("ffmpeg"), "-v", "error", "-i", str(path), "-vn", "-ac", "1",
                          "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("clips", nargs="+")
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="small", help="tiny/base/small/medium/large-v3; small is a good CPU default")
    ap.add_argument("--lang", default="auto")
    ap.add_argument("--prompt", default="", help="项目名、地名、发展商名，帮助认对专有名词")
    a = ap.parse_args()

    from faster_whisper import WhisperModel  # imported late so --help works without it

    out = expand(a.out)
    out.mkdir(parents=True, exist_ok=True)
    model = WhisperModel(a.model, device="auto", compute_type="int8")
    for clip in a.clips:
        src = expand(clip)
        segs, info = model.transcribe(
            load_audio(src), language=None if a.lang == "auto" else a.lang,
            word_timestamps=True, vad_filter=True,
            initial_prompt=a.prompt or None,
        )
        data = {"src": str(src), "language": info.language, "segments": []}
        lines = []
        for s in segs:
            words = [{"start": round(w.start, 3), "end": round(w.end, 3), "word": w.word} for w in (s.words or [])]
            data["segments"].append({"start": round(s.start, 3), "end": round(s.end, 3),
                                     "text": s.text.strip(), "words": words})
            lines.append(f"[{s.start:7.2f} - {s.end:7.2f}] {s.text.strip()}")
        (out / f"{src.stem}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        (out / f"{src.stem}.txt").write_text("\n".join(lines), encoding="utf-8")
        print(f"✓ {src.name}  语言={info.language}  {len(lines)} 句 → {out/(src.stem + '.txt')}")


if __name__ == "__main__":
    main()
