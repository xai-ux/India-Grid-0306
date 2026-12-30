import unittest

from analytics.backtest import backtest
from analytics.forecast import persistence, seasonal_naive
from analytics.metrics import mae
from analytics.synthetic import generate


class AnalyticsTest(unittest.TestCase):
    def test_mae(self):
        self.assertEqual(mae([1, 3], [2, 2]), 1)

    def test_forecasts(self):
        self.assertEqual(persistence([1, 2], 2), [2, 2])
        self.assertEqual(seasonal_naive([1, 2, 3], 3, season=2), [2, 3, 2])

    def test_backtest_is_repeatable(self):
        self.assertEqual(backtest(generate()), backtest(generate()))


if __name__ == "__main__":
    unittest.main()
