/*
 * This file checks that each application packet is counted at most once:
 * for every node, the packets received at the destination plus the packets counted as lost
 * must not exceed the packets generated. (Packets still queued at the end are neither.)
 */

import fs from 'fs';
import process from 'process';

const RUN_ID = "0";

if (process.argv.length < 3) {
    console.log("results file not supplied");
    process.exit(1);
}

const filedata = fs.readFileSync(process.argv[2]);
const state = JSON.parse(filedata);
const run_state = state[RUN_ID];

for (let key in run_state) {
    if (key === "global-stats") continue;

    const s = run_state[key];
    if (s.app_num_endpoint_rx + s.app_num_lost > s.app_num_tx) {
        console.log(`Node ${key}: received=${s.app_num_endpoint_rx} + lost=${s.app_num_lost} > generated=${s.app_num_tx}`);
        process.exit(1);
    }
}

/* success */
process.exit(0);
