#!/usr/bin/env node
/**
 * extract-design-tokens.js  ——  extract-design-system skill 的「抓取层」
 *
 * 把一个或多个网页（线上 URL / 本地 HTML）无头渲染后，实测提取：
 *   1) 设计令牌：颜色 / 字体 / 间距 / 圆角 / 阴影（getComputedStyle 终态值）
 *   2) 组件清单：按钮 / 卡片 / 导航 / Tab / 页脚 / 输入框 / 标题，含 outerHTML 片段
 *   3) 动效令牌：过渡时长 / 缓动曲线 / 动画名 / @keyframes / 交互元素数
 *   4) 页面骨架：每个页的区块构成（用来当「页面模板」参考）
 *
 * 支持多页：--urls "a,b,c" 显式多页；或 --site <根URL> 自动发现站内链接（限 --max-pages）。
 * 任意技术栈通用（含 React/Next.js/styled-components/emotion），因为读的是 JS 执行后的终态。
 *
 * 用法：
 *   node extract-design-tokens.js --urls "https://a.com,https://a.com/about" [--proxy http://127.0.0.1:7897] [--viewport 1280,800] [--scope full] [--out out.json]
 *   node extract-design-tokens.js --site "https://a.com" [--max-pages 6] [--proxy ...] [--out out.json]
 *   node extract-design-tokens.js --url "file:///path/index.html" [--out out.json]   # 本地不用代理
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// ---------- 参数解析 ----------
const argv = process.argv.slice(2);
const getArg = (name) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : undefined; };

const urlArg = getArg('url');
const urlsArg = getArg('urls');
const siteArg = getArg('site');
const proxy = getArg('proxy') || process.env.PROXY || undefined;
const viewport = (getArg('viewport') || '1280,800').split(',').map((n) => parseInt(n, 10));
const maxPages = parseInt(getArg('max-pages') || '6', 10);
const scope = getArg('scope') || 'full';
const outArg = getArg('out');

if (!urlArg && !urlsArg && !siteArg) {
  console.error('缺少来源：--url <单页> 或 --urls "<a>,<b>" 或 --site <根URL>');
  process.exit(1);
}

// ---------- 颜色归一化 ----------
function toHex(c) {
  c = (c || '').trim();
  if (!c || c === 'transparent') return 'transparent';
  if (c.startsWith('#')) return c.toLowerCase();
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map((s) => s.trim());
    const r = parseInt(p[0], 10), g = parseInt(p[1], 10), b = parseInt(p[2], 10);
    const a = p[3] !== undefined ? parseFloat(p[3]) : 1;
    if (a === 0) return 'transparent';
    return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  return c.toLowerCase();
}
function isNeutral(hex) {
  if (hex === 'transparent') return true;
  if (!/^#[0-9a-f]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return Math.max(r, g, b) - Math.min(r, g, b) < 18;
}

// ---------- 页面内提取逻辑（跑在浏览器里）----------
function extractInPage() {
  const all = Array.from(document.querySelectorAll('*'));
  const colors = {}, fontFamilies = {}, fontSizes = {}, fontWeights = {}, lineHeights = {}, spacing = {}, radii = {}, shadows = {};
  const transDurations = {}, transEasings = {}, animNames = {}, animDurations = {}, animEasings = {};
  const keyframes = [];
  let interactiveCount = 0;
  const bump = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
  const firstVal = (s) => (s || '').split(',')[0].trim();

  for (const el of all) {
    let cs; try { cs = getComputedStyle(el); } catch (e) { continue; }
    bump(colors, cs.color); bump(colors, cs.backgroundColor);
    ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'].forEach((p) => bump(colors, cs[p]));
    bump(fontFamilies, cs.fontFamily); bump(fontSizes, cs.fontSize); bump(fontWeights, cs.fontWeight); bump(lineHeights, cs.lineHeight);
    ['marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'gap'].forEach((p) => {
      const v = cs[p]; if (v && v !== '0px' && v !== 'auto') bump(spacing, v);
    });
    if (cs.borderRadius && cs.borderRadius !== '0px') bump(radii, cs.borderRadius);
    if (cs.boxShadow && cs.boxShadow !== 'none') bump(shadows, cs.boxShadow);
    // 动效
    const td = firstVal(cs.transitionDuration);
    if (td && td !== '0s') { bump(transDurations, td); bump(transEasings, firstVal(cs.transitionTimingFunction)); interactiveCount++; }
    const an = cs.animationName;
    if (an && an !== 'none') { bump(animNames, an); bump(animDurations, firstVal(cs.animationDuration)); bump(animEasings, firstVal(cs.animationTimingFunction)); interactiveCount++; }
  }

  // @keyframes 名字 + 关键帧节点
  try {
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
      for (const r of rules) {
        if (r.type === CSSRule.KEYFRAMES_RULE) {
          keyframes.push({ name: r.name, steps: Array.from(r.cssRules).map((k) => k.keyText) });
        }
      }
    }
  } catch (e) { /* 跨域样式表读不到，跳过 */ }

  // ---------- 组件探测（启发式）----------
  const comps = []; const seen = new Set();
  const describe = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    if (el.className && typeof el.className === 'string') {
      const cls = el.className.trim().split(/\s+/).slice(0, 3).join('.');
      if (cls) s += '.' + cls;
    }
    return s;
  };
  const add = (type, el) => {
    if (!el || seen.has(el)) return; seen.add(el);
    const cs = getComputedStyle(el);
    comps.push({ type, selector: describe(el), html: el.outerHTML.slice(0, 900), keyStyles: {
      fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight,
      color: cs.color, backgroundColor: cs.backgroundColor, padding: cs.padding, borderRadius: cs.borderRadius,
      border: cs.border, boxShadow: cs.boxShadow, transition: cs.transition, hoverHint: cs.cursor === 'pointer' ? 'pointer' : null,
    } });
  };
  document.querySelectorAll('button, a[class*="btn"], [role="button"]').forEach((el) => add('button', el));
  document.querySelectorAll('div, section, article, li').forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.boxShadow !== 'none' && cs.borderRadius !== '0px' && parseFloat(cs.paddingTop || '0') > 0) add('card', el);
  });
  document.querySelectorAll('nav, header nav, [class*="nav"]').forEach((el) => add('nav', el));
  document.querySelectorAll('[role="tab"], [data-filter], [class*="tab"]').forEach((el) => add('tab', el));
  document.querySelectorAll('footer, [class*="footer"]').forEach((el) => add('footer', el));
  document.querySelectorAll('input, textarea, select').forEach((el) => add('input', el));
  document.querySelectorAll('h1, h2, h3').forEach((el) => add('heading', el));

  // ---------- 页面骨架（当「页面模板」参考）----------
  const detectType = (el) => {
    const cls = (el.className || '').toString().toLowerCase(); const tag = el.tagName;
    if (tag === 'NAV' || cls.includes('nav')) return 'nav';
    if (tag === 'FOOTER' || cls.includes('footer')) return 'footer';
    if (tag === 'HEADER') return 'header';
    if (tag === 'MAIN') return 'main';
    if (cls.includes('hero') || cls.includes('banner')) return 'hero';
    if (cls.includes('card')) return 'card';
    if (cls.includes('tab')) return 'tab';
    return null;
  };
  const blocks = Array.from(document.body.children).filter((el) => ['HEADER', 'NAV', 'MAIN', 'SECTION', 'ARTICLE', 'ASIDE', 'FOOTER', 'FORM', 'DIV'].includes(el.tagName));
  const outline = blocks.map((el) => {
    const types = {};
    el.querySelectorAll('*').forEach((n) => { const t = detectType(n); if (t) types[t] = (types[t] || 0) + 1; });
    return { tag: el.tagName.toLowerCase(), type: detectType(el), compTypes: types, childCount: el.children.length };
  });

  return {
    colors, fontFamilies, fontSizes, fontWeights, lineHeights, spacing, radii, shadows,
    motion: { transDurations, transEasings, animNames, animDurations, animEasings, keyframes, interactiveCount },
    comps, outline, title: document.title,
  };
}

