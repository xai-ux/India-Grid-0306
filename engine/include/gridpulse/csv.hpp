#pragma once
#include <istream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>
#include "reading.hpp"

namespace gridpulse {

// Expects rows of hour,demand,solar,wind after a header line.
inline std::vector<Reading> read_csv(std::istream& in) {
    std::vector<Reading> rows;
    std::string line;
    std::getline(in, line);
    while (std::getline(in, line)) {
        std::istringstream row(line);
        Reading r{};
        char c1, c2, c3;
        if (!(row >> r.hour >> c1 >> r.demand >> c2 >> r.solar >> c3 >> r.wind))
            throw std::runtime_error("bad CSV row: " + line);
        rows.push_back(r);
    }
    return rows;
}

}  // namespace gridpulse
