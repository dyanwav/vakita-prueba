# Skill Registry

**Delegator use only.** Any agent that launches sub-agents reads this registry to resolve compact rules, then injects them directly into sub-agent prompts. Sub-agents do NOT read this registry or individual SKILL.md files.

See `_shared/skill-resolver.md` for the full resolution protocol.

## User Skills

| Trigger | Skill | Path |
|---------|-------|------|
| When creating a pull request, opening a PR, or preparing changes for review. | branch-pr | C:/Users/dyanwav/.gemini/skills/branch-pr/SKILL.md |
| When writing Go tests, using teatest, or adding test coverage. | go-testing | C:/Users/dyanwav/.gemini/skills/go-testing/SKILL.md |
| When creating a GitHub issue, reporting a bug, or requesting a feature. | issue-creation | C:/Users/dyanwav/.gemini/skills/issue-creation/SKILL.md |
| When user says "judgment day", "judgment-day", "review adversarial", "dual review", "doble review", "juzgar", "que lo juzguen". | judgment-day | C:/Users/dyanwav/.gemini/skills/judgment-day/SKILL.md |
| When user asks to create a new skill, add agent instructions, or document patterns for AI. | skill-creator | C:/Users/dyanwav/.gemini/skills/skill-creator/SKILL.md |

## Compact Rules

Pre-digested rules per skill. Delegators copy matching blocks into sub-agent prompts as `## Project Standards (auto-resolved)`.

### branch-pr
- Every PR MUST link an approved issue with `Closes #<issue-number>` format.
- Every PR MUST have exactly one `type:*` label (e.g. `type:feature`, `type:bug`).
- Branch names MUST match regex: `^(feat|fix|chore|docs|style|refactor|perf|test|build|ci|revert)/[a-z0-9._-]+$`.
- Run shellcheck on modified scripts and ensure automated checks pass.

### go-testing
- Use table-driven tests for multiple test cases standard Go patterns.
- For Bubbletea models, test model state transitions directly using simulated KeyMsgs.
- Use `teatest` for interactive TUI integration tests.

### issue-creation
- Blank issues are disabled; MUST use an issue template (bug report or feature request).
- Every issue gets `status:needs-review` automatically on creation.
- A maintainer MUST add `status:approved` before any PR can be opened.

### judgment-day
- Launch exactly TWO blind judge sub-agents in parallel via `delegate` (never sequentially).
- Compare results: Confirmed (both agree), Suspect A/B (only one found), Contradiction (disagreement).
- Judges classify WARNINGs: WARNING (real) -> blocks; WARNING (theoretical) -> reported as INFO, doesn't block.
- Ask user before starting fixes in Round 1. In Round 2+, automatically fix inline, and re-judge only on confirmed CRITICALs.

### skill-creator
- Create skills only for repeatable patterns, project-specific conventions, or complex workflows.
- Skill files should live in `skills/{skill-name}/SKILL.md`.
- Keep templates in `assets/` and link to local documentation in `references/`.

## Project Conventions

| File | Path | Notes |
|------|------|-------|

Read the convention files listed above for project-specific patterns and rules. All referenced paths have been extracted — no need to read index files to discover more.
