#pragma once
#include <algorithm>
#include <vector>

namespace gridpulse {

// Greedy peak shaving: discharge while load is above the target.
inline std::vector<double> dispatch(std::vector<double> load, double target, double power, double energy) {
    for (double& x : load) {
        const double out = std::max(0.0, std::min({x - target, power, energy}));
        x -= out;
        energy -= out;
    }
    return load;
}

}  // namespace gridpulse
