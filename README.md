# extract-design-system · 网页 → 设计系统萃取 Skill

把**任意网站**（线上 URL 或本地 HTML，任何公司、任何技术栈）的设计语言，自动萃取成团队可复用的「设计系统文档」。

产品 / 设计要新增页面或新栏目，不必再去汇总一堆原型图截图——直接给一个视觉合适的参考站，让本 skill 把它的配色、字体、间距、组件、动效规律抽进一份 `DESIGN.md`，以后 vibe coding 新页面时，AI 直接 import 这份文档和 `design-tokens.css` 就能产出风格一致的页面。

## 它解决什么问题

- 接入新项目 / 换公司，想快速复用对方的设计规范？→ 给个官网 URL，抽成文档。
- 不希望每个页面都从零调样式？→ 沉淀 `design-tokens.css` 当单一事实源。
- 不想靠人眼扒组件？→ 无头浏览器实测提取，不靠猜。

## 三步工具链

| 步骤 | Skill | 作用 |
|------|-------|------|
| 克隆 | `clone-web-pixel-perfect` | 把页面 1:1 扒成自包含 HTML |
| **萃取（本仓库）** | `extract-design-system` | 把网站抽成 `DESIGN.md` + `design-tokens.css` |
| 复刻 | `replicate-web-design-system` | 拿文档造出风格一致的新页面 |

本仓库是中间的「萃取」环节，单用也能跑（直接喂任意网址）。

## 快速开始

### 环境依赖

脚本 `scripts/extract-design-tokens.js` 需要 **Node.js >= 18 + Playwright（含 Chromium）**：

```bash
cd scripts
npm install playwright
npx playwright install chromium   # 约 150MB，只需一次
```

运行时用 `NODE_PATH` 指向你本机装了 playwright 的目录：

```bash
NODE_PATH="/path/to/your/node_modules" node extract-design-tokens.js --url "https://example.com" --out design-extract.json
```

> 本地 `file://` HTML 不用代理；线上站网络受限时加 `--proxy http://127.0.0.1:7897`。

### 萃取

```bash
# 单页
node extract-design-tokens.js --url "https://example.com" --out design-extract.json

# 多页（首页 + 关键二级页，推荐）
node extract-design-tokens.js --urls "https://example.com,https://example.com/products" --out design-extract.json

# 整站自动发现
node extract-design-tokens.js --site "https://example.com" --max-pages 6 --out design-extract.json
```

脚本产出 `design-extract.json`，再由 agent 按 `references/design-doc.md` 落成：

- **`DESIGN.md`**：给人看的规范（颜色角色表、类型刻度、组件清单 + 可复用片段、可选页面模板、可选动效令牌）
- **`design-tokens.css`**：`:root` 变量块，新页面直接 `@import`

### 萃取范围（Step 0 先问用户要哪层）

- **A. 令牌 + 组件**（最小）：配色 / 字体 / 间距 / 圆角 / 阴影 + 组件片段。80% 场景够。
- **B. + 页面模板**：额外抽代表页的布局骨架。
- **C. 完整**：+ 动效令牌（过渡时长 / 缓动 / 关键动画 / 交互模式）。

## 文件结构

```
extract-design-system/
├── SKILL.md                  # 给 agent 的指令入口（本 README 只是说明）
├── references/
│   ├── extraction.md         # Playwright + getComputedStyle 实测方法
│   ├── design-doc.md         # JSON → DESIGN.md + tokens 的归一化规范
│   └── motion.md             # 动效抽取与落成规范
└── scripts/
    └── extract-design-tokens.js   # 核心抽取脚本
```

## 移植性（换公司 / 给别人 / 其他 agent）

- skill 不写死任何站点或路径，逻辑只认「传入的 URL」。
- 给别的 agent（WorkBuddy / Cursor / Claude Code 等）：把整个文件夹丢进对应 skills 目录即可。
- 换机器：按上面「环境依赖」装好 Node + Playwright 就能跑。

## 诚实性

- 用 `getComputedStyle` 实测终态值，不编造未观察到的设计细节。
- 归一化产生的「推测值」会在文档里显式标注（如页面底色、移动端断点）。
- 登录墙后的页面抽不了；复杂 JS 驱动动画只抽规律不抽每一帧。

## License

MIT
