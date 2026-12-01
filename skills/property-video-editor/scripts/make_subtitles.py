#!/usr/bin/env python3
"""Build the subtitle file for the EDITED video from the word timings of the
original clips, so subtitles stay in sync after cuts and speed changes.

Usage:
  make_subtitles.py plan.json --transcripts <工作文件夹>/transcripts --out subs.srt
                    [--script s|t] [--max-chars 12] [--fix 错字=正字 ...]

- Only words that fall inside each main / voiceover clip's in–out range are kept.
- Lines break at punctuation, at pauses > 0.6 s, or when they get too long.
- --script t converts to 繁体 (台湾用字), s to 简体.
- --fix corrects names Whisper keeps mishearing, e.g. --fix 双子塔=双峰塔
"""
import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pv_common import expand, load_config  # noqa: E402
from pv_plan import load_plan  # noqa: E402

PUNCT_BREAK = set("，。！？；、,.!?;…")
CJK = re.compile(r"[㐀-鿿豈-﫿]")


def fmt(t: float) -> str:
    t = max(t, 0)
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def visual_len(s: str) -> float:
    # a CJK char ≈ 1 unit, a latin char ≈ 0.5
    return sum(1 if CJK.match(ch) else 0.5 for ch in s)


def clip_words(seg, transcript, t_key="t_start", clip_id=0):
    """Words of one clip that fall in [in, out], moved onto the timeline."""
    lo, hi, speed = seg["in"], seg.get("out", seg["in"] + seg.get("duration", 0) * seg["speed"]), seg["speed"]
    base = seg[t_key] if t_key in seg else seg["at"]
    out = []
    for s in transcript["segments"]:
        for w in s["words"]:
            mid = (w["start"] + w["end"]) / 2
            if lo <= mid <= hi:
                out.append({"start": base + (max(w["start"], lo) - lo) / speed,
                            "end": base + (min(w["end"], hi) - lo) / speed,
                            "word": w["word"], "clip": clip_id})
    return out


def group(words, max_chars):
    lines, cur = [], []
    for w in words:
        if cur and (w["start"] - cur[-1]["end"] > 0.6 or w["clip"] != cur[-1]["clip"]
                    or visual_len("".join(x["word"] for x in cur) + w["word"]) > max_chars):
            lines.append(cur)
            cur = []
        cur.append(w)
        if w["word"].strip()[-1:] in PUNCT_BREAK:
            lines.append(cur)
            cur = []
    if cur:
        lines.append(cur)
    result = []
    for ln in lines:
        text = "".join(x["word"] for x in ln).strip()
        text = re.sub(r"\s+", " ", text)
        text = re.sub(r"(?<=[㐀-鿿]) (?=[㐀-鿿])", "", text)
        text = text.strip("，。、；,;. ")  # 字幕行尾不留标点
        if text:
            result.append({"start": ln[0]["start"], "end": ln[-1]["end"], "text": text})
    # close tiny gaps so subtitles don't flicker
    for a, b in zip(result, result[1:]):
        if 0 < b["start"] - a["end"] < 0.25:
            a["end"] = b["start"]
    return result


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("--transcripts", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--script", choices=["s", "t", "keep"], default=None)
    ap.add_argument("--max-chars", type=float, default=None)
    ap.add_argument("--fix", nargs="*", default=[])
    a = ap.parse_args()

    plan = load_plan(a.plan)
    cfg = load_config()
    script = a.script or cfg.get("subtitle_script", "s")
    vertical = plan["canvas"]["height"] > plan["canvas"]["width"]
    max_chars = a.max_chars or (12 if vertical else 18)
    tdir = expand(a.transcripts)

    words, cid = [], 0
    for key, tkey in (("main", "t_start"), ("voiceover", "at")):
        for seg in plan.get(key, []):
            if seg.get("is_image") or seg.get("subtitles") is False:
                continue
            js = tdir / (Path(seg["src"]).stem + ".json")
            if not js.exists():
                continue
            cid += 1
            words += clip_words(seg, json.loads(js.read_text(encoding="utf-8")), tkey, cid)
    words.sort(key=lambda w: w["start"])
    lines = group(words, max_chars)

    conv = None
    if script in ("s", "t"):
        try:
            import opencc
            conv = opencc.OpenCC("s2twp" if script == "t" else "t2s")
        except Exception:
            print("⚠ 没装 opencc，无法转换简繁，字幕保持原样", file=sys.stderr)
    fixes = [f.split("=", 1) for f in a.fix if "=" in f]
    srt = []
    for i, ln in enumerate(lines, 1):
        text = conv.convert(ln["text"]) if conv else ln["text"]
        for wrong, right in fixes:
            text = text.replace(wrong, right)
        srt.append(f"{i}\n{fmt(ln['start'])} --> {fmt(ln['end'])}\n{text}\n")
    out = expand(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(srt), encoding="utf-8")
    print(f"✓ {len(srt)} 行字幕 → {out}")


if __name__ == "__main__":
    main()
