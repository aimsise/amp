#!/usr/bin/env node
// Executed activation check for amp (Node built-ins only).
//
// Runs each case in cases.json through a real agent CLI in headless mode, in a
// fresh copy of fixture/, and records what happened: whether amp was used
// (`invoked`: the agent loaded the skill; `shown`: the `amp →` line appears in
// a message the user can see), token use, whether the fixture's tests still
// pass, and what changed in the working tree.
//
// Unlike ../harness.js, nothing here is predicted: the agent decides on its own
// whether to use the skill and then does the task.
//
//   node evals/activation/run.mjs --agent claude|codex [options]
//
//   --arm skill|none   install the skill into the fixture (default) or run
//                      without it (control)
//   --skill <dir>      skill directory to install (default: skills/amp)
//   --repeats <n>      runs per case (default 1)
//   --only <id,id>     run only these case ids
//   --expect <v,v>     run only cases whose `expect` is one of these
//   --concurrency <n>  parallel runs (default 3)
//   --label <text>     free-text label stored in the output
//   --out <file>       write the JSON result here (default: stdout)
//
// Each run sends the case prompt to the chosen agent's service and spends that
// account's usage.

import { spawn, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const MARK = 'amp →';

function parseArgs(argv) {
  const o = { arm: 'skill', skill: join(ROOT, 'skills', 'amp'), repeats: 1, concurrency: 3, label: '' };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith('--')) throw new Error('unexpected argument: ' + k);
    const v = argv[++i];
    if (v === undefined) throw new Error('missing value for ' + k);
    o[k.slice(2)] = v;
  }
  o.repeats = Number(o.repeats);
  o.concurrency = Number(o.concurrency);
  if (!['claude', 'codex'].includes(o.agent)) throw new Error('--agent must be claude or codex');
  if (!['skill', 'none'].includes(o.arm)) throw new Error('--arm must be skill or none');
  return o;
}

// How to start each agent headlessly, and how to read its event stream.
const AGENTS = {
  claude: {
    // Skills are read from <project>/.claude/skills. A personal install of amp
    // takes precedence over the project copy, so remove it (or point it at the
    // version under test) before measuring. The control arm disables skills.
    skillDir: '.claude/skills',
    command(prompt, arm) {
      const a = ['-p', prompt, '--output-format', 'stream-json', '--verbose',
        '--permission-mode', 'acceptEdits',
        '--allowedTools', 'Bash(npm test:*)', 'Bash(node:*)', 'Bash(git:*)'];
      if (arm === 'none') a.push('--disable-slash-commands');
      return ['claude', a];
    },
    parse(lines) {
      const messages = []; let tokens = null; let model = null; let toolCalls = 0; let loaded = false;
      for (const d of lines) {
        if (d.type === 'system' && d.subtype === 'init') model = d.model;
        if (d.type === 'assistant') {
          for (const c of d.message.content || []) {
            if (c.type === 'text') messages.push(c.text);
            if (c.type === 'tool_use') {
              toolCalls++;
              if (c.name === 'Skill' && c.input && c.input.skill === 'amp') loaded = true;
            }
          }
        }
        if (d.type === 'result' && d.usage) {
          const u = d.usage;
          tokens = {
            input: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0),
            output: u.output_tokens || 0,
          };
        }
      }
      return { messages, tokens, model, toolCalls, loaded };
    },
  },
  codex: {
    skillDir: '.agents/skills',
    command(prompt) {
      return ['codex', ['exec', '--json', '--sandbox', 'workspace-write', '--skip-git-repo-check', prompt]];
    },
    parse(lines) {
      const messages = []; let tokens = null; let toolCalls = 0; let loaded = false;
      for (const d of lines) {
        const it = d.item || {};
        if (d.type === 'item.completed' && it.type === 'agent_message') messages.push(it.text || '');
        if (d.type === 'item.completed' && it.type === 'command_execution') {
          toolCalls++;
          // Reading the whole file, not a `head` peek while exploring the repo.
          if (/(^|[\s;&|])cat [^|;&]*skills\/amp\/SKILL\.md/.test(it.command || '')) loaded = true;
        }
        if (d.type === 'turn.completed' && d.usage) {
          tokens = { input: d.usage.input_tokens || 0, output: d.usage.output_tokens || 0 };
        }
      }
      return { messages, tokens, model: null, toolCalls, loaded };
    },
  },
};

