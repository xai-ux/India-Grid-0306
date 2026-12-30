#pragma once
#include <cmath>
#include <cstddef>
#include <vector>
#include "stddev.hpp"

namespace gridpulse {

inline std::vector<std::size_t> anomalies(const std::vector<double>& v, double limit = 2.0) {
    std::vector<std::size_t> out;
    const double m = mean(v), s = stddev(v);
    for (std::size_t i = 0; s > 0 && i < v.size(); ++i)
        if (std::fabs(v[i] - m) / s > limit) out.push_back(i);
    return out;
}

}  // namespace gridpulse
