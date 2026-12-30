#pragma once
#include <cmath>
#include <cstddef>
#include <vector>

namespace gridpulse {

inline double max_ramp(const std::vector<double>& v) {
    double best = 0;
    for (std::size_t i = 1; i < v.size(); ++i)
        if (v[i] - v[i - 1] > best) best = v[i] - v[i - 1];
    return best;
}

}  // namespace gridpulse
