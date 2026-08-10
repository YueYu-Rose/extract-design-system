---
name: clone-web-pixel-perfect
description: 像素级克隆网页并抽取设计令牌。用于把任意线上页面（含 React/Next.js + styled-components 等 CSS-in-JS 现代站）原样扒成自包含 HTML，并实测提取 design tokens，作为后续 vibe coding 一致性的输入。触发：用户要"copy/克隆/扒/复刻某个网页""把线上页面搬到本地""对齐某官网设计"。
---

# 像素级网页克隆 + 令牌提取

把线上页面**原样**扒成可离线打开、视觉与官方像素一致的 HTML，并实测提取 design tokens（颜色/字号/间距/圆角/字体栈），供 `replicate-web-design-system` 做一致性复刻。

## 核心原则

1. **别用「另存为」** —— 现代站是 JS 渲染的，存下来是空壳（`<div id="root">` 里啥都没有）。
2. **渲染 > 源码** —— 用户看到的是 JS 执行后的终态 DOM，不是 HTML 源码。
3. **CSS-in-JS 的样式不在源码里** —— styled-components/emotion 把样式注入 `<style>` 的 **CSSOM**，必须遍历 `styleSheets[i].cssRules` 才抽得到（见 references/extraction.md）。
4. **跨域 `<link>` 样式表读不了 cssRules** —— 单独下载 .css 文件内联。
5. **实测，不目测** —— 提取令牌用 `getComputedStyle`，不用猜。

## 流程

### 步骤 1：判断网站类型
- **纯静态站**（服务端渲染、CSS 是独立 .css）：`wget --mirror` / HTTrack 即可，但多数现代站不适用。
- **现代站（SPA / Next.js / CSS-in-JS）**：走步骤 2-5。

### 步骤 2：选抓取策略
- **纯存档 / 给别人看** → 用 **SingleFile**（开源扩展，Chrome/Firefox/Edge/Safari；也有 CLI）。一键打包成自包含 HTML，离线像素一致。
- **要二次加工**（改链接、加交互、做二级页）→ 用 **Playwright/Puppeteer 渲染 + 样式抽取**（步骤 3）。用户上次 customer-eg 即此法。

### 步骤 3：渲染 + 抽取（要二次加工时）
1. Playwright 无头渲染目标 URL，等待 `networkidle` + 额外 2-3s 让 CSS-in-JS 注入完毕。
2. `page.evaluate` 中遍历 `document.styleSheets`，用 `cssRules`（**别用 textContent**，CSSOM 注入的 style textContent 是空）收集组件样式。
3. 单独 `curl` 下载跨域静态 .css 并内联。
4. 删除全部 `<script>`（避免 `file://` 下 Next.js 路由报错 / 显示"网页已不在这里"）。
5. 把官方卡片/区块包成 `<a>` 或加 `data-*` 属性 → 链到本地目标。

### 步骤 4：提取令牌（衔接 replicate-web-design-system）
对关键元素 `getComputedStyle` 实测，产出 token 表：
- 字体栈、主色/文字色/背景色（含页脚亮蓝等品牌色）
- 字号刻度、字重、行高
- 间距刻度、圆角、容器最大宽度、按钮样式

### 步骤 5：校验（像素级）
- 同视口截图，和官方并排/像素 diff。
- computed style 复测：字号 ±1px、间距 ±2px、颜色精确匹配。

## 关键坑速查

| 现象 | 原因 | 解法 |
|---|---|---|
| 存下来是空壳 | SPA，内容 JS 渲染 | 用渲染法，别另存为 |
| 样式对不齐 | CSS-in-JS 注入 CSSOM，源码/静态css 里没有 | 遍历 `styleSheets[i].cssRules` |
| `getComputedStyle` 正常但 grep 搜不到样式 | 同上，textContent 为空 | 用 cssRules，不用 textContent |
| 本地打开显示"网页已不在这里" | Next.js 路由校验域名 | 删 `<script>`，保留渲染后的 HTML+内联样式 |
| 背景没铺满（缩放时） | zoom 会把整页当图片缩 | 改乘性缩放（px×0.75）而非 zoom |
| 跨域样式丢失 | link 样式表 CORS | 下载 .css 内联 |

## 串联

三步工具链（克隆 → 萃取 → 复刻）：

1. **clone-web-pixel-perfect**（本 skill）：把页面原样扒成自包含 HTML + 原始 token 表。
2. **extract-design-system**：把页面**（或本 skill 产出的 HTML）** 萃取成团队可复用的 `DESIGN.md` + `design-tokens.css`，作为新增/修改页面的单一事实源。产品部要加新页、不想汇总原型图时，直接走这步。
3. **replicate-web-design-system**：拿 `DESIGN.md` / `design-tokens.css` 做风格一致的新页面 / 二级页。

简言之：像素搬迁用 clone，沉淀设计体系用 extract，出一致页面用 replicate。
