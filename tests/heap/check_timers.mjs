/*
 * This file checks the timer library (source/time.mjs):
 *  - the handle returned by add_timer() for a periodic timer stays valid after the timer fires;
 *  - a periodic timer can remove itself from its callback;
 *  - one-shot timers fire in the first timeslot that ends at or after their deadline, also when
 *    other timers are removed, and removed timers never fire.
 *
 * Run with a config file argument (e.g. heap.json): importing time.mjs also loads the simulator config.
 */

import process from 'process';
import * as time from '../../source/time.mjs';

const SLOT_SEC = 0.01; /* the default timeslot duration */
const EPSILON = 1e-9;

let num_errors = 0;

function fail(msg)
{
    num_errors += 1;
    if (num_errors <= 10) {
        console.log(msg);
    }
}

function run_until(seconds)
{
    while (time.timeline.seconds < seconds - EPSILON) {
        time.timeline.step();
    }
}

/* periodic timer: the handle can be used to remove it after it has fired */
{
    time.reset_time();
    let num_fired = 0;
    const handle = time.add_timer(1.0, true, null, function() { num_fired += 1; });
    run_until(3.5);
    if (num_fired !== 3) {
        fail(`periodic timer: fired ${num_fired} times by 3.5 s, expected 3`);
    }
    time.remove_timer(handle);
    run_until(10.0);
    if (num_fired !== 3) {
        fail(`periodic timer: fired ${num_fired} times after it was removed, expected 3`);
    }
}

/* periodic timer that removes itself from its callback */
{
    time.reset_time();
    let num_fired = 0;
    const handle = time.add_timer(1.0, true, null, function() {
        num_fired += 1;
        if (num_fired === 2) {
            time.remove_timer(handle);
        }
    });
    run_until(10.0);
    if (num_fired !== 2) {
        fail(`self-removing periodic timer: fired ${num_fired} times, expected 2`);
    }
}

/* one-shot timers with random removals */
{
    time.reset_time();
    let seed = 12345;
    const random = function() {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
    };

    const pending = [];
    let num_fired = 0;
    for (let i = 0; i < 2000; ++i) {
        /* add a few timers, remove some of the pending ones, then advance the time */
        for (let j = 0; j < 3; ++j) {
            const entry = {deadline: time.timeline.seconds + random() * 5.0, is_removed: false};
            entry.timer = time.add_timer(entry.deadline - time.timeline.seconds, false, entry, function(e) {
                num_fired += 1;
                if (e.is_removed) {
                    fail(`one-shot timer: a removed timer fired at ${time.timeline.seconds}`);
                }
                if (time.timeline.seconds < e.deadline - EPSILON || time.timeline.seconds > e.deadline + SLOT_SEC + EPSILON) {
                    fail(`one-shot timer: deadline ${e.deadline.toFixed(4)}, fired at ${time.timeline.seconds.toFixed(4)}`);
                }
                e.timer = null;
            });
            pending.push(entry);
        }
        const k = Math.floor(random() * pending.length);
        if (pending[k].timer && random() < 0.5) {
            time.remove_timer(pending[k].timer);
            pending[k].is_removed = true;
            pending[k].timer = null;
        }
        time.timeline.step();
    }
    run_until(time.timeline.seconds + 10.0);
    const num_expected = pending.filter((e) => !e.is_removed).length;
    if (num_fired !== num_expected) {
        fail(`one-shot timers: ${num_fired} fired, expected ${num_expected}`);
    }
}

if (num_errors) {
    console.log(`timer test failed: ${num_errors} errors`);
    process.exit(1);
}

console.log("timer test passed");
process.exit(0);
