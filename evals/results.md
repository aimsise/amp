# amp vs prompt-optimizer — blind duel results

Blind head-to-head of **amp** vs [`Hashaam101/prompt-optimizer`](https://github.com/Hashaam101/prompt-optimizer)
— an always-on auto prompt optimizer, the closest public twin of amp. Both tools
rewrite every test prompt; a blind 3-lens judge panel (outcome / right-sizing /
intent-fidelity) scores each rewrite as a delta vs the raw prompt (−3..+3), with
tool identity hidden and A/B order counterbalanced. Methodology and how to
reproduce: see `README.md` (harness: `harness.js`, test set: `testset.json`).

Measured 2026-12-20: amp at commit `a559874`, opponent at commit `e86caab`.

## Results

Delta vs running the raw prompt as-is (−3..+3), averaged over the blind panel.

| category | zone | amp | prompt-optimizer |
|---|---|---|---|
| trivial | suppress | +0.00 | −1.00 |
| social | suppress | +0.00 | −0.67 |
| ambiguous | suppress | +1.67 | −1.11 |
| implement | amplify | +1.78 | +0.11 |
| debug | amplify | +2.00 | +0.78 |
| design | amplify | +1.67 | +1.11 |
| research | amplify | +1.89 | +0.56 |
| review | amplify | +1.78 | +0.22 |
| **overall** | | **+1.35** | **+0.00** |

**amp scores higher in every category.** Design is the closest: the opponent
won one of its three prompts, and the gap there is no larger than the judge
noise (see Caveats). The edge is **right-sizing**. The opponent is
always-on — it optimizes *every* prompt with no sense of task size — so in the
suppression zone it over-structures trivial, social, and ambiguous prompts and
goes net-negative (e.g. it turned "convert 72 fahrenheit to celsius" into a
multi-clause specification with a rounding rule and scope exclusions, and
charged ahead on "make it better" by picking a likely target itself).
amp passes trivial and social prompts straight through (0, harmless), asks one
question when no target can be resolved, and spends its targeted words
only in the amplification zone, where they beat the opponent's generic fixed
checklist. Because amp is opt-in, that suppression-zone 0 costs nothing on the
turns it shouldn't touch.

## Verdict

> **Keep amp. Do not adopt the off-the-shelf optimizer.** It scores higher in
> all 8 categories (mean delta +1.35 vs +0.00) and lands exactly where the always-on
> competitor is weakest — the trivial, social, and ambiguous prompts that
> dominate real sessions.

## Caveats (do not overread)

- **LLM-as-judge**: Claude scoring Claude-generated rewrites — self-evaluation bias.
- **Predicted, not executed**: judges estimate result quality; no task was actually run.
- **n = 24, single run per cell.** Judge noise is large: re-judging the
  opponent's identical rewrites in a second run moved its category means by up
  to 0.56 (0.14 overall). Treat smaller differences as noise.
- **Empty repo**: amp's "ground in the source of truth" words had nothing to bind
  to, which *understates* amp on implement/debug/design.