// ---------- 合并多页 ----------
function mergePages(pages) {
  const sum = (acc, obj) => { for (const k in obj) acc[k] = (acc[k] || 0) + obj[k]; };
  const m = { colors: {}, fontFamilies: {}, fontSizes: {}, fontWeights: {}, lineHeights: {}, spacing: {}, radii: {}, shadows: {},
    motion: { transDurations: {}, transEasings: {}, animNames: {}, animDurations: {}, animEasings: {}, interactiveCount: 0, keyframes: [], kfSeen: new Set() },
    components: [], compSeen: new Set() };
  for (const p of pages) {
    sum(m.colors, p.colors); sum(m.fontFamilies, p.fontFamilies); sum(m.fontSizes, p.fontSizes);
    sum(m.fontWeights, p.fontWeights); sum(m.lineHeights, p.lineHeights); sum(m.spacing, p.spacing); sum(m.radii, p.radii); sum(m.shadows, p.shadows);
    sum(m.motion.transDurations, p.motion.transDurations); sum(m.motion.transEasings, p.motion.transEasings);
    sum(m.motion.animNames, p.motion.animNames); sum(m.motion.animDurations, p.motion.animDurations); sum(m.motion.animEasings, p.motion.animEasings);
    m.motion.interactiveCount += p.motion.interactiveCount;
    for (const kf of (p.motion.keyframes || [])) { if (!m.motion.kfSeen.has(kf.name)) { m.motion.kfSeen.add(kf.name); m.motion.keyframes.push(kf); } }
    for (const c of p.comps) { const key = c.type + '|' + c.selector; if (!m.compSeen.has(key)) { m.compSeen.add(key); m.components.push(c); } }
  }
  delete m.compSeen; delete m.motion.kfSeen;
  return m;
}

