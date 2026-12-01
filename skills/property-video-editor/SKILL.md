---
name: property-video-editor
description: 房产视频自动剪辑：从 Mac 上的素材（外接硬盘、iCloud 文件夹、照片 App 相簿）挑镜头、剪口播、穿插空镜、自动字幕（简体/繁体）、配 BGM、用 HyperFrames 做 MG 特效（价格卡、地图、卖点、片尾联系卡），生成可在剪映里微调导出的草稿（pyJianYingDraft），同时出一条可直接发的预览 MP4。Use this skill whenever the user wants real footage edited into a video — 剪辑、剪视频、帮我剪、出片、剪映草稿、口播、空镜/B-roll、加字幕、配乐、Reels/TikTok/小红书/YouTube 房产视频、素材在硬盘或照片 App 里 — even if they don't say "skill" or name the tools. Not for writing scripts only (property-video-script) or generating AI footage (seedance-prompt-director).
---

# 房产视频自动剪辑

Turn the person's own footage into a finished property video in two forms from one
plan: a **剪映草稿** (every clip, subtitle, card and song on its own track, so they
can fine-tune and export in 剪映) and a **预览 MP4** (ready to watch on a phone or
post right away). Typical user: a property marketer in Malaysia / Taiwan who often
directs this from their phone while the Mac at home does the work. Reply in the
person's language (默认简体中文), plainly, without jargon.

## Where this runs

The footage, 剪映 and its draft folder live on the person's Mac, so this skill runs
in a Claude Code session **on that Mac** (opened there, or reached from the phone
through Remote Control). If you find yourself in a cloud container without their
files, say so in one line and ask them to start the job from a session on the Mac;
don't fake results with stand-in media.

Paths used below:
```bash
S="<this skill's folder>/scripts"
PY=~/.property-video/venv/bin/python      # created by setup_check.py --install
```

## 0. First run on a machine: setup

Run `python3 "$S/setup_check.py"`. For each ❌:
- Python parts → `python3 "$S/setup_check.py" --install` (makes its own venv, touches nothing else).
- ffmpeg / Node ≥ 22.19 → offer `brew install ffmpeg node` and run it once they agree.
- HyperFrames skill → `claude plugin marketplace add heygen-com/hyperframes` then
  `claude plugin install hyperframes@hyperframes`; it is available from the next session.
- 剪映草稿位置 → ask them to read it from 剪映 → 设置 → 全局设置 → 草稿位置, then
  `$PY "$S/config.py" set jianying_draft_dir "<path>"`.
