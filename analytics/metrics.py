import math


def mae(actual, predicted):
    return sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)


def rmse(actual, predicted):
    return math.sqrt(sum((a - p) ** 2 for a, p in zip(actual, predicted)) / len(actual))


def mape(actual, predicted):
    pairs = [(a, p) for a, p in zip(actual, predicted) if a]
    return 100 * sum(abs((a - p) / a) for a, p in pairs) / len(pairs)
