include ../Makefile.include

all: duty-cycle

duty-cycle: duty-cycle.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf results
	../../tsch-sim.sh $< > /dev/null
	$(NODE) --harmony --experimental-modules  ../check_stats_value.mjs results/stats.json 1 radio_duty_cycle = 2.026
	$(NODE) --harmony --experimental-modules  ../check_stats_value.mjs results/stats.json 1 radio_duty_cycle_joined = 2.026

clean:
	rm -rf results
