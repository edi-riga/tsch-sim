include ../Makefile.include

all: fragmentation fragmentation-queue-drops no-fragmentation

fragmentation: fragmentation.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf results
	../../tsch-sim.sh $< > /dev/null
	grep "id=2" results/log.txt | grep "packet reassembly started, seqnum=1 from=3"
	grep "id=2" results/log.txt | grep "packet reassembly completed, seqnum=1 from=3"
	grep "id=1" results/log.txt | grep "packet reassembly started, seqnum=1 from=2"
	grep "id=1" results/log.txt | grep "packet reassembly completed, seqnum=1 from=2"
	$(NODE) --harmony --experimental-modules  ../check_pdr.mjs results/stats.json 100

fragmentation-queue-drops: fragmentation-queue-drops.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf results
	../../tsch-sim.sh $< > /dev/null
	# fragments of one packet are dropped, but the packet is counted as lost only once
	grep "id=2" results/log.txt | grep "queue full" > /dev/null
	$(NODE) --harmony --experimental-modules  ../check_loss_accounting.mjs results/stats.json
	# local queue drops do not make node 2 leave its parent
	$(NODE) --harmony --experimental-modules  ../check_stats_value.mjs results/stats.json 2 routing_num_parent_changes = 1

no-fragmentation: no-fragmentation.json
	@echo "\nTest group '$(shell basename `pwd`)', test target '$@'..."
	@rm -rf results
	../../tsch-sim.sh $< > /dev/null
	grep "id=2" results/log.txt | grep "dropping app packet seqnum=1 for=1 to=1: too big"
	grep "id=3" results/log.txt | grep "dropping app packet seqnum=1 for=1 to=2: too big"

clean:
	rm -rf results
