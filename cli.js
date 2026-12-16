#!/usr/bin/env node
'use strict';

const { readFileSync } = require('node:fs');
const { estimate, toCSV } = require('./engine.js');

const usage = `Usage: node cli.js [--json | --csv] <plan.json | ->

Read a UTF-8 JSON plan from a file or standard input (-).
The default output is a summary in credits and USD.
  --json  Include per-shot estimates and totals as JSON
  --csv   Export a spreadsheet-ready CSV
  -h, --help  Show this help

Example: node cli.js --csv example.json > estimate.csv`;

function summary(result) {
  return [
    `Final footage: ${result.totalSeconds} seconds`,
    `Renders: ${result.totalRenders}`,
    `Credits required: ${result.totalCredits}`,
    `Estimated cost: $${result.costUsd.toFixed(2)} USD`,
    result.balance < 0
      ? `Credit shortfall: ${-result.balance}`
      : `Credits remaining: ${result.balance}`,
    `Extra packs needed: ${result.packsNeeded}`,
    `Top-up cost: $${result.topUpUsd.toFixed(2)} USD`,
  ].join('\n');
}

function main(args) {
  if (args.length === 1 && ['-h', '--help'].includes(args[0])) return usage;
  const format = ['--json', '--csv'].includes(args[0]) ? args.shift() : 'text';
  const [path] = args;
  if (args.length !== 1 || !path || (path.startsWith('-') && path !== '-')) {
    throw new Error(usage);
  }

  const input = readFileSync(path === '-' ? 0 : path, 'utf8');
  let plan;
  try {
    plan = JSON.parse(input.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Invalid JSON. Check the plan against example.json.');
  }
  if (format === '--csv') return toCSV(plan);
  const result = estimate(plan);
  return format === '--json' ? JSON.stringify(result, null, 2) : summary(result);
}

if (require.main === module) {
  try {
    const output = main(process.argv.slice(2));
    process.stdout.write(output.endsWith('\n') ? output : output + '\n');
  } catch (error) {
    console.error('Framebudget:', error.message);
    process.exitCode = 1;
  }
}
