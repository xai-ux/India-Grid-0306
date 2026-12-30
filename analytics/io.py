import csv


def read_demand(path):
    with open(path, newline="") as f:
        return [float(row["demand"]) for row in csv.DictReader(f)]
