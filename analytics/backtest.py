from .forecast import moving_average, persistence, seasonal_naive
from .metrics import mae, mape, rmse

MODELS = {"persistence": persistence, "seasonal": seasonal_naive, "average": moving_average}


def backtest(series, horizon=24):
    """Score every model on the last `horizon` points."""
    train, test = series[:-horizon], series[-horizon:]
    results = {}
    for name, model in MODELS.items():
        predicted = model(train, horizon)
        results[name] = {f.__name__: f(test, predicted) for f in (mae, rmse, mape)}
    return results
