include ../Makefile.include

all: heap

heap: heap.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	$(NODE) --harmony --experimental-modules check_heap.mjs $<

clean:
