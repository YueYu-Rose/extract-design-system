# 抓取层：怎么把页面渲染并实测提取令牌

本文件是 `extract-design-system` 的技术细节，讲清楚「为什么这样做」和「踩过的坑」。

## 为什么不用「另存为」/ 扒源码

| 站点类型 | 源码里有什么 | 实际用户看到什么 |
|---|---|---|
| 纯静态站 | 完整 HTML + 独立 .css | 同源码 |
| 现代站（SPA / Next.js / CSS-in-JS） | `<div id="root">` 空壳 + JS bundle | JS 执行后注入的终态 DOM + CSSOM 样式 |

现代站（尤其 styled-components / emotion）的组件样式是**运行时**拼好塞进 `<style>` 的 CSSOM 的：源码和打包后的 .js 里都看不到完整 CSS 规则，`<style>` 标签的 `textContent` 还是空的。所以：

- ❌ 读 HTML 源码 / 静态 .css → 拿不到样式
- ❌ 读 `<style>.textContent` → 空
- ✅ 遍历 `document.styleSheets[i].cssRules` → 能拿到 CSSOM 里的规则（clone-web-pixel-perfect 用此法做像素克隆）
- ✅ 直接 `getComputedStyle(el)` → 拿「终态计算值」，对任意技术栈通用，**本 skill 首选此法**

`getComputedStyle` 的好处：不管样式来自 inline / class / CSSOM / CSS 变量，它都返回浏览器最终算出的实际值（如 `rgb(24,125,220)`、`30px`）。这让令牌提取和技术栈彻底解耦。

## 渲染步骤

1. **无头 Chromium 启动**：`chromium.launch({ headless: true })`。线上站如需代理，传 `proxy: { server: 'http://127.0.0.1:7897' }`。
2. **设视口**：`page.newPage({ viewport: { width:1280, height:800 } })`。移动端规范另跑 `390,844`。
3. **等待**：`goto(..., { waitUntil:'networkidle' })` 后，再 `waitForTimeout(2500)`，让 CSS-in-JS 注入、Web 字体加载完成。否则抽到的字体是 fallback、颜色可能未生效。
4. **提取**：`page.evaluate` 内遍历 `document.querySelectorAll('*')`，对每个元素 `getComputedStyle` 收集 color / backgroundColor / border*Color / fontFamily / fontSize / fontWeight / lineHeight / 各 margin padding / gap / borderRadius / boxShadow。
5. **后处理（Node 侧）**：颜色 `rgb(a)` 归一为 hex 并标注中性色；所有频次表按 count 降序。

## 关键坑

- **本地 `file://` 不用代理**，但线上站常需代理才能访问（如 qieman 在内网/需翻墙）。脚本 `--proxy` 参数按需。
- **颜色去重**：computed style 里 `rgb` 与 `rgba` 同色会并存，后处理统一转 hex 再合并。
- **透明色 `rgba(0,0,0,0)`** 标为 `transparent`，不算作有效配色。
- **中性色识别**：主色识别时排除接近灰阶的颜色（max-min<18），避免把 `#F5F6F8` 当成品牌色。
- **组件探测是启发式**：靠 `button / [role=button] / .btn`、`boxShadow+radius+padding` 判卡片、`nav / footer / [role=tab] / [data-filter]` 等。可能漏判或误判——最终组件清单由 AI 结合渲染视觉人工校订，脚本只给候选。
- **超大页**：全元素遍历对几千元素没问题；极端页可加采样上限。

## 与 clone-web-pixel-perfect 的分工

- 要**像素级 1:1 搬迁 / 改链接加交互** → 用 clone 的 `cssRules` 抽取 + 内联，产出自包含 HTML。
- 要**沉淀设计体系文档**（本 skill）→ 用 `getComputedStyle` 抽令牌频次，产出 DESIGN.md + design-tokens.css。
- 两者可共用同一份渲染；clone 的 HTML 也可直接喂给本 skill 的脚本做令牌提取。
