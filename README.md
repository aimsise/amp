# amp

`/amp <raw prompt>` — an [Agent Skills](https://agentskills.io/) skill that
rewrites a casually written prompt into a high-quality one by injecting the
**minimal** set of quality-driving words for its task type, then runs it.

The words are the value. amp grounds, scopes, and adds verification **sized to the
task** — and deliberately does *nothing* to trivial or conversational prompts.
It's a prompt rewriter, not a process engine. Agents that pick skills on their
own can also apply it to a task request without the explicit call.

## Install

Via [skills.sh](https://www.skills.sh/):

```bash
npx skills add aimsise/amp
```

Or, for local development, clone the repo and symlink the skill into your
agent's skills directory (the skill lives under `skills/amp/`):

```bash
git clone https://github.com/aimsise/amp ~/src/amp
ln -s ~/src/amp/skills/amp <your-agent-skills-dir>/amp
```

`<your-agent-skills-dir>` is wherever your agent discovers skills, for example
`~/.agents/skills` or `~/.claude/skills`.

## Usage

```
/amp add CSV export to the reports table
```

Invoke it the way your agent invokes a skill explicitly; the prefix (`/` here)
depends on the agent. An agent that selects skills from their descriptions may
also apply amp to a plain task request such as `add CSV export to the reports
table`.

amp classifies the prompt (`trivial | implement | debug | design | research |
review`), splices in the right-sized word set (listed in
[`skills/amp/SKILL.md`](skills/amp/SKILL.md)), and runs it. On an explicit call it first shows
the enriched prompt on one line (`amp → …`); when the agent applied it on its
own, it reports the assumptions it made instead. Trivial and conversational prompts pass
straight through untouched.

## How it works

1. **Classify** the task in one line.
2. **Right-size** — inject the *smallest* set that still grounds, scopes, and
   checks. Heavy orchestration on a small task lowers quality, so it's omitted.
3. **Splice** the words into one enriched prompt (source-of-truth grounding,
   explicit scope, task-specific verification), in the language of the request.
   Limits the request sets ("don't add tests") win over the injected words.
4. **Run** it. An action the request names (commit, push, deploy) is done as
   part of the task; amp confirms first only before an irreversible or
   outward-facing action the request did not ask for.

Right-sizing overrides everything. amp is lean and self-contained
(core tools only; it never calls another skill).

## Why amp — verified, not vibes

In a blind head-to-head against an always-on prompt optimizer, amp **scored
higher in every category** (mean result-quality delta **+1.18 vs −0.34**, judged
blind across three lenses). The reusable harness, test set, and full results live in
[`evals/`](evals/).

The edge is **right-sizing**: always-on optimizers over-structure trivial, social,
and ambiguous prompts and go net-negative there; amp suppresses on those and
amplifies only where it helps. Its description tells the agent to skip trivial
and conversational turns, and if it is applied to one anyway it injects nothing.

## License

[MIT](LICENSE)
