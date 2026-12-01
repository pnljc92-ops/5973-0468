"""Load an edit plan (plan.json) and lay it out on a timeline.

The plan format is documented in references/plan_format.md. Every other script
(make_subtitles, build_draft, render_preview) reads the plan through here so the
剪映 draft and the preview MP4 always agree on timing.
"""
from __future__ import annotations

import json
from pathlib import Path

from pv_common import IMAGE_EXT, expand, media_info


def _num(x, default=None):
    return default if x is None else float(x)


def load_plan(path: str | Path) -> dict:
    path = expand(path)
    plan = json.loads(path.read_text(encoding="utf-8"))
    base = path.parent

    def res(p):
        if not p:
            return p
        q = Path(str(p)).expanduser()
        return str(q if q.is_absolute() else (base / q).resolve())

    plan.setdefault("canvas", {})
    c = plan["canvas"]
    c.setdefault("width", 1080)
    c.setdefault("height", 1920)
    c.setdefault("fps", 30)

    t = 0.0
    for i, seg in enumerate(plan.get("main", [])):
        seg["src"] = res(seg["src"])
        seg["is_image"] = Path(seg["src"]).suffix.lower() in IMAGE_EXT
        speed = _num(seg.get("speed"), 1.0)
        seg["speed"] = speed
        if seg["is_image"]:
            if seg.get("duration") is None:
                raise ValueError(f"main[{i}] 是图片，需要 duration")
            seg["in"], seg["out"] = 0.0, float(seg["duration"])
            dur = float(seg["duration"])
        else:
            seg["in"] = _num(seg.get("in"), 0.0)
            if seg.get("out") is None:
                seg["out"] = media_info(seg["src"])["duration"]
            dur = (float(seg["out"]) - seg["in"]) / speed
        if dur <= 0:
            raise ValueError(f"main[{i}] 时长 <= 0，请检查 in/out")
        seg["t_start"], seg["t_end"] = t, t + dur
        t += dur
    plan["duration"] = t

    for key in ("broll", "overlays", "voiceover"):
        for i, seg in enumerate(plan.get(key, [])):
            seg["src"] = res(seg["src"])
            seg["is_image"] = Path(seg["src"]).suffix.lower() in IMAGE_EXT
            seg["speed"] = _num(seg.get("speed"), 1.0)
            seg["in"] = _num(seg.get("in"), 0.0)
            if seg.get("duration") is None:
                if seg["is_image"]:
                    raise ValueError(f"{key}[{i}] 是图片，需要 duration")
                full = media_info(seg["src"])["duration"]
                seg["duration"] = (full - seg["in"]) / seg["speed"]
            seg["at"] = float(seg.get("at", 0.0))
            seg["duration"] = float(seg["duration"])

    for tx in plan.get("texts", []):
        tx["at"] = float(tx.get("at", 0.0))
        tx["duration"] = float(tx["duration"])

    if plan.get("bgm"):
        plan["bgm"]["src"] = res(plan["bgm"]["src"])
    sub = plan.get("subtitles") or {}
    if sub.get("srt"):
        sub["srt"] = res(sub["srt"])
    return plan


def hex_rgb(h: str) -> tuple:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
