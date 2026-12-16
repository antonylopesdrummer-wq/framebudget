// Framebudget • Shared by the offline page and Node.js. No network or storage.
(function () {
  'use strict';

  function integer(value, field, min, max) {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new RangeError(`${field} must be a whole number from ${min} to ${max}.`);
    }
  }

  function packPriceCents(price) {
    // Dividing back avoids rejecting valid decimals such as 0.29 due to binary rounding.
    if (
      !Number.isFinite(price) ||
      price < 0 ||
      price > 1_000_000 ||
      Math.round(price * 100) / 100 !== price
    ) {
      throw new RangeError(
        'packUsd must be between 0 and 1000000 with at most two decimal places.',
      );
    }
    return BigInt(Math.round(price * 100));
  }

  function dollars(cents) {
    const value = Number(cents) / 100;
    // Even a safe integer can lose a cent when represented as dollars.
    if (
      cents > BigInt(Number.MAX_SAFE_INTEGER) ||
      BigInt(value.toFixed(2).replace('.', '')) !== cents
    ) {
      throw new RangeError(
        'Cost exceeds cent precision. Reduce the pack price or number of renders.',
      );
    }
    return value;
  }

  function estimate(plan) {
    if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
      throw new TypeError('Provide a plan with budget, packCredits, packUsd and shots.');
    }
    const { budget, packCredits } = plan;
    integer(budget, 'budget', 0, 1_000_000_000);
    integer(packCredits, 'packCredits', 1, 1_000_000_000);
    const price = packPriceCents(plan.packUsd);
    if (!Array.isArray(plan.shots) || plan.shots.length < 1 || plan.shots.length > 100) {
      throw new RangeError('Provide an array of 1 to 100 shots.');
    }

    // Multiply before dividing. Round half up only at the final cent of each cost.
    const divisor = BigInt(packCredits);
    const cost = (credits) => dollars((BigInt(credits) * price + divisor / 2n) / divisor);
    let totalCredits = 0;
    let totalRenders = 0;
    let totalSeconds = 0;
    const shots = Array.from(plan.shots, (shot, index) => {
      const label = `Shot ${index + 1}`;
      if (!shot || typeof shot !== 'object' || Array.isArray(shot)) {
        throw new TypeError(`${label} must be an object.`);
      }
      const { name, seconds, versions, attempts, credits } = shot;
      if (typeof name !== 'string' || !name.trim() || Array.from(name).length > 80) {
        throw new RangeError(`${label} name must contain 1 to 80 characters and cannot be blank.`);
      }
      integer(seconds, `${label} seconds`, 1, 3600);
      integer(versions, `${label} versions`, 1, 100);
      integer(attempts, `${label} attempts`, 1, 100);
      integer(credits, `${label} credits`, 0, 100_000);

      const renders = versions * attempts;
      const rowCredits = renders * credits;
      totalCredits += rowCredits;
      totalRenders += renders;
      totalSeconds += seconds * versions; // Rejected takes do not add to delivered footage.
      return { ...shot, renders, totalCredits: rowCredits, costUsd: cost(rowCredits) };
    });

    const balance = budget - totalCredits;
    const packsNeeded = Math.ceil(Math.max(0, -balance) / packCredits);
    return {
      shots,
      totalCredits,
      totalRenders,
      totalSeconds,
      costUsd: cost(totalCredits),
      balance,
      packsNeeded,
      topUpUsd: dollars(BigInt(packsNeeded) * price),
    };
  }

  function csvName(name) {
    // Quoting alone does not stop a spreadsheet from evaluating a formula.
    // Check compatibility forms and invisible prefixes without changing the name.
    const unsafe = /^[\s\p{Cc}\p{Cf}]*[=+\-@\t\r\n]/u.test(name.normalize('NFKC'));
    return `"${unsafe ? "'" : ''}${name.replace(/"/g, '""')}"`;
  }

  function toCSV(plan) {
    const result = estimate(plan);
    const rows = [
      [
        'Shot',
        'Seconds per version',
        'Versions',
        'Attempts per version',
        'Credits per render',
        'Final seconds',
        'Renders',
        'Total credits',
        'Cost (USD)',
      ],
    ];
    for (const shot of result.shots) {
      rows.push([
        csvName(shot.name),
        shot.seconds,
        shot.versions,
        shot.attempts,
        shot.credits,
        shot.seconds * shot.versions,
        shot.renders,
        shot.totalCredits,
        shot.costUsd.toFixed(2),
      ]);
    }
    rows.push([
      'Total',
      '',
      '',
      '',
      '',
      result.totalSeconds,
      result.totalRenders,
      result.totalCredits,
      result.costUsd.toFixed(2),
    ]);
    return rows.map((row) => row.join(',')).join('\r\n') + '\r\n';
  }

  const api = Object.freeze({ estimate, toCSV });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.Framebudget = api;
})();
