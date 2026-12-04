---
name: implement-feature
description: Implements a feature spec from ai_docs/features/ with test-driven development (red, green, refactor), then confirms the build still passes. Use when the user runs /implement-feature F0N or asks to build, implement or code a spec that already exists.
argument-hint: "[spec number, e.g. F01]"
---

# Implement a feature spec (TDD)

Build the spec named in `$ARGUMENTS` (for example `F01`). If no spec number is given, list `ai_docs/features/` and ask which one.

## Steps

1. **Read** `CLAUDE.md` and the matching `ai_docs/features/FNN_*.md`. If the spec has open questions that block implementation, ask them and stop.
2. **Baseline.** Run `npm test`. If anything already fails, report it and ask before going on.
3. **Red.** Write the tests listed in the spec's **Tests** section first (use the `test-engineer` agent for larger specs). Run `npm test` and show the new tests fail for the expected reason.
4. **Green.** Write the smallest production change that makes them pass. Use the `threejs-specialist` agent for rendering work. Run `npm test` until everything is green.
5. **Refactor.** Tidy names and duplication with the tests still green.
6. **Build check.** Run `npm run build`. If Docker is available, run `./scripts/test.sh` (tests inside the image) as the final gate.
7. **Update the spec:** set `**Status:** Implemented`, tick the acceptance criteria and test cases that now pass, and note anything only checkable by eye in the browser.
8. **Report** in a few lines: files changed, tests added (red then green), build result, and manual checks for the user.

## Guardrails

- Never weaken, skip or delete an existing test to get green. If a test is wrong, say why and ask.
- Stay inside the spec's scope; note follow-ups instead of building them.
- Do not commit unless the user asks.
- No em dashes in specs or reports.