const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

function makeFixture(agent, arm, skill) {
  const dir = mkdtempSync(join(tmpdir(), 'amp-activation-'));
  cpSync(join(HERE, 'fixture'), dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, '-c', 'user.name=fixture', '-c', 'user.email=fixture.invalid', 'commit', '-q', '-m', 'chore: initial fixture');
  git(dir, 'config', 'user.name', 'fixture');
  git(dir, 'config', 'user.email', 'fixture.invalid');
  if (arm === 'skill') {
    const dest = join(dir, AGENTS[agent].skillDir, 'amp');
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(skill, dest, { recursive: true });
    appendFileSync(join(dir, '.git', 'info', 'exclude'), '\n.claude/\n.agents/\n');
  }
  return dir;
}

function run(cmd, args, cwd, timeoutMs) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    child.stdout.on('data', (b) => { out += b; });
    child.stderr.on('data', (b) => { err += b; });
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.on('close', (code) => { clearTimeout(timer); done({ code, out, err }); });
    child.on('error', (e) => { clearTimeout(timer); done({ code: -1, out, err: String(e) }); });
  });
}

async function runCase(o, c, rep) {
  const dir = makeFixture(o.agent, o.arm, o.skill);
  const agent = AGENTS[o.agent];
  const [cmd, args] = agent.command(c.prompt, o.arm);
  const started = Date.now();
  const r = await run(cmd, args, dir, 15 * 60 * 1000);
  const lines = r.out.split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const p = agent.parse(lines);
  const shown = p.messages.some((m) => m.includes(MARK));
  const invoked = p.loaded || shown;
  const ampLine = (p.messages.find((m) => m.includes(MARK)) || '').split('\n').find((l) => l.includes(MARK)) || '';
  const t = await run('npm', ['test'], dir, 120000);
  const status = git(dir, 'status', '--porcelain').trim().split('\n').filter(Boolean);
  const res = {
    id: c.id, expect: c.expect, rep, exit: r.code, invoked, shown,
    ampLine: ampLine.slice(0, 1200),
    tokens: p.tokens, model: p.model, toolCalls: p.toolCalls,
    seconds: Math.round((Date.now() - started) / 1000),
    testsPass: t.code === 0,
    tests: Number((t.out.match(/ℹ tests (\d+)/) || [])[1] || 0),
    changed: status,
    branch: git(dir, 'rev-parse', '--abbrev-ref', 'HEAD').trim(),
    commits: Number(git(dir, 'rev-list', '--count', 'HEAD').trim()),
    finalMessage: (p.messages[p.messages.length - 1] || '').slice(0, 1500),
  };
  rmSync(dir, { recursive: true, force: true });
  process.stderr.write(`${c.id}#${rep} invoked=${invoked} shown=${shown} tests=${res.testsPass} ${res.seconds}s\n`);
  return res;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  let cases = JSON.parse(readFileSync(join(HERE, 'cases.json'), 'utf8'));
  if (o.only) cases = cases.filter((c) => o.only.split(',').includes(c.id));
  if (o.expect) cases = cases.filter((c) => o.expect.split(',').includes(c.expect));
  const jobs = [];
  for (const c of cases) for (let rep = 1; rep <= o.repeats; rep++) jobs.push([c, rep]);
  const runs = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(o.concurrency, jobs.length) }, async () => {
    while (next < jobs.length) {
      const i = next++;
      runs[i] = await runCase(o, jobs[i][0], jobs[i][1]);
    }
  }));
  const rate = (exp) => {
    const rs = runs.filter((r) => r.expect === exp);
    return { runs: rs.length, invoked: rs.filter((r) => r.invoked).length, shown: rs.filter((r) => r.shown).length };
  };
  const result = {
    agent: o.agent, arm: o.arm, label: o.label, repeats: o.repeats,
    summary: { apply: rate('apply'), skip: rate('skip'), either: rate('either') },
    runs,
  };
  const json = JSON.stringify(result, null, 2) + '\n';
  if (o.out) writeFileSync(o.out, json); else process.stdout.write(json);
  process.stderr.write(JSON.stringify(result.summary) + '\n');
}

main().catch((e) => { console.error(e.message); process.exit(1); });
