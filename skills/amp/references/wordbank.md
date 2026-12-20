# amp word bank

The quality-driving words to inject per task type. These are concise
instructions, not decoration. Inject the smallest set that fits; right-sizing
(see SKILL.md) overrides this list.

## implement / debug

- ground: "read `<SoT>` first"
- scope: "scope: `<X>` only — leave the rest unchanged"
- verify: name a task-specific check, e.g. "run `<test-cmd>`; add a test that
  fails without the change" — omit if there is no suite, and prefer a concrete
  check over the template when one fits better
- confirm: only when the work would need an irreversible or outward-facing
  action that the request did not ask for: "confirm before `<action>`"
- large or risky tasks only: "independently re-check the result before
  reporting"

## design

- "ground in `<SoT>`; if no in-repo SoT exists, state assumptions"
- "compare the realistic options and recommend one, with trade-offs"
- large or high-stakes designs only: "generate N independent proposals from
  different angles → judge them adversarially → synthesize the winner"
- "do not implement"
- only when the request names an output: "write to `<out>`"

## research

- "cite sources", "flag uncertain claims"
- "check each claim the conclusion rests on against a source"
- broad questions only: "search from several angles"
- only when the request names an output: "save to `<out>`"

## review

- "review across the dimensions this task warrants"
- "verify each finding before reporting it"
- "report only unless asked to fix"

## trivial

Inject nothing. Answer directly.
