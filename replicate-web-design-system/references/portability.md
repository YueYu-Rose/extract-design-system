# Portability

This package uses the minimal Agent Skills structure:

- `SKILL.md` contains YAML `name` and `description` plus the workflow.
- `references/` contains optional detailed instructions.
- `agents/openai.yaml`, when present, is interface metadata and is not required to execute the workflow.

## Using with another agent

If the agent supports Agent Skills or `SKILL.md`, install or attach the folder according to that product’s instructions.

If the agent does not support Skills natively:

1. Attach the entire folder or ZIP.
2. Ask the agent to read `SKILL.md` first.
3. Provide the reference URL/files, target page request, and output location.
4. Ask it to follow relative links in `SKILL.md` to the required reference files.

## Expected capability differences

Agents may differ in browser access, screenshot tools, DOM inspection, filesystem access, and code execution. The workflow is intentionally tool-neutral:

- use live inspection when available;
- fall back to local source or screenshots;
- do not fabricate missing observations;
- report evidence limitations;
- keep outputs in ordinary web formats unless the user specifies a framework.

Native automatic triggering, permission controls, and installation format remain product-specific. No single ZIP can guarantee automatic invocation in every agent product, but the instructions and references remain readable and executable across agents.
