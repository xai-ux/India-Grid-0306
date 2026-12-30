#pragma once
#include <cmath>
#include <cstddef>
#include <vector>
#include "mean.hpp"

namespace gridpulse {

inline double stddev(const std::vector<double>& v) {
    if (v.empty()) return 0;
    const double m = mean(v);
    double total = 0;
    for (double x : v) total += (x - m) * (x - m);
    return std::sqrt(total / v.size());
}

}  // namespace gridpulse
