# amp vs prompt-optimizer — blind duel results

Blind head-to-head of **amp** vs [`Hashaam101/prompt-optimizer`](https://github.com/Hashaam101/prompt-optimizer)
— an always-on auto prompt optimizer, the closest public twin of amp. Both tools
rewrite every test prompt; a blind 3-lens judge panel (outcome / right-sizing /
intent-fidelity) scores each rewrite as a delta vs the raw prompt (−3..+3), with
tool identity hidden and A/B order counterbalanced. Methodology and how to
reproduce: see `README.md` (harness: `harness.js`, test set: `testset.json`).

Measured 2026-12-20 on the 36-prompt test set (run file
`runs/2026-12-20-pinned-36-prompts.json`), opponent at commit `e86caab`. The
opponent's rewrites for the 24 original prompts are reused from the previous
run; its rewrites for the 12 new prompts are fresh. amp's text was the
one in this repository except for step 5 (when to show the `amp →` line),
which was changed afterwards and is not part of the rewrite the judges score.

## Results

Delta vs running the raw prompt as-is (−3..+3), averaged over the blind panel.

| category | zone | amp | prompt-optimizer |
|---|---|---|---|
| trivial | suppress | +0.00 | −1.22 |
| social | suppress | +0.00 | −1.00 |
| ambiguous | suppress | +1.22 | −1.33 |
| followup | suppress | +0.00 | −1.33 |
| detailed | suppress | +0.00 | −0.22 |
| implement | amplify | +2.00 | −0.44 |
| debug | amplify | +2.00 | +0.22 |
| design | amplify | +2.00 | +0.00 |
| research | amplify | +1.89 | +0.44 |
| review | amplify | +1.78 | +0.00 |
| named-action | amplify | +1.33 | +0.33 |
| non-english | amplify | +1.89 | +0.44 |
| **overall** | | **+1.18** | **−0.34** |

**amp scores higher in every category** (34 of 36 prompts, one tie, one loss).
The gap in detailed is no larger than the judge noise (see Caveats), and the
one loss is there: the opponent's rewrite of an already detailed research
prompt was judged a small improvement, where amp left it alone. The edge is **right-sizing**. The opponent is
always-on — it optimizes *every* prompt with no sense of task size — so in the
suppression zone it over-structures trivial, social, and ambiguous prompts and
goes net-negative (e.g. it turned "convert 72 fahrenheit to celsius" into a
multi-clause specification with a rounding rule and scope exclusions, and
charged ahead on "make it better" by picking a likely target itself).
amp passes trivial, social, follow-up, and already detailed prompts straight through (0, harmless), asks one
question when no target can be resolved, and spends its targeted words
only in the amplification zone, where they beat the opponent's generic fixed
checklist. amp's description tells the agent to skip those suppression-zone
turns; this eval applies it to them anyway, and it still changes nothing.

## Verdict

> **Keep amp. Do not adopt the off-the-shelf optimizer.** It scores higher in
> all 12 categories (mean delta +1.18 vs −0.34) and lands exactly where the always-on
> competitor is weakest — the trivial, social, and ambiguous prompts that
> dominate real sessions.

## Caveats (do not overread)

- **LLM-as-judge**: Claude scoring Claude-generated rewrites — self-evaluation bias.
- **Predicted, not executed**: judges estimate result quality; no task was actually run.
  The executed check in `activation/` found no difference in the result on its
  small fixture tasks, with or without amp.
- **n = 36, single run per cell.** Judge noise is large: across four runs
  that re-judged the opponent's identical rewrites, one of its category means
  moved by 1.00 and its mean over those 24 prompts by up to 0.36. Scores are
  relative to the pairing, so treat category differences below about 1 as noise.
- **Empty repo**: amp's "ground in the source of truth" words had nothing to bind
  to, which *understates* amp on implement/debug/design.
