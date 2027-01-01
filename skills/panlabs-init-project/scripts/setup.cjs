#!/usr/bin/env node
// Sets up the repositories of a project from the repos.yaml of its principal repository.
//
//   node setup.cjs validate [root]                                    only reads and validates repos.yaml
//   node setup.cjs plan     [root]                                    says what exists and what will be done
//   node setup.cjs wait     [root] [--minutes 30] [--every 15]        waits for the repositories to be born
//   node setup.cjs apply    [root] [--branch agent-setup] [--standards <stack>=<skill> ...]
//   node setup.cjs check    [root] [--all]                            checks the result; --all lists what is right too
//
// It commits only on this machine: it never pushes and never creates a repository on a host. There is no state file:
// every command reads repos.yaml, the disk and the remotes again. The last line printed starts with «setup:».
// Exit codes: 0 fine; 1 something failed; 2 invalid input; 3 done as far as possible, something is still pending.
'use strict';
const path = require('path');
const git = require('./setup-lib/git.cjs');
const { InputError, open, load } = require('./setup-lib/project.cjs');
const { plan, wait } = require('./setup-lib/plan.cjs');
const { apply } = require('./setup-lib/apply.cjs');
const { partsOf } = require('./setup-lib/render.cjs');
const { check } = require('./setup-lib/check.cjs');

const USAGE = 'uso: node setup.cjs <validate|plan|wait|apply|check> [raiz] [wait: --minutes 30 --every 15] [apply: --branch agent-setup --standards <stack>=<skill>] [check: --all]';
const FLAGS = { validate: [], plan: [], wait: ['--minutes', '--every'], apply: ['--branch', '--standards'], check: ['--all'] };
const SWITCHES = new Set(['--all']); // flags that take no value

function parseArgs([command, ...rest]) {
  if (!Object.prototype.hasOwnProperty.call(FLAGS, command)) throw new InputError([command ? `não há o comando «${command}»` : 'falta o comando']);
  const options = { minutes: 30, every: 15, branch: 'agent-setup', standards: new Map() };
  const roots = [];
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (!arg.startsWith('--')) { roots.push(arg); continue; }
    if (!FLAGS[command].includes(arg)) throw new InputError([`o comando ${command} não aceita ${arg}`]);
    if (SWITCHES.has(arg)) { options.all = true; continue; }
    const value = rest[++i];
    if (value === undefined || value.startsWith('--')) throw new InputError([`falta o valor de ${arg}`]);
    if (arg === '--branch') options.branch = value;
    else if (arg === '--standards') {
      // one pair, or several in a row
      for (let pair = value; ; pair = rest[++i]) {
        const found = pair.match(/^([^=]+)=(.+)$/);
        if (!found) throw new InputError([`--standards espera <stack>=<skill>, e recebeu «${pair}»`]);
        options.standards.set(found[1].toLowerCase(), found[2]);
        if (!/^[^-/.][^=]*=./.test(rest[i + 1] || '')) break;
      }
    } else {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0 || (arg === '--every' && number === 0)) throw new InputError([`${arg} espera um número${arg === '--every' ? ' maior que zero' : ''}, e recebeu «${value}»`]);
      options[arg.slice(2)] = number;
    }
  }
  if (roots.length > 1) throw new InputError([`sobrou argumento: ${roots.slice(1).join(' ')}`]);
  return { command, root: path.resolve(roots[0] || '.'), options };
}

function main(argv) {
  const { command, root, options } = parseArgs(argv);
  if (command === 'validate') {
    open(root);
    console.log('repos.yaml: 0 erros');
    return { code: 0, verdict: 'repos.yaml válido.' };
  }
  const project = load(root);
  if (command === 'plan') return plan(project);
  if (command === 'wait') return wait(project, options);
  if (command === 'check') return check(project, options);
  if (git.run(root, ['check-ref-format', '--branch', options.branch]).status !== 0) throw new InputError([`«${options.branch}» não é um nome de branch que o git aceite`]);
  const stacks = new Set(project.config.repos.flatMap((r) => partsOf(r).map((p) => p.stack.toLowerCase())));
  [...options.standards.keys()].filter((s) => !stacks.has(s)).forEach((s) => console.log(`aviso: nenhum repositório usa a stack «${s}» do --standards`));
  return apply(project, options);
}

function finish({ code, verdict }) {
  console.log(`setup: ${verdict}`);
  process.exitCode = code;
}

// `check` answers in four kinds of line, so what stops it is said as one of them.
const mark = process.argv[2] === 'check' ? 'falha     ' : 'erro: ';
const complain = (text) => text.split('\n').forEach((line) => console.log(mark + line));

try {
  finish(main(process.argv.slice(2)));
} catch (e) {
  if (e instanceof InputError) {
    e.errors.forEach(complain);
    if (!process.argv[2] || !Object.prototype.hasOwnProperty.call(FLAGS, process.argv[2])) console.log(USAGE);
    finish({ code: 2, verdict: `entrada inválida (${e.errors.length} erro${e.errors.length === 1 ? '' : 's'}).` });
  } else {
    complain(e instanceof git.Failure ? e.message : e.stack);
    finish({ code: 1, verdict: 'falhou.' });
  }
}
