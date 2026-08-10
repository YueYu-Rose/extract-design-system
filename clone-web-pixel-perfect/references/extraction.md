# 抓取与样式抽取 · 实操细节

## A. SingleFile（纯存档首选）

- 安装：Chrome 商店搜 SingleFile，或 CLI（GitHub: gildas-lormeau/SingleFile，Node 环境可 `npx` 调用）。
- 用法：页面完全加载后点扩展图标，自动打包成单个自包含 .html。
- 适用：给别人看、长期存档、不需要改 DOM 的场景。
- 注意：SPA 的路由/交互在离线单文件里通常失效（脚本被内联但路由仍可能依赖域名），纯视觉存档足够。

## B. Playwright 渲染 + CSSOM 抽取（要二次加工）

### 关键：styled-components 样式在 CSSOM 里

styled-components 在运行时把每条样式规则注入到一个 `<style>` 标签，`sheet.cssRules` 能读到，但 `style.textContent` 是空字符串（浏览器行为）。所以：

```js
// 在 page.evaluate 内
let comp = "";
document.querySelectorAll("style").forEach(st => {
  try {
    const rules = st.sheet ? st.sheet.cssRules : null;
    const rl = rules && rules.length ? Array.from(rules) : [];
    for (let k = 0; k < rl.length; k++) comp += rl[k].cssText + "\n";
  } catch (e) { /* 跨域 link 样式表会抛错，跳过 */ }
});
```

### 跨域静态样式表

`<link rel=stylesheet href="https://cdn2.xxx.com/xxx.css">` 的 `cssRules` 因 CORS 读不了。改用：

```bash
curl -sSL "https://cdn2.xxx.com/xxx.css" -o official.css
```

然后在 HTML 里把 `<link>` 删掉、把文件内容塞进一个 `<style>`。

### 完整拼装顺序

1. 渲染 → 抽 CSSOM 组件样式（comp）
2. 下载并读取所有静态 .css → 拼成 staticCSS
3. 组合：`fullCSS = staticCSS + "\n/* injected */\n" + comp + 自定义补充`
4. 删 `<link rel=stylesheet>`、删旧 `<style>`、插入单一 `<style>` 含 fullCSS
5. 删所有 `<script>`
6. 包卡片为链接 / 加 data-* 属性
7. `page.content()` 写出

### 缩放（如需）

- **不要**用 `html{zoom:.75}`：会把整页当图片缩，背景层也缩、右侧露白或需拉宽导致内容偏移。
- **用乘性缩放**：把 CSS 与行内样式里所有 `px/rem/em` 数值 ×0.75，`vw/vh/%` 不动。背景层仍 100% 宽自然铺满，内容变小后居中，无偏移。

## C. 本地打开验证

用 `pathToFileURL` 正确编码中文路径：

```js
const { pathToFileURL } = require("url");
const url = pathToFileURL("D:/盈米基金/.../customer-cases.html").href;
await page.goto(url, { waitUntil: "load" });
```

监听 `pageerror` 确认无脚本报错。
