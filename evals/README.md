# amp evals

Blind head-to-head eval harness for amp against other prompt-rewriter skills.
Built to settle "adopt an existing tool vs keep amp" with data, and to catch
regressions when amp's spec changes.

## Files

- `harness.js` — Claude Code Workflow script. Both tools rewrite every test prompt;
  a blind 3-lens judge panel (outcome / right-sizing / intent-fidelity) scores each
  rewrite as a delta vs the raw prompt (-3..+3). Tool identity is hidden from judges;
  A/B order is counterbalanced by item index.
- `testset.json` — 36 prompts over 12 categories. Two zones by design:
  **suppression** (trivial, social, ambiguous, followup, detailed — where
  over-optimizing *hurts*) and **amplification** (implement, debug, design,
  research, review, named-action, non-english — where the rewrite should add real
  value without overriding what the request says).
- `results.md` — final per-category results, verdict, and caveats.
- `activation/` — executed check: real agent CLIs decide on their own whether
  to apply amp in a fixture repo, then do the task. See
  [`activation/README.md`](activation/README.md).
- `runs/` — full output of past runs (`overall`, `byCategory`, `items` with every
  rewrite and each judge's reasoning). Take `items[]` from one of these to pin the
  opponent.

## Run it

From a Claude Code session with the Workflow tool available:

```
Workflow({ scriptPath: "evals/harness.js", args: {
  ampSpec: "<contents of skills/amp/SKILL.md>",
  optSpec: "<the opponent skill's full text>",
  testset: <contents of testset.json>
}})
```

`args` may be an object or a JSON string. The script returns `{ overall, byCategory,
items }`; `items[].judges` carries each lens's reasoning for auditing.

### Isolating one side's change (recommended for amp edits)

To attribute a score change to an amp edit rather than judge re-noise, **pin the
opponent**: take `items[]` from a prior run, build
`optCache = { id: {action, rewrite, note}, ... }`, and pass it along with `optSpec`.
The harness reuses those rewrites, regenerates the opponent only for items the
cache lacks, and regenerates amp + re-judges. Judge
re-noise is large: with the opponent pinned, one of its category means moved by
1.00 between runs (0.36 over its 24 pinned prompts), so trust only moves larger than that.

## Cost

Measured on the 36-prompt set with the opponent pinned for 24 items: 156 agents,
about 5.6M subagent tokens, under 4 minutes. A run with both sides fresh uses
180 agents.

## Lessons baked into the test set

- Always include the suppression zone — it is where always-on optimizers lose and
  where a careless amp edit (e.g. an over-broad clarify rule) regresses.
- Re-run after every spec change. An earlier run exposed a clarify rule that over-fired
  on review prompts; only the isolated re-run made it visible.
