/*
 * This file checks the binary heap used for the simulator's timers (source/heap.mjs).
 * It runs random sequences of insertions and removals and checks that:
 *  - every parent is not larger than its children;
 *  - every element's `heap_position` matches its index;
 *  - every removed element has `heap_position` equal to -1;
 *  - heap_extract_min() returns elements in sorted order.
 *
 * Run with a config file argument (e.g. heap.json): importing heap.mjs also loads the simulator config.
 */

import process from 'process';
import { heap_insert, heap_extract_min, heap_remove_at } from '../../source/heap.mjs';

const NUM_RUNS = 2000;
const NUM_INSERTS = 60;
const NUM_REMOVALS = 20;

function less_than(a, b)
{
    return a.value < b.value;
}

/* deterministic pseudo-random numbers in [0, 1) */
let seed = 12345;
function random()
{
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
}

let num_errors = 0;

function fail(msg)
{
    num_errors += 1;
    if (num_errors <= 10) {
        console.log(msg);
    }
}

function check_heap(heap, context)
{
    for (let i = 0; i < heap.length; ++i) {
        if (heap[i].heap_position !== i) {
            fail(`${context}: element at index ${i} has heap_position=${heap[i].heap_position}`);
        }
        if (i > 0) {
            const parent = Math.trunc((i - 1) / 2);
            if (less_than(heap[i], heap[parent])) {
                fail(`${context}: element at index ${i} is smaller than its parent at index ${parent}`);
            }
        }
    }
}

function check_removed(element, context)
{
    if (element.heap_position !== -1) {
        fail(`${context}: removed element has heap_position=${element.heap_position}`);
    }
}

/* edge case: extract the only element */
{
    const heap = [];
    const e = {value: 1};
    heap_insert(heap, e, less_than);
    const result = heap_extract_min(heap, less_than);
    if (result !== e || heap.length !== 0) {
        fail("extract from one-element heap: wrong result");
    }
    check_removed(e, "extract from one-element heap");
}

/* edge case: remove the last element */
{
    const heap = [];
    for (let v of [1, 2, 3]) {
        heap_insert(heap, {value: v}, less_than);
    }
    const e = heap[heap.length - 1];
    heap_remove_at(heap, heap.length - 1, less_than);
    check_removed(e, "remove last element");
    check_heap(heap, "remove last element");
}

/* edge case: the element moved into the hole is smaller than its new parent */
{
    const heap = [];
    for (let v of [0, 10, 1, 11, 12, 2, 3]) {
        heap_insert(heap, {value: v}, less_than);
    }
    /* removing value 11 (in the left subtree) moves value 3 (from the right subtree) under value 10 */
    const i = heap.findIndex((e) => e.value === 11);
    heap_remove_at(heap, i, less_than);
    check_heap(heap, "remove with sift-up");
}

/* random sequences */
for (let run = 0; run < NUM_RUNS; ++run) {
    const heap = [];
    for (let i = 0; i < NUM_INSERTS; ++i) {
        heap_insert(heap, {value: random()}, less_than);
        check_heap(heap, `run ${run}, after insert`);
    }
    for (let i = 0; i < NUM_REMOVALS; ++i) {
        const index = Math.floor(random() * heap.length);
        const e = heap[index];
        heap_remove_at(heap, index, less_than);
        check_removed(e, `run ${run}, remove at ${index}`);
        check_heap(heap, `run ${run}, after remove at ${index}`);
    }
    let previous = -Infinity;
    while (heap.length) {
        const e = heap_extract_min(heap, less_than);
        check_removed(e, `run ${run}, extract`);
        if (e.value < previous) {
            fail(`run ${run}: extract_min returned ${e.value} after ${previous}`);
        }
        previous = e.value;
        check_heap(heap, `run ${run}, after extract`);
    }
}

if (num_errors) {
    console.log(`heap test failed: ${num_errors} errors`);
    process.exit(1);
}

console.log("heap test passed");
process.exit(0);
