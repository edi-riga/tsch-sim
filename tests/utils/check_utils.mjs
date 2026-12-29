/*
 * This file checks helpers that are easy to get wrong in JavaScript:
 *  - Array.prototype.percentile() sorts numerically and does not change the array;
 *  - the methods added to Array.prototype are not visited by `for ... in`;
 *  - the average success rate of a link with per-channel quality.
 *
 * Run with a config file argument (e.g. utils.json): importing the modules also loads the simulator config.
 */

import process from 'process';
import '../../source/utils.mjs';
import { Link } from '../../source/link_model.mjs';

let num_errors = 0;

function check(condition, msg)
{
    if (!condition) {
        num_errors += 1;
        console.log(msg);
    }
}

/* percentile */
{
    const values = [9, 10, 100, 2];
    check(values.percentile(0) === 2, `percentile(0) of ${values} is ${values.percentile(0)}, expected 2`);
    check(values.percentile(100) === 100, `percentile(100) of ${values} is ${values.percentile(100)}, expected 100`);
    check(values.percentile(50) === 9.5, `percentile(50) of ${values} is ${values.percentile(50)}, expected 9.5`);
    check(values.join(",") === "9,10,100,2", `percentile() changed the array to ${values}`);
    check([].percentile(50) === null, "percentile() of an empty array is not null");
}

/* the added methods are not enumerable */
{
    const keys = [];
    for (const key in [1, 2]) {
        keys.push(key);
    }
    check(keys.join(",") === "0,1", `for ... in over an array visits ${keys}, expected 0,1`);
    check([1, 2, 3].sum() === 6 && [1, 2, 3].avg() === 2 && [1, 2, 3].min() === 1 && [1, 2, 3].max() === 3,
          "sum/avg/min/max give wrong results");
}

/* per-channel link quality */
{
    /* skip the constructor, which needs nodes */
    const link = Object.create(Link.prototype);
    link.link_quality = {"15": 1.0, "20": 0.5};
    check(link.get_average_success_rate() === 0.75, `average success rate of per-channel link is ${link.get_average_success_rate()}, expected 0.75`);
    link.link_quality = 0.3;
    check(link.get_average_success_rate() === 0.3, `average success rate of a link is ${link.get_average_success_rate()}, expected 0.3`);
}

if (num_errors) {
    console.log(`utils test failed: ${num_errors} errors`);
    process.exit(1);
}

console.log("utils test passed");
process.exit(0);
