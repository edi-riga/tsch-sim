include ../Makefile.include

all: heap timers

heap: heap.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	$(NODE) --harmony --experimental-modules check_heap.mjs $<

timers: heap.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	$(NODE) --harmony --experimental-modules check_timers.mjs $<

clean:
