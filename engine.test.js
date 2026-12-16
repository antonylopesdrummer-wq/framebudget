'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { estimate, toCSV } = require('./engine.js');

const shot = Object.freeze({ name: 'Opening', seconds: 5, versions: 2, attempts: 3, credits: 40 });
const plan = Object.freeze({
  budget: 150,
  packCredits: 100,
  packUsd: 5,
  shots: Object.freeze([shot]),
});
const single = (fields) => ({ ...plan, shots: [{ ...shot, ...fields }] });

test('charge each take once, counting only retained versions in delivered seconds', () => {
  const outro = { name: 'End card', seconds: 10, versions: 1, attempts: 1, credits: 11 };
  assert.deepEqual(estimate({ ...plan, shots: [shot, outro] }), {
    shots: [
      { ...shot, renders: 6, totalCredits: 240, costUsd: 12 },
      { ...outro, renders: 1, totalCredits: 11, costUsd: 0.55 },
    ],
    totalCredits: 251,
    totalRenders: 7,
    totalSeconds: 20,
    costUsd: 12.55,
    balance: -101,
    packsNeeded: 2,
    topUpUsd: 10,
  });
});

test('whole-pack purchases change only when the balance crosses a threshold', () => {
  for (const [budget, packs] of [
    [0, 3],
    [39, 3],
    [40, 2],
    [140, 1],
    [239, 1],
    [240, 0],
    [241, 0],
  ]) {
    const result = estimate({ ...plan, budget });
    assert.equal(result.packsNeeded, packs);
    assert.equal(result.topUpUsd, packs * 5);
    assert.equal(result.balance, budget - 240);
    assert.equal(result.costUsd, 12);
  }
});

test('free renders and free packs are valid', () => {
  assert.equal(estimate(single({ credits: 0 })).balance, 150);
  assert.equal(estimate({ ...plan, packUsd: 0 }).costUsd, 0);
  assert.equal(estimate({ ...plan, packUsd: 0 }).topUpUsd, 0);
});

test('round half up at the row and plan level independently', () => {
  const tiny = { ...shot, credits: 1, attempts: 1, versions: 1 };
  const result = estimate({ ...plan, packCredits: 2, packUsd: 0.29, shots: [tiny, tiny] });
  assert.deepEqual(
    result.shots.map((row) => row.costUsd),
    [0.15, 0.15],
  );
  assert.equal(result.costUsd, 0.29);
});

test('large intermediate products preserve cents or produce an explicit overflow error', () => {
  const large = {
    ...single({ versions: 100, attempts: 100, credits: 99_999 }),
    packUsd: 999_999.99,
    packCredits: 121,
  };
  assert.equal(estimate(large).costUsd.toFixed(2), '8264380082645.45');
  assert.throws(() => estimate({ ...large, packCredits: 1 }), /cent precision/);
});

test('maximum supported shot count and field sizes', () => {
  const max = {
    name: '🎬'.repeat(80),
    seconds: 3600,
    credits: 100_000,
    versions: 100,
    attempts: 100,
  };
  const result = estimate({
    budget: 1e9,
    packCredits: 1e9,
    packUsd: 1e6,
    shots: Array(100).fill(max),
  });
  assert.equal(result.totalCredits, 100_000_000_000);
  assert.equal(result.totalRenders, 1_000_000);
  assert.equal(result.totalSeconds, 36_000_000);
  assert.equal(result.costUsd, 100_000_000);
  assert.equal(result.topUpUsd, 99_000_000);
});

test('reject malformed plans and invalid prices without coercion', () => {
  for (const invalid of [undefined, null, [], false, 'test']) {
    assert.throws(() => estimate(invalid), /plan/);
  }
  for (const shots of [null, {}, [], Array(101).fill(shot), Array(1), [null]]) {
    assert.throws(() => estimate({ ...plan, shots }), /shot/i);
  }
  for (const [field, values] of Object.entries({
    budget: [-1, 1e9 + 1, 2.2, '5'],
    packCredits: [0, 1e9 + 1, 2.2, '5'],
    packUsd: [-1, 1e6 + 1, 0.001, 1.999, '0.29', Infinity, NaN, undefined, null],
  })) {
    for (const value of values) {
      assert.throws(() => estimate({ ...plan, [field]: value }), new RegExp(field));
    }
  }
});

test('shot errors identify the row and field', () => {
  for (const [field, values] of Object.entries({
    name: [1, '', '   ', 'a'.repeat(81)],
    seconds: [0, 3601, 1.5],
    versions: [0, 101, '1'],
    attempts: [0, 101, true],
    credits: [-1, 100001, NaN, null],
  })) {
    for (const value of values) {
      assert.throws(
        () => estimate({ ...plan, shots: [shot, { ...shot, [field]: value }] }),
        new RegExp(`Shot 2 ${field}`),
      );
    }
  }
});

test('CSV quotes names and exports the same totals as the estimator', () => {
  const csv = toCSV(single({ name: 'Água, "céu"\ne sol' }));
  assert.equal(
    csv,
    'Shot,Seconds per version,Versions,Attempts per version,Credits per render,' +
      'Final seconds,Renders,Total credits,Cost (USD)\r\n' +
      '"Água, ""céu""\ne sol",5,2,3,40,10,6,240,12.00\r\n' +
      'Total,,,,,10,6,240,12.00\r\n',
  );
  assert.throws(() => toCSV(single({ credits: '40' })), /credits/);
});

test('spreadsheet formula prefixes are neutralized without changing the input', () => {
  for (const name of [
    '=1+1',
    '+2',
    '-2',
    '@SUM(A1)',
    '  =2',
    '\t=2',
    '\r+1',
    '\n=1',
    '\u200b=1',
    '\ufeff=2',
    '＝1',
    '＋2',
    '＝"a",1',
  ]) {
    const input = single({ name });
    const csv = toCSV(input);
    assert.ok(csv.startsWith(`"'`, csv.indexOf('\r\n') + 2));
    assert.equal(input.shots[0].name, name);
  }
});

test('standalone browser global matches CommonJS without requiring a DOM', () => {
  const context = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('./engine.js'), 'utf8'), context);
  assert.equal(context.Framebudget.toCSV(plan), toCSV(plan));
  assert.equal(context.Framebudget.estimate(plan).balance, -90);
});
