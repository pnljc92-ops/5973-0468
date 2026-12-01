#!/usr/bin/env python3
"""Read or change the person's saved settings (~/.property-video/config.json).

  config.py show
  config.py set jianying_draft_dir "~/Movies/JianyingPro/User Data/Projects/com.lveditor.draft"
  config.py set material_roots '["/Volumes/素材硬盘/房产素材", "~/Documents/房产素材"]'
  config.py set brand.phone "+60 12-345 6789"
Values that parse as JSON (lists, numbers, true/false) are stored as such.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pv_common import CONFIG_PATH, load_config, save_config  # noqa: E402


def main():
    if len(sys.argv) < 2 or sys.argv[1] == "show":
        print(f"# {CONFIG_PATH}")
        print(json.dumps(load_config(), ensure_ascii=False, indent=2))
        return
    if sys.argv[1] != "set" or len(sys.argv) != 4:
        raise SystemExit(__doc__)
    key, raw = sys.argv[2], sys.argv[3]
    try:
        val = json.loads(raw)
    except json.JSONDecodeError:
        val = raw
    cfg = load_config()
    node = cfg
    *parents, leaf = key.split(".")
    for p in parents:
        node = node.setdefault(p, {})
    node[leaf] = val
    save_config(cfg)
    print(f"✓ {key} = {json.dumps(val, ensure_ascii=False)}")


if __name__ == "__main__":
    main()
