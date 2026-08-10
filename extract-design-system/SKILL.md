---
name: extract-design-system
description: 把任意网站（线上 URL 或本地 HTML，任何公司/任何技术栈）萃取成团队可复用的「设计系统文档」。自动提取 颜色/字体/间距/圆角/阴影 等设计令牌、可复用组件清单、动效令牌（过渡时长/缓动/关键动画）、以及代表页面的布局骨架，生成 DESIGN.md（给人看）+ design-tokens.css（:root 变量，给 AI/代码直接引用）。当用户说「把这个网站的设计抽成 design 文档」「copy 竞品/官网的设计体系做新页面」「提取组件库和配色字体」「新增页面不想汇总原型图、直接 copy 参考站」时触发。与 clone-web-pixel-perfect（像素克隆）、replicate-web-design-system（一致性复刻）构成「克隆→萃取→复刻」三步工具链。本 skill 不依赖任何特定站点，可携到任意项目/公司使用。
---

# 网页 → 设计系统文档（萃取层 · 通用版）

把任意参考网站的设计语言**萃取**成一份团队可复用的「设计系统文档」，作为后续所有新页面 / 改页面的**单一事实源（single source of truth）**。适用于任何公司、任何官网——不止一个页面，也不止一个站点。

解决的问题：产品/设计要新增页面或新栏目，不必再去汇总一堆原型图截图——直接给一个视觉合适的参考站（或一个站点的一批页面），让本 skill 把它的配色、字体、间距、组件、动效规律抽进一份 DESIGN.md，以后 vibe coding 新页面时，AI 直接 import 这份文档和 `design-tokens.css` 就能产出风格一致的页面。

## 在工具链中的位置

- **clone-web-pixel-perfect**：把页面**原样**扒成自包含 HTML（用于像素级 1:1 搬迁 / 二次加工）。
- **extract-design-system（本 skill）**：把网站**萃取**成设计令牌文档（用于沉淀团队设计体系、给新页面当规范）。
- **replicate-web-design-system**：拿设计体系**复刻**出风格一致的新页面 / 二级页 / 整站栏目。

三者可串成闭环：克隆官方页 → 萃取成 DESIGN.md → 基于 DESIGN.md 复刻新页面。

## 在别的公司 / 给别的 agent 用（移植性）

本 skill **不写死任何站点或路径**，因此天然可移植：
- 逻辑只依赖「传入的 URL」和「输出目录参数」，对任意网站成立。
- 你换公司后，把整个 `extract-design-system/` 文件夹带着，复制到**你所用 Agent 的 skills 目录**（如 Claude Code 的 `~/.claude/skills/`、WorkBuddy 的 `~/.workbuddy/skills/`，或其它 Agent 约定的目录），在任意项目里指给那家官网 URL 即可抽取。
- 脚本通过 `--url / --urls / --site` 收来源，`--out` 指定输出位置；样式读取走 `getComputedStyle` 终态值，跟技术栈（React/Next.js/Vue/styled-components/原生）彻底解耦。
- 任何支持 `SKILL.md` 约定的 agent（Claude Code / WorkBuddy / Cursor 等）只要读到本 SKILL.md 就能照做，不依赖特定平台。

## 环境依赖（首次运行前必读 · 移植到别的机器/发给别人前必看）

抽取脚本 `scripts/extract-design-tokens.js` 依赖 **Node.js + Playwright（含 Chromium）**。换机器或把 skill 发给别人时，**这两步没做就会跑不起来**——报 `Cannot find module 'playwright'` 是环境没就绪，不是 skill bug。

1. **装 Node.js**（>=18，任意发行版均可）。
2. **装 Playwright + 下载 Chromium**（在 skill 的 `scripts/` 目录下，只需一次）：
   ```bash
   cd <skill目录>/scripts
   npm install playwright          # 装依赖
   npx playwright install chromium # 下载无头浏览器（约 150MB，只需一次）
   ```
   > 没外网/受限时 `npx playwright install` 可能卡住：可设下载镜像，或改用本机已装好的 Chromium 路径。
