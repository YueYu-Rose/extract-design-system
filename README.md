# 网页设计系统三步工具链（Skills）

把**任意网站**（任何公司、任何技术栈）的设计能力，沉淀成团队可复用的资产：**克隆 → 萃取 → 复刻**。本仓库包含三个可独立安装、也能串成闭环的 **Agent Skill**（基于通用的 `SKILL.md` 约定，Claude Code / Cursor / WorkBuddy 等主流编码 Agent 都能用）。

## 三个 Skill

### 1. `clone-web-pixel-perfect`（克隆层）
把任意网页**像素级**扒成自包含 HTML（内联样式 + 抽出的原始设计令牌表）。用于 1:1 搬迁或二次加工。
- 输入：URL 或本地 HTML
- 输出：自包含 `.html` + 原始令牌
- 详见 `clone-web-pixel-perfect/SKILL.md`

### 2. `extract-design-system`（萃取层 · 核心）
把任意网站的设计语言萃取出 `DESIGN.md`（给人看）+ `design-tokens.css`（`:root` 变量，给 AI / 代码直接引用）。支持单页 / 多页 / 整站，可选含动效与页面模板。
- 输入：单个 URL / 多个 URL / 站点根
- 输出：`DESIGN.md` + `design-tokens.css` + 原始 JSON
- 详见 `extract-design-system/SKILL.md`

### 3. `replicate-web-design-system`（复刻层）
拿设计体系，产出风格一致的新页面 / 二级页 / 整站栏目。
- 输入：参考站 + 你的内容
- 输出：风格一致的新页面
- 详见 `replicate-web-design-system/SKILL.md`

> 闭环：克隆官方页 → 萃取成 DESIGN.md → 基于 DESIGN.md 复刻新页面。

## 安装
本仓库的 skill 遵循通用的 `SKILL.md` 约定，安装方式只有一个：**把对应 skill 文件夹复制到你所用 Agent 的 skills 目录即可**。下面几个主流 Agent 地位平等，没有"官方指定"：

| Agent | skills 目录 |
|---|---|
| Claude Code | `~/.claude/skills/<skill名>/` |
| WorkBuddy | `~/.workbuddy/skills/<skill名>/`（全局）或 `<项目>/.workbuddy/skills/<skill名>/`（项目级） |
| Cursor 等其它 Agent | 参考该 Agent 官方文档里的 skills 目录约定 |

复制后重启对应 Agent 即自动识别；也可直接读 `SKILL.md` 手动执行，不依赖任何特定平台。

## 快速开始（以核心 `extract-design-system` 为例）

### 环境依赖
脚本 `extract-design-system/scripts/extract-design-tokens.js` 需要 **Node.js >= 18 + Playwright（含 Chromium）**：

```bash
cd extract-design-system/scripts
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

脚本产出 `design-extract.json`，再由 agent 按 `extract-design-system/references/design-doc.md` 落成 `DESIGN.md` + `design-tokens.css`。

### 萃取范围（Step 0 先问用户要哪层）
- **A. 令牌 + 组件**（最小）：配色 / 字体 / 间距 / 圆角 / 阴影 + 组件片段。80% 场景够。
- **B. + 页面模板**：额外抽代表页的布局骨架。
- **C. 完整**：+ 动效令牌（过渡时长 / 缓动 / 关键动画 / 交互模式）。

## 文件结构

```
.
├── extract-design-system/
│   ├── SKILL.md
│   ├── references/{extraction,design-doc,motion}.md
│   └── scripts/extract-design-tokens.js
├── clone-web-pixel-perfect/
│   ├── SKILL.md
│   └── references/
├── replicate-web-design-system/
│   ├── SKILL.md
│   ├── agents/
│   └── references/
├── README.md
├── LICENSE
└── .gitignore
```

## 移植性（换公司 / 给别人 / 其他 agent）
- skill 不写死任何站点或路径，逻辑只认「传入的 URL」。
- 给别的 agent（Claude Code / WorkBuddy / Cursor 等任意支持 `SKILL.md` 的 Agent）：把对应文件夹丢进该 agent 的 skills 目录即可。
- 换机器：按上面「环境依赖」装好 Node + Playwright 就能跑。

## 诚实性
- 用 `getComputedStyle` 实测终态值，不编造未观察到的设计细节。
- 归一化产生的「推测值」会在文档里显式标注（如页面底色、移动端断点）。
- 登录墙后的页面抽不了；复杂 JS 驱动动画只抽规律不抽每一帧。

## License
MIT
