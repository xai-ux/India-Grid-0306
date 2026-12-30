import math
import random


def generate(hours=168, seed=1):
    """Return repeatable synthetic hourly demand."""
    rng = random.Random(seed)
    return [700 + 120 * math.sin(2 * math.pi * (h - 9) / 24) + rng.gauss(0, 12) for h in range(hours)]
