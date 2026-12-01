# plan.json — the edit plan

One plan drives both outputs: `build_draft.py` (剪映草稿) and `render_preview.py`
(预览 MP4). Times are **seconds**. Relative paths resolve from the plan's folder.

```json
{
  "name": "Aviera_竖屏_30s_v1",
  "canvas": {"width": 1080, "height": 1920, "fps": 30},

  "main": [
    {"src": "素材/口播1.mov", "in": 3.2, "out": 8.9, "transition": "叠化"},
    {"src": "素材/口播1.mov", "in": 11.0, "out": 17.4},
    {"src": "素材/外观.jpg", "duration": 2.5, "intro": "放大"},
    {"src": "素材/口播2.mov", "in": 0.5, "out": 9.0, "speed": 1.1}
  ],

  "broll": [
    {"src": "素材/客厅.mov", "at": 4.0, "in": 2.0, "duration": 3.0}
  ],

  "overlays": [
    {"src": "mg/price.mov", "at": 12.0}
  ],

  "texts": [
    {"text": "吉隆坡市中心 · 步行到MRT", "at": 0, "duration": 2.5, "y": 0.55, "size": 12, "color": "#FFD54A"}
  ],

  "voiceover": [
    {"src": "配音/vo.m4a", "at": 0, "in": 0, "duration": 12.0}
  ],

  "subtitles": {"srt": "subs.srt", "size": 7, "y": -0.55, "color": "#FFFFFF"},

  "bgm": {"src": "音乐/upbeat.mp3", "volume": 0.18, "fade_in": 0.5, "fade_out": 1.5, "in": 0}
}
```

## Fields

**canvas**: 竖屏 1080×1920, 横屏 1920×1080, 方形 1080×1080. Same footage can feed
two plans (one per ratio); `fill: "blur"` keeps a wrong-ratio clip from showing
black bars.

**main**: the spine of the video, played back to back. The total length of the video
is the sum of the main clips.
- video: `in` / `out` in the ORIGINAL clip (default: whole clip), optional `speed`
  (1.0–1.3 makes talking punchier), `volume` (default 1).
- image: `duration` required.
- `transition`: 剪映 transition name to the NEXT clip (`叠化`, `闪白`, `推近`,
  `向左`, `拉远`, ... any `TransitionType` name; list them with
  `python -c "import pyJianYingDraft as j;print([m.name for m in j.TransitionType])"`). Preview shows it as a cut.
- `intro`: 剪映 入场动画 name (`放大`, `轻微放大`, `渐显`, `向上滑动`, ... any `IntroType`).
- `fill`: `"blur"` (default) or `"black"`.
- `subtitles: false`: no subtitles for this clip.

**broll**: covers the picture of `main` from `at` for `duration` while the A-roll's
sound keeps going (the classic talking-head + 空镜 cut). Default `volume` 0.
Use `in` to start inside the B-roll clip. Images work too (`duration` required).

**overlays**: transparent motion graphics (HyperFrames MOV, ProRes 4444) on top of
everything. `duration` defaults to the file's length.

**texts**: plain 剪映 text, editable in 剪映 later. `y`: −1 bottom … 0 middle … 1 top.
`size`: 剪映 font size (7–8 subtitle-sized, 12–15 headline). `intro`: `TextIntro` name (`弹入`, `渐显`, `向上滑动`, `打字机_I`, ...).

**voiceover**: separate narration audio placed at `at` (subtitled like A-roll when a
transcript exists).

**subtitles**: `srt` from `make_subtitles.py`. Vertical default sits at `y` −0.55
(above TikTok/IG UI at the bottom); horizontal −0.8.

**bgm**: loops automatically if the video is longer than the song. Keep volume
0.12–0.25 under a voice, 0.5–0.8 for music-only videos.

## Layout rules for 竖屏 (why: platform UI covers the edges)
- Top ~12 % and bottom ~20 % are covered by IG/TikTok buttons and captions → keep
  headlines between y 0.7 and 0.2, subtitles around −0.55.
- MG cards must not sit on the subtitle band (y −0.4…−0.7, i.e. ~1350–1600 px of 1920).
  Put them in the upper-middle (≈ 350–1200 px), or drop subtitles for those
  seconds with `"subtitles": false` on the main clip under the card.
