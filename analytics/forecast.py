def persistence(history, steps):
    return [history[-1]] * steps


def seasonal_naive(history, steps, season=24):
    return [history[-season + i % season] for i in range(steps)]


def moving_average(history, steps, window=24):
    recent = history[-window:]
    return [sum(recent) / len(recent)] * steps
