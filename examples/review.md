# Five payout groups, four to review

These are synthetic amounts from the [payout file](payouts.csv) and [bank file](bank.csv). This is the full edition's example output, formatted as a table for GitHub.

| Reference | Currency | Expected | Received | Difference | Status | Payout lines | Bank lines |
|---|---|---:|---:|---:|---|---:|---:|
| batch-A | USD | 100.00 | 100.00 | 0.00 | matched | 2 3 | 2 |
| batch-B | USD | 85.00 | 80.00 | -5.00 | amount mismatch | 4 | 3 |
| batch-C | EUR | 23.50 | 23.50 | 0.00 | multiple deposits | 5 | 4 5 |
| batch-D | USD | 50.00 | 0.00 | -50.00 | payout only | 6 | — |
| batch-E | USD | 0.00 | 55.00 | 55.00 | bank only | — | 6 |

The two USD totals are both 235.00. The unmatched 55.00 deposit offsets a missing 50.00 and a 5.00 shortfall. In EUR, the two bank rows match the expected amount together. Check the split before accepting the group.

**Try it offline.** Download [the sample HTML report](full-report.html) using the raw file button, open it locally and filter by status. The page includes the example data and has no network dependencies.

The free [Lite tool](../README.md) checks differences at the group level. The full edition additionally flags split deposits and produces the HTML report, a CSV of exceptions and a JSON ledger.
