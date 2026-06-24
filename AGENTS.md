# AGENTS.md — daily-boards

Empty repository — no source, no config, no toolchain chosen yet.

## Scope (inferred from name)

Likely a daily task/board management tool (Kanban-ish, planner-style UI). Exact stack undecided.

## What to do when working here

- Establish a `package.json` / `Cargo.toml` / equivalent before anything else.
- Choose framework, test runner, linter, formatter early and document decisions here.
- No CI, no lint, no typecheck commands exist — add them as you go and update this file.
- No existing conventions to follow — set them explicitly.

## If starting fresh

1. Init the package manifest
2. Agree on stack (this file should reflect the chosen toolchain)
3. Set up lint + typecheck + test runner before writing app code
4. Keep this file updated with exact commands as they stabilize
