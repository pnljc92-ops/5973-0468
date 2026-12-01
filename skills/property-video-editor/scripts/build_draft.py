#!/usr/bin/env python3
"""Turn plan.json into a 剪映 (JianYing Pro) draft with pyJianYingDraft.

Usage:
  build_draft.py plan.json [--draft-dir <剪映草稿位置>] [--name 草稿名]

Tracks, bottom → top:
  bgm (audio) · voice (audio) · main (A-roll / photos) · broll · mg (透明 MOV 特效)
  · titles (文字) · subtitle (字幕)

Everything stays separate and editable in 剪映. The material files are NOT
copied: the draft points at their current location, so keep the 素材硬盘
connected when you open the draft.
"""
from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pv_common import expand, load_config, MAC_DRAFT_CANDIDATES, WIN_DRAFT_CANDIDATES  # noqa: E402
from pv_plan import hex_rgb, load_plan  # noqa: E402

import pyJianYingDraft as jy  # noqa: E402
from pyJianYingDraft import trange_seconds as ts  # noqa: E402


def lookup(enum_cls, name):
    if not name:
        return None
    try:
        return enum_cls.from_name(name)
    except Exception:
        print(f"⚠ 找不到「{name}」({enum_cls.__name__})，已跳过", file=sys.stderr)
        return None


