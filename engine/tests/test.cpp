#include <cassert>
#include <iostream>

#include "gridpulse/anomaly.hpp"
#include "gridpulse/dispatch.hpp"
#include "gridpulse/moving_average.hpp"
#include "gridpulse/ramp.hpp"
#include "gridpulse/smoothing.hpp"

int main() {
    using namespace gridpulse;
    assert(mean({2, 4}) == 3);
    assert(stddev({2, 4}) == 1);
    assert((moving_average({1, 3, 5}, 2) == std::vector<double>{2, 4}));
    assert(exponential_smoothing({2, 4}, 0.5).back() == 3);
    assert(anomalies({1, 1, 1, 1, 1, 1, 1, 1, 1, 50}).size() == 1);
    assert(max_ramp({1, 5, 2}) == 4);
    assert((dispatch({10, 20}, 10, 5, 8) == std::vector<double>{10, 15}));
    std::cout << "all C++ tests passed\n";
}
