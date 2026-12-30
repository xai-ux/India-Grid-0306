#pragma once
#include <cmath>
#include <cstddef>
#include <vector>

namespace gridpulse {

inline double mean(const std::vector<double>& v) {
    double sum = 0;
    for (double x : v) sum += x;
    return v.empty() ? 0 : sum / v.size();
}

}  // namespace gridpulse
