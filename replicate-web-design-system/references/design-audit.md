# Design audit

Create a compact evidence table before detailed implementation.

## Source map

Record:

- source URL or file;
- page role;
- inspected viewport;
- elements it informs;
- whether the evidence is observed or inferred.

Use the nearest sibling page as the primary pattern for a new page in an existing site.

## Geometry

Measure every value with computed styles or DOM bounding boxes. Never eyeball or estimate.

- viewport width;
- maximum content width (record PER PAGE — home / cases / contact may use different max-widths);
- left and right gutters;
- column count and gaps;
- header, breadcrumb, hero, section, and footer heights;
- vertical rhythm: spacing between heading → copy → media → cards → sections;
- card width, padding, media ratio, and border radius.

### Spacing scale — SNAP every measured value to this

Define one scale and forbid raw px for recurring spacing. When a measured gap/padding falls between steps, snap to the nearest:

| Step | px | 典型用途 |
|---|---:|---|
| --space-1 | 4  | 标签内边距、细分隔线 |
| --space-2 | 8  | 图标间距、紧凑元素 |
| --space-3 | 12 | 卡片内子元素间距 |
| --space-4 | 16 | 网格 gap、卡片 padding |
| --space-5 | 24 | 段落内间距 |
| --space-6 | 32 | 区块内边距 |
| --space-7 | 48 | 区块间垂直间距基准 |
| --space-8 | 64 | 大区块上下 padding |

Record which step each measured gap/padding maps to. Replicated pages MUST use scale steps, never raw px.

Check alignment lines across sections. Two blocks can both be left aligned while using different containers; identify whether that difference is intentional.

## Typography

Record each recurring role in ONE canonical scale. If the source gives the same role (e.g. h2) at different sizes in different rules, RESOLVE the conflict: measure the rendered computed value on the primary/target page and keep only that. Do not carry three conflicting h2 sizes into the replica.

| Role | Size | Weight | Line height (px) | Color | Source / confidence |
|---|---:|---:|---:|---|---|
| Navigation | | | | | |
| Breadcrumb | | | | | |
| Hero title | | | | | |
| Section title (h2) | | | | | |
| Card title (h3) | | | | | |
| Body | | | | | |
| Caption/tag | | | | | |

Rules:
- One size per role. Conflicts → use the rendered value of the target page; note the others as "conflict, discarded".
- Record line-height in px (not unitless ratio) so the replica matches exactly.
- Preserve the site’s actual font fallback stack.
- Prefer computed values over author guesses.

## Visual tokens

Capture:

- brand and semantic colors;
- page and card surfaces;
- borders and dividers;
- radii;
- shadows;
- icon stroke/fill style;
- illustration or photography treatment.

Do not derive an entire palette from one screenshot if live CSS or official files are available.

## Component grammar

For each recurring component, record:

- anatomy;
- dimensions and spacing;
- variants;
- content limits;
- interaction states;
- responsive behavior.

Pay particular attention to headers, breadcrumbs, tags, buttons, cards, section shells, calls to action, and footers.

## Motion

Observe:

- trigger: initial load, scroll, hover, click;
- direction and distance;
- duration and easing;
- component ordering;
- delay or stagger;
- whether child content appears sequentially.

Treat sticky navigation separately from ordinary content that scrolls away.

## Confidence

Mark every non-obvious decision:

- Confirmed: directly observed or present in official source.
- Likely: inferred consistently from multiple observations.
- Unknown: insufficient evidence; use a neutral reversible choice.
