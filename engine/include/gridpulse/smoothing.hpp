#pragma once
#include <cmath>
#include <cstddef>
#include <vector>

namespace gridpulse {

inline std::vector<double> exponential_smoothing(const std::vector<double>& v, double alpha) {
    std::vector<double> out;
    for (double x : v) out.push_back(out.empty() ? x : alpha * x + (1 - alpha) * out.back());
    return out;
}

}  // namespace gridpulse
