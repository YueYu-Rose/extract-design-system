# Implementation

## Choose the least disruptive path

1. Reuse the current project and its components when available.
2. Extend existing tokens and variants before creating new systems.
3. Use the project’s established framework and build commands.
4. For a standalone prototype, use the simplest stack that satisfies the requested interactions.

Do not rewrite a working site solely to match the agent’s preferred framework.

## Build order

1. Global canvas, font stack, reset, and tokens.
2. Content container and responsive gutters.
3. Header, breadcrumb, footer, and shared page shell.
4. Repeated components such as cards, tags, buttons, and media frames.
5. Page-specific sections.
6. Interaction and reveal behavior.
7. Responsive variants and accessibility states.

## Normalize the source first

Before replicating, consolidate the source’s own inconsistencies so the replica does not inherit them:
- If the same role (e.g. h2) has multiple conflicting sizes across rules, keep the target-page rendered value and drop the rest.
- Promote recurring raw spacing numbers to `--space-*` steps; never copy magic numbers into the replica.

## Token categories

Use project-native variables or equivalent abstractions for:

- content widths and gutters (record and replicate PER PAGE — they may differ);
- spacing scale: MUST be the explicit `--space-*` scale; every gap/padding/margin uses a step, no raw px for recurring values;
- typography roles: MUST map 1:1 to the canonical type scale; no new sizes for existing roles;
- text and surface colors;
- borders, radii, and shadows;
- motion duration and easing;
- responsive breakpoints.

Avoid scattered magic numbers when a value recurs.

## Spacing discipline

- Derive every gap/padding from the `--space-*` scale. If you are about to write a raw px for spacing, stop and either reuse an existing step or add it as a new scale step.
- Keep vertical rhythm consistent: the same role gets the same spacing on every page.
- Per-page content width may differ (home vs cases vs contact); replicate each page with its own max-width and gutter.

## Component reuse rules

- Match component anatomy before tuning appearance.
- Create variants for legitimate repeated differences.
- Do not create a new component for a one-off spacing correction.
- Keep page-specific overrides close to the page and shared rules in the shared layer.
- If cards are consistently too large, correct card geometry or container width rather than shrinking the entire page with transforms.

## Content and assets

- Keep user-supplied content intact unless editing is requested.
- Never invent metrics, testimonials, client names, product capabilities, or factual claims.
- Mark inferred copy or temporary assets visibly in review builds.
- Use authorized original assets when exact brand alignment is required.
- Preserve image aspect ratio unless the source clearly uses cropping.

## Responsive implementation

- Derive breakpoints from observed layout changes, not device-brand presets.
- Convert grids to fewer columns when the source does.
- Reduce gutters and padding proportionally while preserving readable type.
- Allow media and diagrams to scale within the content width.
- Ensure long tags and labels wrap without creating horizontal scrolling.

## Motion implementation

- Reuse the existing site’s motion utilities when available.
- Group child reveals only when the source reveals component content sequentially.
- Stagger sibling components in source order when observed.
- Add a reduced-motion path that removes nonessential transforms and delays.
