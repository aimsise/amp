# amp vs prompt-optimizer — blind duel results

Blind head-to-head of **amp** vs [`Hashaam101/prompt-optimizer`](https://github.com/Hashaam101/prompt-optimizer)
— an always-on auto prompt optimizer, the closest public twin of amp. Both tools
rewrite every test prompt; a blind 3-lens judge panel (outcome / right-sizing /
intent-fidelity) scores each rewrite as a delta vs the raw prompt (−3..+3), with
tool identity hidden and A/B order counterbalanced. Methodology and how to
reproduce: see `README.md` (harness: `harness.js`, test set: `testset.json`).

Measured 2026-12-20: amp with the lighter word bank (run file
`runs/2026-12-20-pinned-lighter-word-bank.json`), opponent at commit `e86caab`.

## Results

Delta vs running the raw prompt as-is (−3..+3), averaged over the blind panel.

| category | zone | amp | prompt-optimizer |
|---|---|---|---|
| trivial | suppress | +0.00 | −1.00 |
| social | suppress | +0.44 | −0.44 |
| ambiguous | suppress | +1.44 | −0.89 |
| implement | amplify | +1.44 | +0.11 |
| debug | amplify | +2.00 | +0.44 |
| design | amplify | +2.00 | +0.11 |
| research | amplify | +1.89 | +0.89 |
| review | amplify | +1.89 | +0.33 |
| **overall** | | **+1.39** | **−0.06** |

**amp scores higher in every category** (23 of 24 prompts, one tie). The
smallest gaps are in social and research, and they are no larger than the
judge noise (see Caveats). The edge is **right-sizing**. The opponent is
always-on — it optimizes *every* prompt with no sense of task size — so in the
suppression zone it over-structures trivial, social, and ambiguous prompts and
goes net-negative (e.g. it turned "convert 72 fahrenheit to celsius" into a
multi-clause specification with a rounding rule and scope exclusions, and
charged ahead on "make it better" by picking a likely target itself).
amp passes trivial and purely social prompts straight through (0, harmless), asks one
question when no target can be resolved, and spends its targeted words
only in the amplification zone, where they beat the opponent's generic fixed
checklist. amp's description tells the agent to skip those suppression-zone
turns; this eval applies it to them anyway, and it still changes nothing.

## Verdict

> **Keep amp. Do not adopt the off-the-shelf optimizer.** It scores higher in
> all 8 categories (mean delta +1.39 vs −0.06) and lands exactly where the always-on
> competitor is weakest — the trivial, social, and ambiguous prompts that
> dominate real sessions.

## Caveats (do not overread)

- **LLM-as-judge**: Claude scoring Claude-generated rewrites — self-evaluation bias.
- **Predicted, not executed**: judges estimate result quality; no task was actually run.
- **n = 24, single run per cell.** Judge noise is large: across three runs
  that re-judged the opponent's identical rewrites, one of its category means
  moved by 1.00 and its overall mean by up to 0.14. Scores are relative to the
  pairing, so treat category differences below about 1 as noise.
- **Empty repo**: amp's "ground in the source of truth" words had nothing to bind
  to, which *understates* amp on implement/debug/design.
