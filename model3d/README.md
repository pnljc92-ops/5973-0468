# Aviera 3D 量体模型 — 同事使用与优化说明

这是演示网站「公设 Facilities」那一章里的 3D 大楼模型，拆出来可以单独使用。
**模型只有一份源头：`assets/model3d.js`。** 演示网站和独立查看器都读这一份，改一次两边都会更新。

## 一、直接使用（不用懂程序）

| 文件 | 用途 | 怎么打开 |
|---|---|---|
| `dist/aviera-3d.html` | 独立 3D 查看器（约 0.7 MB，离线可用） | 用 Chrome / Safari 打开。可以拖拽旋转、点楼层、截图、下载 3D 档 |
| `dist/aviera-3d.glb` | 标准 3D 文件（glTF 2.0，单位是米，Y 轴朝上） | Blender（File → Import → glTF）、SketchUp（glTF 导入插件）、PowerPoint（插入 → 3D 模型）、Windows 3D 检视器、任何在线 glTF viewer |
| `dist/aviera-3d.png` | 原始视角的透明背景截图 | 做海报、简报 |
| 网址 `/3d.html` | 网站上线后：`https://aviera-net.netlify.app/3d.html` | 直接发链接给同事 |

查看器里的按钮：
- **楼层按钮**：3A 游戏室、6 楼裙楼公设、35 楼 Flex 顶楼花园、53A 楼 Skye 顶楼花园。点了会亮起那一层。
- **下载截图 PNG**：把现在的画面存成图片，带品牌底色。
- **下载 3D 档 GLB**：给 Blender、SketchUp、PowerPoint 用。

这些文件里没有价格、折扣或客户资料，可以放心分享。请保留页面底部的「示意量体模型」说明。

## 二、持续优化（改模型）

### 原则
1. **只改 `assets/model3d.js`**，不要在 Blender 里改完再当成正式版本。GLB 是「输出」，改了不会回到网站。
   - 想做渲染图、动画：可以拿 GLB 去 Blender 精修，那是另一条线，不会影响网站。
2. 尺寸以**核准图面**为准，公设楼层以**开发商 Sales Kit**为准。改的时候在代码注释里写清楚来源，例如「Keratan C-C」「Sales Kit p.12」。
3. 每次修改都走 Git 提交，写清楚改了什么，方便追溯和退回。

### 常改的地方（都在 `assets/model3d.js` 最上面）
| 想改什么 | 改哪里 |
|---|---|
| 楼层高度（标准层 3.35 m、6→7 楼 6.7 m 等） | `L6`、`L7`、`FL`、`LG3` |
| 楼层编号（跳 4 → 13A、53A） | `SEQ` |
| 屋顶、皇冠高度 | `SKYE_ROOF`、`SKYE_TOW`、`SKYE_E_ROOF`、`FLEX_ROOF`、`FLEX_TOW` |
| 塔楼位置和长宽（按轴线） | `SKYE_W`、`SKYE_E`、`FLEX`、`POD`（x 由西往东，z 由北往南，单位米） |
| 楼层亮起的范围和标签位置 | `ZONES` |
| 外墙、玻璃、颜色 | `skyeTex`、`flexTex`、`endTex`、`podiumTex`、`louvreTex` |
| 6 楼泳池、草地、凉亭 | `deckTex` 和 `buildScene` 里的 L6 段落 |
| 楼层按钮的文字 | 演示网站：`assets/app.js` 的 `TOWER_LV`；查看器：`model3d/viewer.html` 的 `LEVELS`（两边要一致） |

### 改完之后
```bash
python3 build.py              # 重新生成演示网站 + dist/aviera-3d.html
node tools/export_glb.js      # 重新生成 dist/aviera-3d.glb 和 dist/aviera-3d.png
```
先打开 `dist/aviera-3d.html` 看一遍，再打开演示网站的公设章节确认没问题。

### 用 Claude Code 改（推荐）
在 claude.ai/code 打开这个 GitHub 仓库，直接用中文说要改什么，附上图面截图。例如：
> 「按这张 Keratan A-A 图，把 Skye 东翼的屋顶高度改对，改完跑 build 和 export_glb，截图给我看。」

## 三、给同事权限
- **只看、只用**：把 `dist/aviera-3d.html`、`dist/aviera-3d.glb` 发给他们（WhatsApp、Google Drive 都可以），或者网站上线后发 `/3d.html` 链接。
- **要一起改**：仓库拥有者在 GitHub → 仓库 Settings → Collaborators 加同事的 GitHub 帐号。同事各自开分支修改，确认后再合并，避免互相覆盖。

## 四、模型依据（目前版本）
- Tower B / Aviera Skye：轴线 AA–BJ = 69.4 m；高楼 BA–BG（42.1 m），到 57 楼＋屋顶＋皇冠，约 209 m；东翼到 53A 楼为顶楼花园。
- Tower A / Aviera Flex：轴线 AB–AL = 62.2 m，进深 18.3 m；皇冠在西侧 AB–AF（24.9 m），东侧为 35 楼顶楼花园。
- 南北轴线 1–15 = 123.15 m；Skye 在 13–15、东翼 12–14，Flex 在 1–3，中间是裙楼。
- 楼高：G–5 楼每层 3.0 m，5→6 楼 4.5 m，6→7 楼 6.7 m，标准层 3.35 m。
- 这是**示意量体模型**，外观、颜色、景观是示意，不是实际完工样貌。
