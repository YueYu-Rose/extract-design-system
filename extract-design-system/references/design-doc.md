# 文档层：怎么把原始 JSON 落成 DESIGN.md + design-tokens.css

本文件教 AI 如何把 `extract-design-tokens.js` 产出的 `design-extract.json` 归一化成一套有序、可复用的设计系统文档。核心是**去噪 + 归类 + 命名**，把「离散实测值」变成「少量规范令牌」。

## 1. 颜色 → 角色归类

JSON 的 `colors` 是按频次排序的候选（含 hex + count + neutral 标记）。步骤：

1. **先看 non-neutral 高频色**：最频繁的非中性色通常是主色（品牌色）。次频繁的可能是辅助色 / 链接色。
2. **文字色**：取最深的高频色（`#1A1A1A` / `#333` 之类）。
3. **背景色**：取最浅的高频色（页面底色）。再找一层稍深的「区块底色 / 卡片底」。
4. **语义色**：红/绿/橙高频出现 → 成功/危险/警告（仅当确实出现时才写）。
5. **合并近似色**：`#187DDC` 与 `#187ddc` 合并；肉眼接近的（差 < 8 亮度）归一个，保留出现最多的。
6. **命名**：`--color-primary` / `--color-text` / `--color-text-muted` / `--color-bg` / `--color-surface` / `--color-border` / `--color-success` 等。

> 标注：哪些色是实测高频、哪些是按惯例补的（如 hover 态）。不要编造页面没出现的语义色。

## 2. 字体 → 类型刻度

- **字体栈**：取 `fontFamilies` 里 count 最高的作为 `--font-sans`（通常含 `-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`）。
- **字号**：把 `fontSizes` 的离散值按大小排序，吸附成刻度：最大→`--text-h1`（页面大标题），依次 `--text-h2 / --text-h3 / --text-body / --text-caption`。一般 4–6 档足够。
- **字重 / 行高**：对每个刻度记录其典型 `fontWeight`（400/500/600/700）和 `lineHeight`，写成 `--text-h1-weight` / `--text-h1-lh` 之类。
- **避免同角色多套字号**：若官方本身冲突（同是 h2 却 28px 和 22px），归一为一档并标注「官方原值有冲突，已统一」。

## 3. 间距 → 栅格

把 `spacing` 的离散 px 吸附到 **4px 或 8px 栅格**（多数设计系统用 8px 基准，4px 用于微调）。命名 `--space-1=4px, --space-2=8px, --space-3=12px, --space-4=16px, --space-6=24px, --space-8=32px, --space-12=48px, --space-16=64px`。只保留页面真正用到的值，不要列满整张表。

## 4. 圆角 / 阴影

- `radii` 高频值 → `--radius-sm/md/lg`（如 6/12/20px）。
- `shadows` 高频值 → `--shadow-card` / `--shadow-pop`（如实测只有一种卡片阴影，就一个变量）。

## 5. 组件清单 → 可复用片段

> 仅当萃取范围含「组件」（A/B/C 都含）时做这一步。

按 `components` 字段，对每类（button / card / nav / tab / footer / input / heading）做：

1. **视觉规格**：用该类型的 keyStyles 写清字号、字重、颜色、内边距、圆角、阴影、hover 态（hover 需另开 DevTools 或实测，脚本不抓 hover）。
2. **可复用片段**：给一段干净 HTML + CSS（用上面的变量），例如按钮：

```html
<a class="btn btn--primary" href="#">主要按钮</a>
```
```css
.btn {
  font: var(--text-body)/var(--text-body-lh) var(--font-sans);
  font-weight: 600;
  padding: var(--space-2) var(--space-6);
  border-radius: var(--radius-lg);
  background: var(--color-primary);
  color: #fff;
}
.btn:hover { filter: brightness(0.95); }
```

3. **可选交互**：若类型含 Tab/筛选等状态切换（如 `data-filter`），在给出的片段里补最简 JS（参考 clone-web-pixel-perfect 的 tab 实现），但不强行加官网没有的动效。组件片段的 hover/切换用 `var(--motion-*)` 引用动效令牌（见 §7）。

## 6. 页面模板（范围 B/C 才做）

对每个代表页（首页 / 一个二级页），读 `pages[].outline`，写一段「区块构成」说明：
- 按页面 DOM 顺序列出顶层区块（header / nav / main / section / footer 等）及其检测到的组件类型分布。
- 描述「栅格感」：是宽屏居中容器、还是左导航右内容、卡片是几列网格。
- 这是给新栏目排版的**参考骨架**，不是像素克隆；写明「结构参考，非逐像素复刻」。

## 7. 动效令牌（范围 C 才做）

读 `merged.motion`，按 `references/motion.md` 落成：
- 标准过渡时长档位：`--motion-fast` / `--motion-base`（取最高频 transition-duration）。
- 标准缓动：`--motion-ease`（取最高频 transition-timing-function）。
- 关键 @keyframes 清单 + 用途（取 `keyframes` 名）。
- 交互模式建议：hover 提亮 / Tab 切换的推荐实现片段，引用上面的 `--motion-*`。
- 若 `interactiveCount` 极低、`transDurations` 全 0s → 注明「本站基本无动效」。
细节见 `references/motion.md`。

## 8. 输出文件结构

交付目录建议：
```
<输出目录>/
  DESIGN.md              # 给人看的规范文档（含组件片段 + 使用示例）
  design-tokens.css      # :root 变量块，给 AI/代码 @import 或直接复制
  design-extract.json   # 原始实测数据（可留存备查，不强制交付）
```

DESIGN.md 章节顺序建议：
1. 概览（来源 URL、视口、页数、提取时间、方法、萃取范围）
2. 颜色令牌（含角色表）
3. 字体令牌（类型刻度表）
4. 间距 / 圆角 / 阴影令牌
5. 组件清单（每类：规格 + 片段 + 用法）
6. 页面模板（范围 B/C：代表页区块构成）— 范围 A 可省略
7. 动效令牌（范围 C：时长/缓动/keyframes/交互）— 范围 A/B 可省略
8. 使用说明（新页面如何 import design-tokens.css）
9. 实测 vs 推测标注、缺漏项、外部依赖提醒

## 7. 校验

- 打开参考页，对照 DESIGN.md：主色、主字号、主间距是否覆盖主要区块。
- 用 design-tokens.css 随便写个 demo 块，确认变量名与视觉一致。
- 缺漏项（hover、暗色、移动端断点）显式列出，必要时补跑移动视口或人工补。
