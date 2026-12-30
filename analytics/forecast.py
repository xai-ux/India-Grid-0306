def persistence(history, steps):
    return [history[-1]] * steps


def seasonal_naive(history, steps, season=24):
    return [history[-season + i % season] for i in range(steps)]
