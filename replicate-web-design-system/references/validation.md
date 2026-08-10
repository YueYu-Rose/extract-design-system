# Validation

Validate with the strongest tools available in the current environment.

## Visual comparison order

1. Page width, content width, gutters, and alignment lines.
2. Header, hero, section, and footer heights.
3. Grid count, card size, media ratio, and large whitespace.
4. Typography hierarchy and wrapping.
5. Color, borders, radii, shadows, and icons.
6. Motion and interactive states.

Fix upstream geometry before micro-details.

## Required checks

At desktop and mobile widths, verify:

- no unintended horizontal overflow;
- all images and fonts load;
- no console or script errors;
- navigation and links reach the intended destination;
- sticky elements behave correctly;
- text is not clipped or accidentally truncated;
- tags, buttons, and controls remain usable;
- diagrams and tables remain readable;
- reveal effects do not leave content permanently hidden;
- focus indication and reduced-motion behavior are present when applicable.

## Same-viewport comparison

When screenshots are available:

- use identical viewport dimensions;
- compare the same scroll position and component state;
- account for sticky elements when using full-page stitched screenshots;
- distinguish capture artifacts from real layout defects;
- compare element bounding boxes or overlays when possible.

## Diagnose systematic drift

Examples:

- Everything is too wide: inspect container width and gutters.
- Components are uniformly oversized but text is correct: inspect card geometry, media height, and padding; do not scale typography.
- Sections do not share an alignment line: inspect nested container widths.
- Mobile overflow appears only on long labels: inspect min-width, white-space, flex shrinking, and word wrapping.
- Motion order is wrong: separate child sequencing from sibling staggering.

## Self-check before reporting done

After building, re-measure the new page with computed styles and diff against the audited token table:

- content width / gutter match the audited value (±2px);
- every recurring gap/padding is a `--space-*` step (no stray magic numbers);
- every role’s font-size / line-height matches the canonical scale (±1px);
- section vertical padding uses the same scale step across pages.

Fix any deviation before declaring complete.

## Completion report

State:

- viewports checked;
- interactions checked;
- remaining intentional deviations;
- unavailable evidence;
- content or assets still awaiting confirmation.
