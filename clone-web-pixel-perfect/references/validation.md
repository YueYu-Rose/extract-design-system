# 像素级校验

目标：确认扒下来的页面「真的」和官方像素一致，而非「看着差不多」。

## 1. 截图比对

固定视口（如 1280×900，deviceScaleFactor=1），对官方和本地各截首屏 + 整页：

```js
await page.screenshot({ path: "official_top.png" });          // 线上
await page.screenshot({ path: "local_top.png" });             // 本地 file://
await page.screenshot({ path: "local_full.png", fullPage: true });
```

人工并排看 + 可加像素 diff（逐像素比对两图，输出差异图）。重点检查：
- 背景色是否铺满（尤其 hero / CTA / footer）
- 字号层级、卡片间距、按钮圆角
- 是否出现「网页已不在这里」类错误页文案

## 2. computed style 复测

对关键元素实测，和 token 表比对：

```js
const cs = getComputedStyle(el);
// 字号 ±1px、间距 ±2px、颜色精确匹配
```

检查清单：
- [ ] 字体栈（含 -apple-system / PingFang SC）
- [ ] 主色 / 文字色 / 背景色（品牌色如页脚亮蓝）
- [ ] 各角色字号（标题/正文/标签）±1px
- [ ] 间距吸附到刻度（±2px）
- [ ] 圆角、容器最大宽度
- [ ] 无 `pageerror`（file:// 下无脚本报错）
- [ ] 交互（如分类 tab 过滤）点击有反应、active 样式正确

## 3. 交付前自检环

建完即复测，差异主动说明并修正，不等人眼发现。
