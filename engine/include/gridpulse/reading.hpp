#pragma once

namespace gridpulse {

struct Reading {
    int hour;
    double demand;
    double solar;
    double wind;
    double net() const { return demand - solar - wind; }
};

}  // namespace gridpulse
