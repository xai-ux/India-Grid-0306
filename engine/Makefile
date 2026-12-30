CXXFLAGS = -std=c++17 -Wall -Wextra -Iinclude

build/gridpulse: src/main.cpp include/gridpulse/*.hpp
	mkdir -p build
	$(CXX) $(CXXFLAGS) $< -o $@

test: tests/test.cpp include/gridpulse/*.hpp
	mkdir -p build
	$(CXX) $(CXXFLAGS) $< -o build/test && ./build/test

.PHONY: test
