# 动效层：怎么把网站的「动效语言」抽成令牌

本文件讲清楚如何从实测数据里提炼出可复用的「动效令牌」，让新页面有和参考站一致的「手感」。

## 为什么要单独抽动效

配色字体决定「看起来像不像」，动效决定「用起来像不像」。同一个蓝、同一个圆角，如果参考站 hover 是 150ms 平滑提亮、你做的是 0ms 硬切，体感立刻破功。动效是设计语言里最容易被忽略、却最影响「是不是一个团队做的」的维度。

## 脚本已经替你做掉的脏活

`extract-design-tokens.js` 在渲染后自动收集（跨页合并到 `merged.motion`）：

| 字段 | 含义 | 落到文档 |
|---|---|---|
| `transDurations` | 各元素 `transition-duration` 频次 | 标准过渡时长档位 |
| `transEasings` | `transition-timing-function` 频次 | 标准缓动曲线 |
| `animNames` / `animDurations` / `animEasings` | `animation-*` 频次 | 关键动画的时长/缓动 |
| `keyframes` | 从 `document.styleSheets` 抓到的 `@keyframes` 名字 + 关键帧节点 | 动画清单与用途 |
| `interactiveCount` | 带过渡或动画的元素总数 | 判断「这站动效多不多」 |

> 坑：跨域 `<style>` 的 `cssRules` 读不到（CORS），keyframes 可能漏。线上站若样式在 CDN 且跨域，keyframes 列表可能不全——文档里注明即可，不影响时长/缓动提取（那些来自 computed style，不受跨域限制）。

## 怎么落成「动效令牌」

从 `merged.motion` 里取**频次最高**的几个值，命名成变量（参考 `design-tokens.css` 里的 `--motion-*`）：

1. **过渡时长档位**：取最高频的 1–2 个 `transition-duration`（如 `150ms`、`250ms`），命名 `--motion-fast` / `--motion-base`。
2. **标准缓动**：取最高频 `transition-timing-function`（如 `cubic-bezier(0.4,0,0.2,1)`，即 Material 标准曲线），命名 `--motion-ease`。若全站都是 `ease` 这种浏览器默认，也照实记，并在文档注明「无自定义缓动」。
3. **关键动画**：列 `keyframes` 名字 + 用途猜测（如 `fadeIn` 进场、`spin` 加载）。只描述，不强行复刻每一帧。
4. **交互模式建议**：`interactiveCount` 高 + 高频过渡 → 文档给「hover 用 `transition: <时长> <缓动>; 配合 filter:brightness 提亮`」这类推荐片段；Tab/筛选切换参考 clone 的纯 JS 实现。

## 诚实标注

- 页面**没有任何 CSS 过渡/动画**（transDurations 全 0s、interactiveCount 极低）→ DESIGN.md 注明「本站基本无动效，建议新页面也保持克制，不要自作主张加花活」。
- 跨域导致 keyframes 不全 → 注明「@keyframes 列表可能不全（跨域样式表限制）」。
- 不要凭空编造页面没有的动效曲线。

## 与「组件片段」的衔接

动效令牌是**全局变量**，组件片段里直接引用即可，例如按钮：
```css
.btn { transition: var(--motion-base) var(--motion-ease); }
.btn:hover { filter: brightness(0.95); }
```
这样全站动效统一来自同一组 `--motion-*`，新增页面天然一致。
