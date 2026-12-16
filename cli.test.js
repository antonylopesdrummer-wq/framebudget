'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { toCSV } = require('./engine.js');
const example = require('./example.json');

function run(args, input = '') {
  return spawnSync(process.execPath, ['cli.js', ...args], {
    cwd: __dirname,
    encoding: 'utf8',
    input,
    timeout: 5000,
  });
}

test('summarizes the included example', () => {
  const { status, stdout, stderr } = run(['example.json']);
  assert.equal(status, 0, stderr);
  assert.match(stdout, /Final footage: 45 seconds/);
  assert.match(stdout, /Renders: 14/);
  assert.match(stdout, /Credits required: 800/);
  assert.match(stdout, /Estimated cost: \$40\.00 USD/);
  assert.match(stdout, /Credits remaining: 200/);
});

test('accepts stdin and outputs machine-readable estimates', () => {
  const input = JSON.stringify({ ...example, budget: 100 });
  const { status, stdout, stderr } = run(['--json', '-'], input);
  assert.equal(status, 0, stderr);
  const result = JSON.parse(stdout);
  assert.equal(result.shots[0].totalCredits, 240);
  assert.equal(result.balance, -700);
  assert.equal(result.packsNeeded, 1);
  assert.equal(result.topUpUsd, 60);
  assert.match(run(['-'], input).stdout, /Credit shortfall: 700/);
});

test('exports the same CSV as the shared engine', () => {
  const { status, stdout, stderr } = run(['--csv', 'example.json']);
  assert.equal(status, 0, stderr);
  assert.equal(stdout.trimEnd(), toCSV(example).trimEnd());
});

test('prints help without a plan and keeps errors off stdout', () => {
  const help = run(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage: node cli\.js/);
  for (const [args, input] of [
    [[], ''],
    [['--csv', '--json', '-'], ''],
    [['missing-plan.json'], ''],
    [['-'], '{'],
    [['--json', '-'], '{}'],
  ]) {
    const result = run(args, input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^Framebudget: /);
  }
});
