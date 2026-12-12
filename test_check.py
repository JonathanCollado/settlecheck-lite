import unittest
from pathlib import Path
from check import differences, totals


class TestDeposits(unittest.TestCase):
    def test_batch(self):
        a = totals(Path("examples/payouts.csv"), "net")
        b = totals(Path("examples/bank.csv"), "amount")
        self.assertEqual(a["USD", "batch-A"], 10000)
        self.assertEqual([x[2] for x in differences(a, b)], [-500, -5000, 5500])

    def test_missing_zero(self):
        self.assertEqual(list(differences({("USD", "123"): 0}, {})),
                         [("USD", "123", 0, "payout only")])

    def test_currency(self):
        self.assertEqual(len(list(differences({("EUR", "x"): 1}, {("USD", "x"): 1}))), 2)

    def test_skill_script(self):
        bundled = Path("skills/reconcile-payouts/scripts/check.py")
        self.assertEqual(bundled.read_bytes(), Path("check.py").read_bytes())
