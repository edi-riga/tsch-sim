include ../Makefile.include

# Each failing case must exit with an error, print a clear message, and not start a simulation.

all: directory directory-without-config missing-file bad-json not-object string-ids link-quality-override

directory: dir/config.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf dir/results
	../../tsch-sim.sh dir > out.txt
	grep "Loading configuration file .*dir/config.json" out.txt > /dev/null
	test -f dir/results/stats.json

directory-without-config:
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf empty-dir && mkdir empty-dir
	! ../../tsch-sim.sh empty-dir > out.txt
	grep "is a directory and does not contain a \"config.json\" file" out.txt > /dev/null
	../invert_grep.sh "initializing" out.txt > /dev/null

missing-file:
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	! ../../tsch-sim.sh does-not-exist.json > out.txt
	grep "configuration file .*does-not-exist.json\" does not exist" out.txt > /dev/null
	../invert_grep.sh "initializing" out.txt > /dev/null

bad-json: bad-json.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	! ../../tsch-sim.sh $< > out.txt
	grep "failed to parse configuration file" out.txt > /dev/null
	grep "Parse error on line 2" out.txt > /dev/null
	../invert_grep.sh "initializing" out.txt > /dev/null

not-object: not-object.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	! ../../tsch-sim.sh $< > out.txt
	grep "must contain a JSON object" out.txt > /dev/null
	../invert_grep.sh "initializing" out.txt > /dev/null

# node IDs written as strings are rejected with a hint
string-ids: string-ids.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf results
	../../tsch-sim.sh $< > /dev/null
	grep "position specified for unknown node ID=2 (node IDs must be numbers: write 2 without quotes)" results/log.txt > /dev/null
	grep "invalid to node ID \"1\" (node IDs must be numbers" results/log.txt > /dev/null
	grep "ignoring connection from node 1: no such node (node IDs must be numbers" results/log.txt > /dev/null
	grep "ignoring connection to node 1: no such node (node IDs must be numbers" results/log.txt > /dev/null

# LINK_QUALITY overrides LINK_MODEL with a warning, once per connection
link-quality-override: link-quality-override.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf results
	../../tsch-sim.sh $< > /dev/null
	test `grep -c "LINK_QUALITY is set, so the Fixed link model is used instead of UDGM" results/log.txt` -eq 1

clean:
	rm -rf dir/results empty-dir out.txt results
