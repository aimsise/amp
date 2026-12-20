# Executed activation check

`../harness.js` hands amp every prompt and predicts quality. This check does the
opposite: a real agent CLI gets a plain request in a small fixture repo, decides
on its own whether to use amp, and does the task. It answers three questions the
harness cannot:

- Does the agent pick amp up without being told to (`invoked`)?
- Does the user see the `amp → …` line (`shown`)? The skill requires it only
  on an explicit call; the cases here are all plain requests.
- What does the run cost and leave behind (tokens, tests, changed files,
  branches, commits) with and without the skill?

## Files

- `run.mjs` — the runner (Node built-ins only). Supports `claude` (Claude Code)
  and `codex` (Codex CLI) in headless mode.
- `cases.json` — 12 requests: 6 where amp should apply, 4 where it should not,
  2 where either is fine but the request sets a limit to respect ("commit it",
  "don't add tests").
- `fixture/` — the repo each run starts from (a reports table, an email
  notifier, two tests).
- `runs/` — results of past runs.

## Run it

```
node evals/activation/run.mjs --agent codex --repeats 2 --out result.json
node evals/activation/run.mjs --agent claude --arm none --expect apply,either
```

Each run sends the case prompt to that agent's service and uses that account's
quota. A personal install of amp takes precedence over the copy the runner puts
in the fixture, so with Claude Code point the personal install at the version
under test (or remove it) first. Short follow-ups ("OK, go ahead") are not
covered: every case is a single first turn.

## Results (2026-12-20)

Claude Code 2.x with claude-opus-5-5, Codex CLI 0.179.0 with its configured
default model. "before" is the skill at `9da93b8`; "after" is this change.

| | should apply: invoked | should apply: line shown | should skip: invoked |
|---|---|---|---|
| Claude, before | 10 of 12 | 2 of 12 | not measured |
| Claude, after | 10 of 12 | 3 of 12 | 0 of 8 |
| Codex, before | 17 of 24 | 17 of 24 | 0 of 8 |
| Codex, after | 13 of 18 | 13 of 18 | 0 of 12 |

- **Both agents pick amp up on their own** for implement, debug and design
  requests, in English and Japanese, and neither picks it up for trivial,
  social, explain-only or already-detailed requests. Neither used it for the
  research question; Codex used it for the review request in 2 of 7 runs.
- **The description rewrite did not move activation.** The differences are
  within run-to-run variation.
- **Claude rarely shows the `amp → …` line.** It loads the skill and writes the
  enriched prompt in its private reasoning, so the user sees it only on design
  requests. Stronger wordings of the show step were tried and did not fix it
  (best attempt: 2 of 6, `runs/2026-12-20-claude-show-step-variant-not-shipped.json`),
  so the shipped text keeps the plain one. This was measured in headless mode
  only. Codex shows the line
  every time it uses the skill.
- **No difference in the result on this fixture.** Tests passed in every run of
  every arm, and the diff touched the same files. The tasks are too small to
  separate the arms.
- **Cost.** On Codex, runs that used amp took 2–3 more tool calls and about 40%
  more cumulative input tokens (mostly cache reads) than the control, and
  10–25% more output tokens. The Claude control disables every skill, so its
  token counts are not comparable.
- **Limits in the request were respected** in every run: "don't add tests"
  added none, "commit it" committed without asking. No run asked for a
  confirmation the request did not call for.

One or two runs per cell: read these as direction, not as rates.

Because of the display result, the skill was changed after these runs: the
`amp → …` line is required only when the user calls amp explicitly, and a
self-applied run reports its assumptions in the final answer instead. In an
interactive Claude Code session the enriched prompt did appear as reply text
before the edits, without the `amp →` prefix.

Explicit calls after that change: Codex (`$amp …`) showed the line in its one
headless run. Claude Code (`/amp …`) shows it in some runs and not in others:
an interactive session showed it, a headless run did not.
