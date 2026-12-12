# Settlecheck Lite

Find missing bank deposits and payout differences in CSV files. Runs offline with Python 3.10+ and no dependencies.

In the synthetic example, both USD ledgers total $235. One deposit is $5 short, another is missing, and a $55 credit has no matching payout. Comparing totals alone misses all three.

## Try the sample

From the extracted folder, run

```sh
python check.py examples/payouts.csv examples/bank.csv
python -m unittest
```

```text
USD 'batch-B' -5.00 (amount mismatch)
USD 'batch-D' -50.00 (payout only)
USD 'batch-E' +55.00 (bank only)
3 differences across 5 groups
```

## Check your own exports

Use UTF-8 comma-separated files with these headers. Extra columns are fine.

| File | Required headers |
| --- | --- |
| Payouts | reference,currency,net |
| Bank deposits | reference,currency,amount |

Run `python check.py payouts.csv deposits.csv`. Use a period as decimal separator and at most two decimal places. Keep the shared reference intact on both sides, including leading zeroes. Include fees and refunds as negative entries if the net figure does not already reflect them.

The script adds rows by currency and exact trimmed reference. Differences are received minus expected. Equal sums can hide split deposits. The script does not match by date, detect individual duplicate transactions or convert currencies. Keep your own exports outside version control.

## When a deposit arrives in parts

Open [the full edition sample report](examples/full-report.html) locally after downloading. Filter for **multiple deposits** to see why batch C deserves review even though the two payments add up.

[Settlecheck full edition on Payaion](https://payaion.com/d/GxCQkOsfgb6i) costs 12 USDC on Base. It adds a searchable printable report, source line numbers, header mapping, semicolon input, blank reference handling, JSON and CSV exports and a strict exit code for scheduled runs. The timed link expires December 26, 2026 at 01:10 UTC. The paid package has a separate internal-use license.

An [alternative checkout on Speedbot](https://speedbot.dev/products/product_b2a9893f446f46fabf03089a60dd62d1) offers the same files. Choose one checkout only. See the [sample exception table](examples/review.md) before buying.

The Lite Python files are MIT licensed.

## Install as an agent skill

```sh
npx skills add JonathanCollado/settlecheck-lite --skill reconcile-payouts
```

Ask your agent to compare two local CSVs and report exceptions by currency.
The [skill](skills/reconcile-payouts/SKILL.md) includes the same Python
checker. It runs offline. Your agent may still send context to its provider.
Use the standalone command for a fully local workflow.

## Use with an MCP client

Install the [MCP bundle](https://github.com/JonathanCollado/settlecheck-lite/releases/download/v1.1.0/settlecheck-lite.mcpb) in a compatible desktop client or run `node mcp/server.js` as a local stdio server (Node.js 20+). The tool accepts rows directly. It reads no files and makes no network requests. Your AI client may send tool inputs and results to its provider. Use anonymized references.

Call `compare_deposits` with the following example arguments.

```json
{
  "payouts": [
    {"reference":"batch-A","currency":"USD","amount":"110.00"},
    {"reference":"batch-A","currency":"USD","amount":"-10.00"}
  ],
  "bank": [{"reference":"batch-A","currency":"USD","amount":"95.00"}]
}
```

The result shows a difference of `-5.00` with payout rows 1 and 2 and bank row 1. Amounts are strings with at most 14 digits before the decimal and two after it. Each side accepts up to 2,000 rows. If `nextOffset` is non-null, pass it as `offset` with the same arrays to get the next page of up to 50 differences. Equal totals are omitted.

Run `node mcp/test.js` to check the comparison logic. The MCP server and tests are MIT licensed.
