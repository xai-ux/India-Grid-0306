#pragma once
#include <cmath>
#include <cstddef>
#include <vector>

namespace gridpulse {

inline std::vector<double> moving_average(const std::vector<double>& v, std::size_t window) {
    std::vector<double> out;
    double sum = 0;
    for (std::size_t i = 0; window && i < v.size(); ++i) {
        sum += v[i];
        if (i >= window) sum -= v[i - window];
        if (i + 1 >= window) out.push_back(sum / window);
    }
    return out;
}

}  // namespace gridpulse