// ---------- 主流程 ----------
(async () => {
  const launchOpts = { headless: true };
  if (proxy) launchOpts.proxy = { server: proxy };
  const browser = await chromium.launch(launchOpts);

  // 决定要抓的 URL 列表
  let urls = [];
  if (siteArg) {
    const root = await browser.newPage({ viewport: { width: viewport[0], height: viewport[1] } });
    console.error('→ 发现站内链接:', siteArg);
    await root.goto(siteArg, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await root.waitForTimeout(2000);
    const found = await root.evaluate((base) => {
      const out = new Set([base]);
      const baseUrl = new URL(base);
      document.querySelectorAll('a[href]').forEach((a) => {
        try {
          const u = new URL(a.href, base);
          if (u.origin === baseUrl.origin && !u.hash && !/mailto:|tel:/.test(u.protocol)) out.add(u.href.split('?')[0]);
        } catch (e) {}
      });
      return Array.from(out).slice(0, 12);
    }, siteArg);
    urls = found.slice(0, maxPages);
    await root.close();
    console.error('   找到', urls.length, '个页面');
  } else {
    urls = (urlsArg ? urlsArg.split(',') : [urlArg]).map((s) => s.trim()).filter(Boolean);
  }

  const pages = [];
  for (const u of urls) {
    const page = await browser.newPage({ viewport: { width: viewport[0], height: viewport[1] } });
    console.error('→ 渲染:', u);
    await page.goto(u, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500); // 给 CSS-in-JS 注入 + 字体加载留时间
    const raw = await page.evaluate(extractInPage);
    pages.push({ url: u, viewport: viewport.join('x'), title: raw.title, outline: raw.outline, components: raw.comps, motion: raw.motion,
      tokens: { colors: raw.colors, fontFamilies: raw.fontFamilies, fontSizes: raw.fontSizes, fontWeights: raw.fontWeights, lineHeights: raw.lineHeights, spacing: raw.spacing, radii: raw.radii, shadows: raw.shadows } });
    await page.close();
  }
  await browser.close();

  // 后处理
  const sortMap = (obj) => Object.entries(obj).map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
  const merged = mergePages(pages.map((p) => ({ ...p.tokens, motion: p.motion, comps: p.components })));
  const colorsNorm = sortMap(merged.colors).map((c) => ({ value: toHex(c.value), count: c.count, neutral: isNeutral(toHex(c.value)) }));

  const out = {
    meta: { urls, scope, viewport: viewport.join('x'), pageCount: pages.length, fetchedAt: new Date().toISOString(), method: 'playwright-getComputedStyle' },
    pages: pages.map((p) => ({ url: p.url, title: p.title, outline: p.outline, motion: {
      interactiveCount: p.motion.interactiveCount,
      transDurations: sortMap(p.motion.transDurations).slice(0, 6),
      transEasings: sortMap(p.motion.transEasings).slice(0, 6),
      animNames: sortMap(p.motion.animNames).slice(0, 6),
      keyframes: p.motion.keyframes,
    } })),
    merged: {
      colors: colorsNorm,
      typography: { fontFamilies: sortMap(merged.fontFamilies), fontSizes: sortMap(merged.fontSizes), fontWeights: sortMap(merged.fontWeights), lineHeights: sortMap(merged.lineHeights) },
      spacing: sortMap(merged.spacing), radii: sortMap(merged.radii), shadows: sortMap(merged.shadows),
      components: merged.components,
      motion: {
        interactiveCount: merged.motion.interactiveCount,
        transDurations: sortMap(merged.motion.transDurations).slice(0, 8),
        transEasings: sortMap(merged.motion.transEasings).slice(0, 8),
        animNames: sortMap(merged.motion.animNames).slice(0, 8),
        animDurations: sortMap(merged.motion.animDurations).slice(0, 8),
        animEasings: sortMap(merged.motion.animEasings).slice(0, 8),
        keyframes: merged.motion.keyframes,
      },
    },
  };

  const outPath = outArg || path.join(process.cwd(), 'design-extract.json');
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf-8');
  console.error('✓ 已写出:', outPath);
  console.error('  页数', out.meta.pageCount, '| 颜色', out.merged.colors.length, '| 字号', out.merged.typography.fontSizes.length,
    '| 组件', out.merged.components.length, '| 交互元素', out.merged.motion.interactiveCount, '| keyframes', out.merged.motion.keyframes.length);
})().catch((e) => { console.error('提取失败:', e.message, '\n', e.stack); process.exit(1); });
