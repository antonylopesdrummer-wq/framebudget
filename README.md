# Framebudget

**Estimate the cost of an AI video before you render it.** Budget for multiple takes, see when you’ll run out of credits, and compare the value of the credits used with the cost of buying another pack.

[Português](README.pt-BR.md) · [Download the project](https://github.com/antonylopesdrummer-wq/framebudget/archive/refs/heads/main.zip) · [Sample plan](example.json) · [MIT license](LICENSE)

## Try it in a browser

1. Download the ZIP, extract it, and open `index.html` in a modern browser. Keep the files in the same folder. The language button switches between English and Brazilian Portuguese.
2. Enter your available credits, the number of credits in a pack, and its price in USD. The example prices are fictional.
3. Add a row for each shot. Enter the **full credit cost of a single generation** at the chosen duration, model, and quality. Check this number again when changing settings. Duration only affects the footage total.
4. Enter how many versions you plan to keep and how many attempts you expect **per version**, including the first. Use the extra-take scenario to see how a revision would affect the budget.
5. Save a JSON file to reopen your plan or export a CSV for a spreadsheet. Edits stay in memory and disappear when you close the tab.

The browser app runs offline without an account, network requests, analytics, or dependencies. It cannot spend credits. Use a separate plan for each credit pool.

## Worked example

| Shot | Seconds | Versions | Attempts per version | Credits per render | Credits used |
| --- | ---: | ---: | ---: | ---: | ---: |
| Opening shot | 5 | 2 | 3 | 40 | 240 |
| Product detail | 10 | 3 | 2 | 80 | 480 |
| Closing shot | 5 | 1 | 2 | 40 | 80 |
| **Total** | | | | | **800** |

This produces 45 seconds of selected footage across six versions and 14 renders. With 1,000 credits available and a $60 pack of 1,200 credits, the plan uses **$40** worth of credits and leaves **200 credits**. No purchase is needed.

One more attempt per version adds 360 credits. The new estimate is **$58**. You’d be short by 160 credits and would need **one $60 pack** if the provider only sells whole packs at that price. Existing credits are valued at the same rate. The planner excludes taxes, discounts, free retries, subscription rules and editing fees.

## Command line

Use Node.js 20 or later from the extracted folder. There is no install step.

```sh
node cli.js example.json
node cli.js --csv example.json > estimate.csv
node cli.js --json - < example.json
node standalone.js > Framebudget.html
node --test
```

The optional `standalone.js` command bundles the app and license into one portable HTML file.

The CLI accepts a file or `-` for standard input. Invalid plans produce an error on standard error and a nonzero exit code. CSV uses English column names and decimal points. A leading apostrophe protects spreadsheet cells that could be interpreted as formulas.

## Use the shared engine

```js
const { estimate, toCSV } = require('./engine.js')
const plan = require('./example.json')
const { totalCredits, balance, packsNeeded } = estimate(plan)
console.log({ totalCredits, balance, packsNeeded })
console.log(toCSV(plan))
```

The same functions are available on `globalThis.Framebudget` after loading `engine.js` in a browser. The estimate includes per-shot renders, credits and costs as well as plan totals. JSON exported from the browser is an input plan. CLI JSON output is a calculated report.

| Input | Meaning | Allowed values |
| --- | --- | --- |
| `budget` | Credits available before rendering | 0–1,000,000,000 |
| `packCredits` | Credits in one pack | 1–1,000,000,000 |
| `packUsd` | Price per pack, USD | 0–1,000,000 with up to two decimals |
| `shots` | Array of shots | 1–100 rows |
| `shots[].name` | Shot label | 1–80 characters, nonblank |
| `shots[].seconds` | Duration of one retained version | 1–3,600 |
| `shots[].versions` | Number of retained versions | 1–100 |
| `shots[].attempts` | Attempts per version, including the first | 1–100 |
| `shots[].credits` | Credit charge per complete generation | 0–100,000 |

Numeric fields use integers except for the pack price. Each row uses `versions × attempts × credits`. The estimated cost is total credits times the pack price divided by the number of credits per pack. Costs round half up to the nearest cent independently at row and plan level. A sum of rounded rows can therefore differ from the plan total. The engine rejects costs outside its cent precision range.

## Contribute

To report an issue, share a small fictional plan, expected totals, and actual totals. Remove client details first. To propose a change, add a focused test and run `node --test`. For interface changes, check both languages, a narrow screen, and a save-and-reopen cycle. Keep the browser and CLI on the same calculation engine.

Released under the [MIT license](LICENSE).
