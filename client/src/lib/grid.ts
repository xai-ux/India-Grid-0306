type Reading = { deviation: number; status: string };

export function averageDeviation(feeders: Reading[]) {
  return feeders.length ? feeders.reduce((sum, f) => sum + f.deviation, 0) / feeders.length : 0;
}

export function countNotStable(feeders: Reading[]) {
  return feeders.filter((f) => f.status !== "Stable").length;
}
