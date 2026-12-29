include ../Makefile.include

all: utils

utils: utils.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	$(NODE) --harmony --experimental-modules check_utils.mjs $<

clean:
