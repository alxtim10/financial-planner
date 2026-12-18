import sys
from pathlib import Path
import unittest

# Tambahkan direktori ml-service agar `from app...` selalu terselesaikan.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.markowitz import optimize_portfolio
from app.nlp_expense import parse_indonesian_expenses


class TestMarkowitzOptimizer(unittest.TestCase):
    def test_weights_sum_to_100_and_valid_metrics(self):
        for profile in ("Konservatif", "Moderat", "Agresif"):
            res = optimize_portfolio(profile, 60)
            total = sum(s["percentage"] for s in res["composition"])
            self.assertEqual(total, 100)
            self.assertGreater(res["expectedReturn"], 0.04)
            self.assertGreater(res["volatility"], 0.0)
            self.assertGreater(len(res["efficientFrontier"]), 0)

    def test_agresif_higher_expected_return_than_konservatif(self):
        cons = optimize_portfolio("Konservatif", 72)
        aggr = optimize_portfolio("Agresif", 72)
        self.assertGreaterEqual(aggr["expectedReturn"], cons["expectedReturn"])

    def test_short_horizon_constrains_to_liquid_assets(self):
        res = optimize_portfolio("Agresif", 12)
        instruments = {s["instrument"] for s in res["composition"]}
        self.assertTrue(instruments.issubset({"RDPU", "Deposito/SBN"}))


class TestIndonesianNlpExpense(unittest.TestCase):
    def test_parses_salary_installment_annual_tax_and_savings(self):
        text = (
            "gaji 15jt, cicilan KPR 4.2jt, makan 2.5jt, "
            "pajak motor 600rb/tahun, tabungan saat ini 30jt"
        )
        res = parse_indonesian_expenses(text)
        self.assertEqual(res["suggestedIncome"], 15_000_000)
        # 4.2jt + 2.5jt + (600rb / 12 = 50rb) = 6.750.000
        self.assertEqual(res["suggestedExpense"], 6_750_000)
        self.assertEqual(res["suggestedSavings"], 30_000_000)
        self.assertEqual(len(res["items"]), 5)


if __name__ == "__main__":
    unittest.main()