3. **node 路径要指对**：脚本用 `require('playwright')` 解析依赖，运行时必须让 Node 能找到 playwright 包。两种办法任选：
   - 在 `scripts/` 本地 `npm install` 后，直接 `node extract-design-tokens.js ...`（Node 自动找同目录 `node_modules`）；
   - 或用全局/托管 Node 时，运行时设 `NODE_PATH` 指向**你本机**装了 playwright 的目录：
     ```bash
     NODE_PATH="/path/to/your/node_modules" node extract-design-tokens.js --url "..." --out design-extract.json
     ```
   > ⚠️ 把 `/path/to/your/node_modules` 换成**自己机器**的真实路径，别照抄别人写死的路径。
4. **代理**：本地 `file://` HTML 不用代理；线上站若网络受限，命令加 `--proxy http://127.0.0.1:7897`（改成你自己的代理地址）。

## 必要输入

1. **参考来源（三选一）**：
   - 单页：`--url <URL或file://路径>`
   - 多页：`--urls "https://a.com,https://a.com/about,..."`（显式列要抽的页面）
   - 整站发现：`--site <根URL>`（自动发现站内链接，限 `--max-pages`，默认 6）
2. **萃取范围（见 Step 0）**：令牌+组件 / +页面模板 / +动效，全量则选「完整」。
3. **输出目录**：DESIGN.md 与 design-tokens.css 写到哪（默认与脚本同目录，或用户指定）。
4. **视口**：默认 `1280,800`（桌面）。需要移动端规范时另跑一次 `390,844`。

## 工作流程

### Step 0 · 先问萃取范围（自适应）

开局**必须**先和用户确认要抽什么层级（不同团队要的不同），默认推荐「完整」：

- **A. 令牌 + 组件（最小）**：配色/字体/间距/圆角/阴影 + 可复用组件片段。80% 场景够用，最快。
- **B. + 页面模板**：在 A 基础上，额外抽取代表页面（首页 / 一个二级页）的**布局骨架**，作为新栏目排版的参考。
- **C. 完整（令牌 + 组件 + 页面模板 + 动效）**：再加动效令牌——过渡时长、缓动曲线、关键 @keyframes、交互元素模式。最全，适配「要做成设计系统」的诉求。

> 用户说「完整 / 全套 / 设计系统」→ 走 C；说「只要组件和配色」→ 走 A；说「还要页面布局参考」→ 走 B。范围只影响**文档写多细**，脚本一次就把所有数据都抽出来（见下）。

### Step 1 · 渲染 + 实测提取（跑脚本）

用 Playwright 无头渲染，遍历所有元素的 `getComputedStyle` 实测令牌，并额外收集动效与页面骨架。对任意技术栈通用（含 styled-components/CSS-in-JS）。

```bash
cd <skill目录>/scripts
# 多页（推荐：首页 + 几个关键二级页）
node extract-design-tokens.js \
  --urls "https://example.com,https://example.com/products,https://example.com/about" \
  --proxy http://127.0.0.1:7897 \   # 仅线上需代理时加；本地 file:// 不用
  --viewport 1280,800 --scope full --out design-extract.json

# 或整站自动发现
node extract-design-tokens.js --site "https://example.com" --max-pages 6 --out design-extract.json

# 或本地 HTML
node extract-design-tokens.js --url "file:///路径/index.html" --out design-extract.json
```

脚本产出 `design-extract.json`，结构：
- `meta`：来源 URL 列表、范围、视口、页数。
- `pages[]`：每页的 `outline`（布局骨架）、本页 `motion`（交互元素数、过渡/动画分布、keyframes）。
- `merged`：跨页合并的设计令牌——
  - `colors`（按频次，已归一 hex + 中性色标记）
  - `typography`（字体栈/字号/字重/行高分布）
  - `spacing` / `radii` / `shadows`（分布）
  - `components`（去重后的组件候选 + outerHTML 片段 + 关键样式 + 交互 hints）
  - `motion`（跨页合并的过渡时长/缓动/动画名/keyframes/交互元素总数）

