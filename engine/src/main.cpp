#include <fstream>
#include <iostream>

#include "gridpulse/anomaly.hpp"
#include "gridpulse/csv.hpp"
#include "gridpulse/ramp.hpp"

int main(int argc, char** argv) {
    if (argc != 2) {
        std::cerr << "usage: gridpulse <readings.csv>\n";
        return 1;
    }
    std::ifstream file(argv[1]);
    if (!file) {
        std::cerr << "cannot open " << argv[1] << "\n";
        return 1;
    }
    try {
        std::vector<double> net;
        for (const auto& r : gridpulse::read_csv(file)) net.push_back(r.net());
        std::cout << "mean net load: " << gridpulse::mean(net) << "\n"
                  << "max ramp: " << gridpulse::max_ramp(net) << "\n"
                  << "unusual readings: " << gridpulse::anomalies(net).size() << "\n";
    } catch (const std::exception& e) {
        std::cerr << e.what() << "\n";
        return 1;
    }
}
