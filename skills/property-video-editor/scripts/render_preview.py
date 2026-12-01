#!/usr/bin/env python3
"""Render plan.json straight to an MP4 with ffmpeg: the phone-friendly preview
(and, when nobody is at the Mac to export from 剪映, a usable cut).

Usage:
  render_preview.py plan.json --out preview.mp4 [--work <tmp folder>] [--crf 20]

Matches the 剪映 draft's timing (same plan). Differences: transitions and 剪映
动画 are shown as straight cuts; fonts are the system font.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pv_common import default_font, expand, load_config, media_info, need  # noqa: E402
from pv_plan import load_plan  # noqa: E402

FF = None


def run(args):
    r = subprocess.run([FF, "-v", "error", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("ffmpeg 失败：\n" + r.stderr[-2000:])


def atempo(speed):
    parts, s = [], speed
    while s > 2.0:
        parts.append("atempo=2.0")
        s /= 2.0
    while s < 0.5:
        parts.append("atempo=0.5")
        s /= 0.5
    parts.append(f"atempo={s:.5f}")
    return ",".join(parts)


def fit_filter(W, H, fill):
    """Fit any clip into W×H. fill=blur: blurred copy behind instead of black bars."""
    fg = f"scale={W}:{H}:force_original_aspect_ratio=decrease,setsar=1"
    if fill != "blur":
        return f"{fg},pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:black"
    return (f"split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
            f"boxblur=30:2[bg];[b]{fg}[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2")


def normalize(seg, out, W, H, fps, with_audio=True):
    dur = seg["t_end"] - seg["t_start"] if "t_end" in seg else seg["duration"]
    speed = seg.get("speed", 1.0)
    if seg["is_image"]:
        inp = ["-loop", "1", "-framerate", str(fps), "-t", f"{dur:.3f}", "-i", seg["src"]]
        has_a = False
    else:
        inp = ["-ss", f"{seg['in']:.3f}", "-t", f"{dur * speed:.3f}", "-i", seg["src"]]
        has_a = media_info(seg["src"]).get("has_audio")
    vf = f"[0:v]setpts=(PTS-STARTPTS)/{speed},{fit_filter(W, H, seg.get('fill', 'blur'))},fps={fps},format=yuv420p[v]"
    args = inp
    maps = ["-map", "[v]"]
    if with_audio:
        if has_a:
            vol = float(seg.get("volume", 1.0))
            vf += f";[0:a]asetpts=PTS-STARTPTS,{atempo(speed)},volume={vol},aresample=48000,aformat=channel_layouts=stereo[a]"
        else:
            args = args + ["-f", "lavfi", "-t", f"{dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
            vf += ";[1:a]anull[a]"
        maps += ["-map", "[a]", "-c:a", "aac", "-b:a", "192k"]
    run([*args, "-filter_complex", vf, *maps, "-t", f"{dur:.3f}",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", str(out)])


def ass_time(t):
    cs = int(round(t * 100))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02}:{s:02}.{cs:02}"


def ass_color(hexstr, alpha=0):
    h = hexstr.lstrip("#")
    return f"&H{alpha:02X}{h[4:6]}{h[2:4]}{h[0:2]}".upper()


def parse_srt(path):
    blocks = Path(path).read_text(encoding="utf-8").strip().split("\n\n")
    out = []
    for b in blocks:
        lines = b.strip().splitlines()
        if len(lines) < 3:
            continue

        def t(s):
            hh, mm, rest = s.strip().split(":")
            ss, ms = rest.split(",")
            return int(hh) * 3600 + int(mm) * 60 + int(ss) + int(ms) / 1000
        a, b2 = lines[1].split("-->")
        out.append((t(a), t(b2), "\\N".join(lines[2:])))
    return out


def build_ass(plan, path, font):
    W, H = plan["canvas"]["width"], plan["canvas"]["height"]
    vertical = H > W
    unit = H / 1920 * (9 if vertical else 16)   # ≈ 剪映字号 → 像素

    def ypx(y):
        return int(H / 2 * (1 - y))
    ev = []
    sub = plan.get("subtitles") or {}
    if sub.get("srt") and sub.get("enabled", True):
        size = int(float(sub.get("size", 7 if vertical else 5)) * unit)
        y = ypx(float(sub.get("y", -0.55 if vertical else -0.8)))
        for a, b, text in parse_srt(sub["srt"]):
            ev.append(f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Sub,,0,0,0,,"
                      f"{{\\an5\\pos({W//2},{y})\\fs{size}\\1c{ass_color(sub.get('color', '#FFFFFF'))}}}{text}")
    for tx in plan.get("texts", []):
        size = int(float(tx.get("size", 10)) * unit)
        body = tx["text"].replace("\n", "\\N")
        ev.append(f"Dialogue: 1,{ass_time(tx['at'])},{ass_time(tx['at'] + tx['duration'])},Title,,0,0,0,,"
                  f"{{\\an5\\pos({W//2},{ypx(float(tx.get('y', 0.6)))})\\fs{size}\\b{1 if tx.get('bold', True) else 0}"
                  f"\\1c{ass_color(tx.get('color', '#FFFFFF'))}\\fad(200,200)}}{body}")
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,{font},60,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,4,1,5,60,60,60,1
Style: Title,{font},90,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,6,2,5,60,60,60,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    Path(path).write_text(header + "\n".join(ev) + "\n", encoding="utf-8")
    return bool(ev)


def main():
    global FF
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("--out", required=True)
    ap.add_argument("--work")
    ap.add_argument("--crf", type=int, default=20)
    a = ap.parse_args()
    FF = need("ffmpeg")

    plan = load_plan(a.plan)
    W, H, fps = plan["canvas"]["width"], plan["canvas"]["height"], plan["canvas"]["fps"]
    total = plan["duration"]
    work = expand(a.work) if a.work else Path(tempfile.mkdtemp(prefix="pv_"))
    work.mkdir(parents=True, exist_ok=True)
    cfg = load_config()
    font = cfg.get("subtitle_font") or default_font()

    # 1. main track → one continuous base video
    parts = []
    for i, seg in enumerate(plan["main"]):
        p = work / f"main_{i:03}.mp4"
        normalize(seg, p, W, H, fps)
        parts.append(p)
        print(f"  主轨 {i+1}/{len(plan['main'])} ✓")
    lst = work / "concat.txt"
    lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf-8")
    base = work / "base.mp4"
    run(["-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(base)])

    # 2. overlays: B-roll, MG, voice-over, BGM, then subtitles/titles
    inputs = ["-i", str(base)]
    fc, last, n = [], "[0:v]", 1
    for i, seg in enumerate(plan.get("broll", [])):
        p = work / f"broll_{i:03}.mp4"
        normalize({**seg, "fill": seg.get("fill", "blur")}, p, W, H, fps, with_audio=False)
        inputs += ["-i", str(p)]
        at, d = seg["at"], seg["duration"]
        fc.append(f"[{n}:v]setpts=PTS-STARTPTS+{at}/TB[b{i}];{last}[b{i}]overlay=enable='between(t,{at},{at + d})':eof_action=pass[vb{i}]")
        last, n = f"[vb{i}]", n + 1
    for i, seg in enumerate(plan.get("overlays", [])):
        inputs += ["-ss", f"{seg['in']:.3f}", "-t", f"{seg['duration']:.3f}", "-i", seg["src"]]
        at = seg["at"]
        fc.append(f"[{n}:v]scale={W}:{H}:force_original_aspect_ratio=decrease,format=yuva420p,"
                  f"setpts=PTS-STARTPTS+{at}/TB[m{i}];{last}[m{i}]overlay=(W-w)/2:(H-h)/2:eof_action=pass:format=auto[vm{i}]")
        last, n = f"[vm{i}]", n + 1
    ass = work / "subs.ass"
    if build_ass(plan, ass, font):
        esc = ass.as_posix().replace(":", "\\:").replace("'", "\\'")
        fc.append(f"{last}ass='{esc}'[vs]")
        last = "[vs]"
    fc.append(f"{last}format=yuv420p[vout]")

    amix = ["[0:a]"]
    for i, seg in enumerate(plan.get("voiceover", [])):
        inputs += ["-ss", f"{seg['in']:.3f}", "-t", f"{seg['duration']:.3f}", "-i", seg["src"]]
        ms = int(seg["at"] * 1000)
        fc.append(f"[{n}:a]volume={float(seg.get('volume', 1.0))},adelay={ms}|{ms},aresample=48000[vo{i}]")
        amix.append(f"[vo{i}]")
        n += 1
    bgm = plan.get("bgm")
    if bgm:
        inputs += ["-stream_loop", "-1", "-ss", f"{float(bgm.get('in', 0)):.3f}", "-i", bgm["src"]]
        fo = float(bgm.get("fade_out", 1.5))
        fc.append(f"[{n}:a]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,volume={float(bgm.get('volume', 0.25))},"
                  f"afade=t=in:d={float(bgm.get('fade_in', 0.5))},afade=t=out:st={max(total - fo, 0):.3f}:d={fo},aresample=48000[bgm]")
        amix.append("[bgm]")
        n += 1
    fc.append(f"{''.join(amix)}amix=inputs={len(amix)}:duration=first:normalize=0[aout]")

    out = expand(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    run([*inputs, "-filter_complex", ";".join(fc), "-map", "[vout]", "-map", "[aout]",
         "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf),
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out)])
    print(f"✓ 预览 MP4：{out}  ({total:.1f}s, {W}x{H})")


if __name__ == "__main__":
    main()