> 为什么用 `getComputedStyle` 而不是扒源码：React/Next.js + styled-components 的样式运行时注入 CSSOM，源码和静态 css 里根本没有。computed style 拿的是 JS 执行后的终态实际值，对任意技术栈通用。详见 `references/extraction.md`。

### Step 2 · 把 JSON 落成 DESIGN.md（给人看）

按 `references/design-doc.md` 的规范，把原始频次数据**归一化**为一套有序设计令牌，写进 DESIGN.md：

- **颜色**：高频颜色按角色归类（主色 / 文字 / 背景 / 底色分层 / 语义色），去重合并近似色，标注 hex。
- **字体**：最高频字体栈作 `--font-sans`；离散字号映射成类型刻度；字重、行高同步归一。
- **间距**：离散 px 吸附到 4/8px 栅格，命名 `--space-1..N`。
- **圆角 / 阴影**：取高频值命名 `--radius-*` / `--shadow-*`。
- **组件清单**：每类（button/card/nav/tab/footer/input/heading）写「视觉规格 + 可复用 HTML/CSS 片段」，片段引用上面的变量。
- **页面模板（范围 B/C）**：对 `pages[].outline` 里每个代表页，写一段「区块构成」说明（顺序、各区块组件类型、栅格感觉），作为新栏目排版参考。
- **动效（范围 C）**：把 `merged.motion` 落成「动效令牌」——标准过渡时长（如 `--motion-fast: 150ms`）、标准缓动（如 `--motion-ease: cubic-bezier(...)`）、关键 @keyframes 名与用途、常见交互（hover 提亮 / Tab 切换）的推荐实现。

DESIGN.md 是给人（设计师、产品、评审）读的规范文档，要带使用示例和「哪些值是推测的」标注。

### Step 3 · 生成 design-tokens.css（给 AI/代码引用）

同一套令牌写成纯 `:root` CSS 变量块（基础令牌 + 动效令牌，不含组件类）。这是新页面 vibe coding 时直接 `@import` 或复制进 `:root` 的「单一事实源」。

```css
:root {
  /* 颜色 */
  --color-primary: #187DDC; --color-text: #1A1A1A; --color-bg: #F5F6F8; --color-surface: #FFFFFF;
  /* 字体 */
  --font-sans: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  --text-h1: 30px; --text-h1-weight: 600; --text-h1-lh: 1.4;
  /* 间距（8px 栅格） */
  --space-1: 4px; --space-2: 8px; --space-4: 16px; --space-6: 24px; --space-8: 32px;
  /* 圆角 / 阴影 */
  --radius-sm: 6px; --radius-md: 12px; --radius-lg: 20px; --shadow-card: 0 2px 8px rgba(0,0,0,0.08);
  /* 动效（范围 C） */
  --motion-fast: 150ms; --motion-base: 250ms; --motion-ease: cubic-bezier(0.4,0,0.2,1);
}
```

### Step 4 · 校验与交付

- 用同视口打开参考页，确认令牌覆盖主要区块；缺漏的角色（hover 态、暗色、移动端断点）补跑或人工补。
- 交付：`DESIGN.md` + `design-tokens.css`（+ 可选的 `design-extract.json` 原始数据）。
- 明确标注：哪些值是实测、哪些是推测归一；跨域图片/字体仍依赖原站资源时注明。

## 证据优先级

1. 当前可访问且已获授权的在线网页实际渲染（getComputedStyle 实测）。
2. 本地 HTML 文件渲染结果。
3. 用户提供的截图（仅作颜色/字号辅证，不据此生成令牌）。

不编造未观察到的设计细节；归一化产生的「推测值」必须显式标注。动效若页面无 CSS 过渡/动画，则 DESIGN.md 注明「本站基本无动效，建议新页面也保持克制」。

## 完成标准

交付一套可复用设计系统文档（范围随 Step 0 而定）：
- 基础：`DESIGN.md`（颜色/字体/间距/圆角/阴影 + 组件清单与片段）+ `design-tokens.css`（:root 变量）。
- 含页面模板：DESIGN.md 增「页面模板」章节。
- 含动效：DESIGN.md 增「动效令牌」章节，tokens 增 `--motion-*` 变量。
- 有意保留的推测/缺漏项已说明。
