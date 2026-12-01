#!/usr/bin/env python3
"""Check (and with --install, set up) everything the skill needs on this Mac.

Usage:
  python3 setup_check.py            # report only
  python3 setup_check.py --install  # create ~/.property-video/venv and pip-install the Python parts

Homebrew installs (ffmpeg, node) are printed as commands for Claude to run with
the person's OK; this script never runs brew itself.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from pv_common import CONFIG_PATH, MAC_DRAFT_CANDIDATES, WIN_DRAFT_CANDIDATES, load_config  # noqa: E402

VENV = Path.home() / ".property-video" / "venv"
PY_PKGS = ["pyJianYingDraft", "faster-whisper", "opencc-python-reimplemented"]


def venv_python() -> Path:
    return VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def ok(flag, msg, fix=""):
    print(("  ✅ " if flag else "  ❌ ") + msg + ("" if flag or not fix else f"\n       → {fix}"))
    return bool(flag)


def node_version():
    if not shutil.which("node"):
        return None
    out = subprocess.run(["node", "-v"], capture_output=True, text=True).stdout.strip().lstrip("v")
    try:
        return tuple(int(x) for x in out.split(".")[:2])
    except ValueError:
        return None


def hyperframes_skill_installed() -> bool:
    roots = [Path.home() / ".claude/skills", Path.home() / ".claude/plugins", Path.home() / ".agents/skills"]
    for r in roots:
        if r.exists() and any(p.name == "hyperframes" for p in r.rglob("hyperframes") if p.is_dir()):
            return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--install", action="store_true")
    a = ap.parse_args()
    brew = "brew" if shutil.which("brew") else None
    all_ok = True

    print("1) 基本工具")
    all_ok &= ok(shutil.which("ffmpeg") and shutil.which("ffprobe"), "ffmpeg / ffprobe",
                 "brew install ffmpeg" if brew else "先装 Homebrew（https://brew.sh），再 brew install ffmpeg")
    nv = node_version()
    all_ok &= ok(nv is not None and nv >= (22, 19), f"Node.js ≥ 22.19（现在：{'.'.join(map(str, nv)) if nv else '没有'}）",
                 "brew install node" if brew else "安装 Node.js 22 LTS")

    print("2) Python 环境（~/.property-video/venv）")
    if a.install and not venv_python().exists():
        print("     建立 venv …")
        subprocess.run([sys.executable, "-m", "venv", str(VENV)], check=True)
    if a.install and venv_python().exists():
        print("     安装/更新 " + " ".join(PY_PKGS) + " …")
        subprocess.run([str(venv_python()), "-m", "pip", "install", "-q", "--upgrade", "pip"], check=False)
        subprocess.run([str(venv_python()), "-m", "pip", "install", "-q", "--upgrade", *PY_PKGS], check=True)
    have_venv = venv_python().exists()
    all_ok &= ok(have_venv, f"venv：{venv_python()}", "python3 setup_check.py --install")
    if have_venv:
        for mod, pkg in (("pyJianYingDraft", "pyJianYingDraft"), ("faster_whisper", "faster-whisper"), ("opencc", "opencc")):
            r = subprocess.run([str(venv_python()), "-c", f"import {mod}"], capture_output=True)
            all_ok &= ok(r.returncode == 0, pkg, "python3 setup_check.py --install")

    print("3) HyperFrames（做 MG 特效）")
    all_ok &= ok(hyperframes_skill_installed(), "HyperFrames skill",
                 "claude plugin marketplace add heygen-com/hyperframes && claude plugin install hyperframes@hyperframes"
                 "（或 npx skills add heygen-com/hyperframes）")

    print("4) 剪映草稿位置")
    cfg = load_config()
    d = cfg.get("jianying_draft_dir")
    if d:
        all_ok &= ok(Path(os.path.expanduser(d)).exists(), f"config 指定：{d}", "路径不存在，请在 剪映 → 全局设置 → 草稿位置 重新确认")
    else:
        found = [str(c) for c in MAC_DRAFT_CANDIDATES + WIN_DRAFT_CANDIDATES if c.exists()]
        all_ok &= ok(bool(found), "找到：" + (found[0] if found else "没有"),
                     "打开剪映 → 全局设置 → 草稿位置，再运行 config.py set jianying_draft_dir "<路径>"")

    print("5) 素材来源（config: material_roots）")
    roots = cfg.get("material_roots") or []
    if not roots:
        ok(False, "还没设定素材文件夹", "问用户外接硬盘 / iCloud 文件夹的位置，写进 config")
    for r in roots:
        all_ok &= ok(Path(os.path.expanduser(r)).exists(), r, "硬盘没接上或路径改了（外接硬盘在 /Volumes/ 下）")

    print(f"\nconfig 文件：{CONFIG_PATH}")
    print(json.dumps(cfg, ensure_ascii=False, indent=1))
    print("\n全部就绪 ✅" if all_ok else "\n还有 ❌ 项要处理")
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