- 素材文件夹 → ask where footage lives (外接硬盘 is under `/Volumes/<硬盘名>/`), save with
  `config.py set material_roots '[...]'`. Also ask for brand colours / logo / phone /
  WhatsApp once and save under `brand.*` (skip if they'd rather not).

Re-run until all ✅. Later jobs only need a quick `setup_check.py` if something fails.

## 1. Brief

Get, from the message or by asking only what is missing:
项目名 · 竖屏/横屏/两种 · 长度 (default 30 s 竖屏) · 平台 · 市场 (马来西亚 → 简体 / 台湾 → 繁体
`--script t`) · must-say facts (价格、优惠、地段、联系方式) · 素材在哪 · 风格/参考.
Never invent prices, distances or offers.

## 2. Gather footage into a job folder

Job folder: `<output_dir>/<项目>_<YYYYMMDD>/` (output_dir from config; it is in iCloud
so results reach their phone). Inside: `plan.json`, `work/`, `mg/`, `成品/`.

- Folder on 外接硬盘 / iCloud: use files **in place** (don't copy big footage; the
  draft points at the originals, so the drive must be connected when opening 剪映).
  If an iCloud file is a cloud-only placeholder, ask them to choose 保留下载项.
- 照片 App album: `bash "$S/export_photos_album.sh" "<相簿名, default 剪辑素材>" "<job>/素材"`.
  First time macOS asks to allow control of Photos — tell them to click 好.

## 3. Look at the footage

`$PY "$S/inventory.py" <素材文件夹> --out <job>/work`, then **open the contact sheets**
(`work/sheets/*.jpg`, frame times in `inventory.json`) with Read. Sort clips into:
A-roll (someone talking, has audio), B-roll 空镜 (外观、大堂、客厅、厨房、景观、周边),
photos, music. Note the good moments of each B-roll clip (steady, well lit, no people
walking in). For a closer look at a moment: `ffmpeg -ss <t> -i clip -frames:v 1 x.jpg`.

## 4. Transcribe the talking clips

`$PY "$S/transcribe.py" <A-roll clips…> --out <job>/work/transcripts --prompt "<项目名、地名、发展商>"`
Read each `.txt`: pick the best take of each sentence, drop 口误、重复、"呃/那个"、long
pauses. Those choices become `in`/`out` points.

## 5. Write the plan

Write `<job>/plan.json` following `references/plan_format.md` (read it the first time).
What makes a property short work:
- **Hook in the first 2 s**: the strongest line or visual (price, view, "RM 588K 住
  KLCC 旁边？"), plus a headline text or hook card.
- A-roll as the spine; cover it with B-roll every 2–4 s, matching what is said
  (says 泳池 → show the pool). Long silent B-roll stretches lose viewers.
- MG cards appear exactly when the speaker says that fact (times from the transcript).
- End on the CTA card (2–3 s).
- Hit the length: tighten cuts or `speed` 1.05–1.2 before dropping content.
For 竖屏 + 横屏, write two plans from the same picks (`plan_9x16.json`, `plan_16x9.json`).

## 6. Subtitles

`$PY "$S/make_subtitles.py" <job>/plan.json --transcripts <job>/work/transcripts --out <job>/work/subs.srt [--script t] [--fix 错=对 …]`
Read the SRT and fix misheard names with `--fix` (项目名、路名 are the usual victims).

## 7. Motion graphics

Read `references/motion_graphics.md`, then build each card with the HyperFrames skill
and render it as a transparent MOV into `<job>/mg/`. Add each to `overlays`.

## 8. Build both outputs and check

```bash
$PY "$S/build_draft.py"    <job>/plan.json            # → 剪映草稿 (name = plan.name)
$PY "$S/render_preview.py" <job>/plan.json --out <job>/成品/<name>.mp4 --work <job>/work/render
```
Before you say it's done, look: grab 4–6 frames (`ffmpeg -ss <t> -i out.mp4 -frames:v 1 f.jpg`)
at the hook, a B-roll cut, each card, the end card, and check text is readable, nothing
covers a face, cards don't sit on subtitles, and the length is right. Fix the plan and
re-run rather than patching the draft.

## 9. Deliver

Tell them, in a few lines:
- the preview MP4's location (in iCloud → appears on their phone; if a tool to send
  files is available, also send it);
- the 剪映 draft name — fully quit and reopen 剪映 to see it in the draft list; keep the
  素材硬盘 connected; any 「素材丢失/加载失败」 → reopen once (剪映 downloads effects/fonts);
- what they might want to tweak, and that they can ask for changes in words
  ("hook 换成价格", "字幕大一点", "BGM 小声点").

Changes: edit the plan, bump the version in `name` (`_v2`), rebuild both outputs.

## Known limits (say them when relevant, not upfront)

- 剪映 Mac 版 can't be driven to export automatically; the preview MP4 is the
  phone-side deliverable, 剪映 export is for when they're at the Mac.
- Preview shows 剪映 transitions/动画 as plain cuts; the draft has them.
- If 剪映 says a draft is damaged or doesn't list it: check `draft_info.json` exists
  next to `draft_content.json` (build_draft writes both), the draft folder path is the
  one 剪映 shows in 全局设置, and 剪映 was fully restarted.
