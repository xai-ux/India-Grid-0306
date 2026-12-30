import argparse

from .backtest import backtest
from .io import read_demand
from .synthetic import generate


def main():
    parser = argparse.ArgumentParser(prog="analytics", description="Compare demand forecasts")
    parser.add_argument("--csv", help="CSV file with a demand column (at least 48 rows)")
    args = parser.parse_args()
    series = read_demand(args.csv) if args.csv else generate()
    if len(series) < 48:
        parser.error("need at least 48 rows")
    for name, scores in backtest(series).items():
        print(name, "  ".join(f"{k}={v:.2f}" for k, v in scores.items()))


if __name__ == "__main__":
    main()
