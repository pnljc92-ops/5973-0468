#!/bin/bash
# Export every photo/video in a Photos (照片 App) album as ORIGINAL files.
# macOS only. The first run makes macOS ask whether Terminal/Claude may control
# Photos: the person has to click 好 / OK.
#
# Usage: export_photos_album.sh "<相簿名>" "<导出到的文件夹>"
# iCloud 照片 with "优化 Mac 储存空间" makes Photos download originals first,
# so a big album can take a while.
set -euo pipefail
ALBUM="${1:?相簿名}"
DEST="${2:?导出文件夹}"
mkdir -p "$DEST"
DEST_ABS="$(cd "$DEST" && pwd)"

/usr/bin/osascript - "$ALBUM" "$DEST_ABS" <<'APPLESCRIPT'
on run argv
  set albumName to item 1 of argv
  set destPath to item 2 of argv
  tell application "Photos"
    if not (exists album albumName) then error "照片 App 里找不到相簿「" & albumName & "」"
    set theItems to media items of album albumName
    if (count of theItems) is 0 then error "相簿「" & albumName & "」是空的"
    with timeout of 3600 seconds
      export theItems to (POSIX file destPath as alias) with using originals
    end timeout
    return (count of theItems) as text
  end tell
end run
APPLESCRIPT
echo "✓ 已从相簿「$ALBUM」导出到 $DEST_ABS"
ls -1 "$DEST_ABS" | head -50