def find_draft_dir(cli: str | None) -> Path:
    if cli:
        return expand(cli)
    cfg = load_config()
    if cfg.get("jianying_draft_dir"):
        return expand(cfg["jianying_draft_dir"])
    for c in MAC_DRAFT_CANDIDATES + WIN_DRAFT_CANDIDATES:
        if c.exists():
            return c
    raise SystemExit("找不到剪映草稿位置：请在 剪映 → 全局设置 → 草稿位置 查看，并用 --draft-dir 指定或写进 config")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("--draft-dir")
    ap.add_argument("--name")
    a = ap.parse_args()

    plan = load_plan(a.plan)
    c = plan["canvas"]
    name = a.name or plan.get("name") or Path(a.plan).stem
    folder = jy.DraftFolder(str(find_draft_dir(a.draft_dir)))
    script = folder.create_draft(name, int(c["width"]), int(c["height"]), fps=int(c["fps"]), allow_replace=True)

    specs = []
    if plan.get("bgm"):
        specs.append(jy.TrackSpec(jy.TrackType.audio, "bgm"))
    if plan.get("voiceover"):
        specs.append(jy.TrackSpec(jy.TrackType.audio, "voice"))
    specs.append(jy.TrackSpec(jy.TrackType.video, "main"))
    if plan.get("broll"):
        specs.append(jy.TrackSpec(jy.TrackType.video, "broll"))
    if plan.get("overlays"):
        specs.append(jy.TrackSpec(jy.TrackType.video, "mg"))
    if plan.get("texts"):
        specs.append(jy.TrackSpec(jy.TrackType.text, "titles"))
    script.append_tracks(specs)

    # --- main track (A-roll + photos), back to back
    main_segs = []
    for seg in plan["main"]:
        target = ts(seg["t_start"], end=seg["t_end"])
        if seg["is_image"]:
            vs = jy.VideoSegment(seg["src"], target)
        else:
            vs = jy.VideoSegment(seg["src"], target,
                                 source_timerange=ts(seg["in"], end=seg["out"]),
                                 volume=float(seg.get("volume", 1.0)))
        if seg.get("fill", "blur") == "blur":
            vs.add_background_filling("blur", 0.0625)  # 竖横不一致时模糊填充，不留黑边
        anim = lookup(jy.IntroType, seg.get("intro"))
        if anim:
            vs.add_animation(anim)
        main_segs.append((seg, vs))
    for (seg, vs), nxt in zip(main_segs, main_segs[1:] + [None]):
        tr = lookup(jy.TransitionType, seg.get("transition")) if nxt else None
        if tr:
            vs.add_transition(tr)  # 转场挂在前一段上
        script.add_segment(vs, "main")

    # --- B-roll above A-roll (A-roll audio keeps playing underneath)
    for seg in plan.get("broll", []):
        target = ts(seg["at"], duration=seg["duration"])
        if seg["is_image"]:
            vs = jy.VideoSegment(seg["src"], target)
        else:
            vs = jy.VideoSegment(seg["src"], target,
                                 source_timerange=ts(seg["in"], duration=seg["duration"] * seg["speed"]),
                                 volume=float(seg.get("volume", 0.0)))
        anim = lookup(jy.IntroType, seg.get("intro"))
        if anim:
            vs.add_animation(anim)
        script.add_segment(vs, "broll")

    # --- motion graphics (transparent MOV from HyperFrames)
    for seg in plan.get("overlays", []):
        vs = jy.VideoSegment(seg["src"], ts(seg["at"], duration=seg["duration"]),
                             source_timerange=ts(seg["in"], duration=seg["duration"]), volume=0.0)
        script.add_segment(vs, "mg")

    # --- voice-over and BGM
    for seg in plan.get("voiceover", []):
        aud = jy.AudioSegment(seg["src"], ts(seg["at"], duration=seg["duration"]),
                              source_timerange=ts(seg["in"], duration=seg["duration"]),
                              volume=float(seg.get("volume", 1.0)))
        script.add_segment(aud, "voice")
    bgm = plan.get("bgm")
    if bgm:
        from pv_common import media_info
        bgm_len = media_info(bgm["src"])["duration"] - float(bgm.get("in", 0))
        t, total, pieces = 0.0, plan["duration"], []
        while t < total - 0.05:  # loop the song if the video is longer
            d = min(bgm_len, total - t)
            pieces.append((t, d))
            t += d
        for i, (t, d) in enumerate(pieces):
            aud = jy.AudioSegment(bgm["src"], ts(t, duration=d),
                                  source_timerange=ts(float(bgm.get("in", 0)), duration=d),
                                  volume=float(bgm.get("volume", 0.25)))
            fin = float(bgm.get("fade_in", 0.5)) if i == 0 else 0
            fout = float(bgm.get("fade_out", 1.5)) if i == len(pieces) - 1 else 0
            if fin or fout:
                aud.add_fade(f"{fin}s", f"{fout}s")
            script.add_segment(aud, "bgm")

    # --- titles / 卖点文字
    for tx in plan.get("texts", []):
        style = jy.TextStyle(size=float(tx.get("size", 10)), bold=bool(tx.get("bold", True)),
                             color=hex_rgb(tx.get("color", "#FFFFFF")), align=1,
                             auto_wrapping=True, max_line_width=0.85)
        seg = jy.TextSegment(tx["text"], ts(tx["at"], duration=tx["duration"]), style=style,
                             clip_settings=jy.ClipSettings(transform_y=float(tx.get("y", 0.6))),
                             border=jy.TextBorder(color=(0, 0, 0), width=30) if tx.get("outline", True) else None)
        anim = lookup(jy.TextIntro, tx.get("intro"))
        if anim:
            seg.add_animation(anim)
        script.add_segment(seg, "titles")

    # --- subtitles
    sub = plan.get("subtitles") or {}
    if sub.get("srt") and sub.get("enabled", True):
        vertical = c["height"] > c["width"]
        script.import_srt(sub["srt"], "subtitle",
                          text_style=jy.TextStyle(size=float(sub.get("size", 7 if vertical else 5)), align=1,
                                                  color=hex_rgb(sub.get("color", "#FFFFFF")),
                                                  auto_wrapping=True, max_line_width=0.82),
                          clip_settings=jy.ClipSettings(transform_y=float(sub.get("y", -0.55 if vertical else -0.8))))

    script.save()
    draft_path = Path(folder.folder_path) / name
    # 剪映 Mac 版读取 draft_info.json（pyJianYingDraft issue #171），两份都写上
    shutil.copy(draft_path / "draft_content.json", draft_path / "draft_info.json")
    print(f"✓ 剪映草稿已生成：{draft_path}")
    print(f"  时长 {plan['duration']:.1f}s · {c['width']}x{c['height']} · 重开剪映即可在草稿列表看到「{name}」")


if __name__ == "__main__":
    main()
