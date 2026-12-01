"""Shared helpers for the property-video-editor skill: config, ffprobe, paths."""
from __future__ import annotations

import json
import os
import platform
import shutil
import subprocess
from pathlib import Path

HOME = Path.home()
CONFIG_DIR = HOME / ".property-video"
CONFIG_PATH = CONFIG_DIR / "config.json"

VIDEO_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".avi", ".mts", ".webm", ".hevc"}
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".heic", ".webp", ".tif", ".tiff"}
AUDIO_EXT = {".mp3", ".m4a", ".wav", ".aac", ".flac", ".ogg"}

# Known JianYing (剪映专业版) draft folders on macOS. The sandboxed App Store
# build keeps drafts inside its container; the website build uses ~/Movies.
MAC_DRAFT_CANDIDATES = [
    HOME / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft",
    HOME / "Library/Containers/com.lemon.lvpro/Data/Movies/JianyingPro/User Data/Projects/com.lveditor.draft",
]
WIN_DRAFT_CANDIDATES = [
    HOME / "AppData/Local/JianyingPro/User Data/Projects/com.lveditor.draft",
]

DEFAULT_CONFIG = {
    "jianying_draft_dir": "",
    "material_roots": [],          # e.g. ["/Volumes/素材硬盘/房产素材", "~/Documents/房产素材"]
    "output_dir": "~/Documents/房产素材/成品",
    "photos_album": "剪辑素材",
    "subtitle_script": "s",        # s = 简体, t = 繁体(台湾)
    "subtitle_font": "",           # empty = platform default
    "brand": {
        "name": "",
        "primary_color": "#C8A45C",
        "secondary_color": "#1E2A38",
        "logo": "",
        "phone": "",
        "whatsapp": "",
    },
}


def load_config() -> dict:
    cfg = json.loads(json.dumps(DEFAULT_CONFIG))
    if CONFIG_PATH.exists():
        user = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        for k, v in user.items():
            if isinstance(v, dict) and isinstance(cfg.get(k), dict):
                cfg[k].update(v)
            else:
                cfg[k] = v
    return cfg


def save_config(cfg: dict) -> None:
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    CONFIG_PATH.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")


def expand(p: str | os.PathLike) -> Path:
    return Path(os.path.expandvars(os.path.expanduser(str(p)))).resolve()


def default_font() -> str:
    sysname = platform.system()
    if sysname == "Darwin":
        return "PingFang SC"
    if sysname == "Windows":
        return "Microsoft YaHei"
    return "WenQuanYi Zen Hei"


def need(tool: str) -> str:
    path = shutil.which(tool)
    if not path:
        raise SystemExit(f"缺少 {tool}，请先运行 setup_check.py 安装")
    return path


def ffprobe(path: str | os.PathLike) -> dict:
    out = subprocess.run(
        [need("ffprobe"), "-v", "error", "-print_format", "json",
         "-show_format", "-show_streams", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout
    return json.loads(out)


def media_info(path: str | os.PathLike) -> dict:
    """Compact facts about one media file: kind, duration, display size, audio."""
    path = Path(path)
    ext = path.suffix.lower()
    kind = "video" if ext in VIDEO_EXT else "image" if ext in IMAGE_EXT else "audio" if ext in AUDIO_EXT else "other"
    info = {"path": str(path), "name": path.name, "kind": kind}
    try:
        data = ffprobe(path)
    except subprocess.CalledProcessError as e:
        info["error"] = (e.stderr or "").strip()[-300:]
        return info
    v = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
    a = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
    dur = data.get("format", {}).get("duration")
    info["duration"] = round(float(dur), 3) if dur and kind != "image" else None
    info["has_audio"] = a is not None
    if v:
        w, h = int(v.get("width", 0)), int(v.get("height", 0))
        rot = 0
        for sd in v.get("side_data_list", []) or []:
            if "rotation" in sd:
                rot = int(float(sd["rotation"]))
        if "rotate" in (v.get("tags") or {}):
            rot = int(v["tags"]["rotate"])
        if abs(rot) % 180 == 90:
            w, h = h, w
        info.update(width=w, height=h,
                    orientation="竖屏" if h > w else "横屏" if w > h else "方形",
                    alpha=v.get("pix_fmt", "").startswith(("yuva", "rgba", "argb", "bgra")) or v.get("codec_name") == "prores" and "4444" in (v.get("profile") or ""))
        rate = v.get("avg_frame_rate", "0/1")
        try:
            n, d = rate.split("/")
            info["fps"] = round(int(n) / int(d), 2) if int(d) else None
        except ValueError:
            info["fps"] = None
    tags = data.get("format", {}).get("tags", {}) or {}
    info["created"] = tags.get("creation_time") or tags.get("com.apple.quicktime.creationdate")
    return info


def iter_media(root: Path, kinds=("video", "image", "audio")):
    exts = set()
    if "video" in kinds:
        exts |= VIDEO_EXT
    if "image" in kinds:
        exts |= IMAGE_EXT
    if "audio" in kinds:
        exts |= AUDIO_EXT
    for p in sorted(root.rglob("*")):
        if p.is_file() and p.suffix.lower() in exts and not p.name.startswith("."):
            yield p
