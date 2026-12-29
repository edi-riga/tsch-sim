# CLAUDE.md

This file guides Claude Code (claude.ai/code) when it works in this repository.

## What this is

TSCH-Sim: a discrete-time simulator for IEEE 802.15.4 TSCH / 6TiSCH networks, written in plain ES modules (`.mjs`) for Node.js. It has no dependencies: there is no `package.json` and no build step. The web frontend in `web/` is static files that the simulator's built-in `http` server (`source/web.mjs`) serves.

## Commands

```sh
# Run a simulation (arg is a config JSON, or a directory containing config.json)
./tsch-sim.sh examples/star/config.json
./tsch-sim.sh examples/star            # same thing

# Web interface (runs examples/web/config.json, serves http://localhost:2020)
./tsch-sim-web-interface.sh

# Full regression suite (this is what CI runs)
cd tests && make

# One test group / one test
make -C tests/routing
cd tests/tsch && make empty

# Lint (eslint.config.mjs; needs Node 20+ and npm)
npx eslint@10
```

`tsch-sim.sh` runs `node --harmony --experimental-modules source/main.mjs <abs-config-path>`. It `cd`s to the repo root first, and `$NODE_ARGUMENTS` can pass extra Node flags, e.g. `NODE_ARGUMENTS=--inspect`.

### How tests work

There is no unit-test framework. Each `tests/<group>/Makefile` target:
1. runs the simulator on `<test>.json`, a minimal config that usually sets `"RESULTS_DIR": "./results"`, so output lands in `tests/<group>/results/`;
2. checks the output with one of the `tests/check_*.mjs` scripts (PDR thresholds, stat values, log-derived stats, no-join, parallel-run checks), or `grep`s `results/log.txt` for specific log lines.

So **log message text is part of the test contract**: rewording a log string can break a test that greps for it. Check with `grep -r "<text>" tests/` before you change a message. To add a test, add a JSON config (plus an optional `.js` user script) and a Makefile target, and add the target to that group's `all:`.

CI (`.github/workflows/main.yml`) runs the tests on Node 10, so avoid syntax newer than that (e.g. `??`, `?.`, and top-level `await` are unavailable there). The code also keeps an old Node-8-compatible `__dirname` shim (`source/expose.js`).

## Architecture

### Startup and configuration
- `source/config.mjs` reads the config file named by `process.argv[2]` **at import time**. A directory means its `config.json`. A missing, unreadable or invalid config file exits with an error; only with no argument does it fall back to the defaults. It spreads that file over a large `default_config` object and exports the result as a mutable singleton. Every module imports this same `config` object.
- Plugin modules add their own defaults inside their `initialize()` with the pattern `if (!config.hasOwnProperty(key)) config[key] = default`. Look there for Orchestra, 6tisch-min, RPL and link-model settings; they are not in `config.mjs`.
- `NODE_TYPES` entries in a config can override any global key for that node type. The simulator deep-copies `config` per type and gives each `Node` a `node.config`. Node code should read `this.config`, not the global `config`, for per-type settings.
- `source/dirnames.mjs` resolves the results dir: `RESULTS_DIR` relative to the config file, or `results/<datetime>/` by default. Relative `LOG_FILE` and `SIMULATION_SCRIPT_FILE` paths also resolve against the config file's directory.

### Execution (`main.mjs` → `simulator.mjs`)
- `SIMULATION_NUM_RUNS > 1`: `main.mjs` `fork`s child processes of itself (argv: config, run id, results dir). Each child uses seed `SIMULATION_SEED + run_id` and writes `stats_<id>.json` / `log_<id>.txt`. The parent then merges everything into `stats_merged.json`, including `aggregate-stats`.
- `WEB_ENABLED`: `run_interactive()` loops forever and rebuilds the simulation on reset or config change. `web.mjs` takes commands over HTTP (run/pause/reset/config/positions/status). The simulator also writes `source/status.json` as a debug dump; it is generated, so don't commit it.
- `construct_simulation()` resets time and the RNG, picks the scheduler and routing plugins by name, builds the `Network` and nodes from `NODE_TYPES` (or autogenerates them via `generate_network.mjs` for Star/Line/Grid/Mesh), creates links, and loads the optional user script.
- Main loop (`run_simulation`): each iteration is one TSCH timeslot. `time.timeline.step()` advances the ASN and fires due timers, then any user-script callback for that ASN runs, then `network.step()` runs the per-slot MAC/radio processing for all nodes.

### Time (`time.mjs`)
Time is tracked as both an ASN and seconds. `time.add_timer(interval_sec, is_periodic, arg, cb)` puts a timer in a binary heap (`heap.mjs`). Timers fire only at slot boundaries. Slot durations can vary (`timeline.slot_timings`); schedulers set them.

### Core model
- `network.mjs` — the `Network` class: nodes map, links map, protocol handler registry, stats aggregation into the JSON results format (largely compatible with the 6TiSCH simulator's output).
- `node.mjs` (largest file) — the TSCH MAC per node: joining/scanning, EBs, keepalives, desync, slotframes/cells (`slotframe.mjs`), per-neighbor queues (`neighbor.mjs`), Tx/Rx/ACK per subslot, and the energy accounting hooks (`energy_model.mjs`).
- `link_model.mjs` — `create_link()` picks the model named by a connection's `LINK_MODEL`: `Fixed` (base `Link`, the default), `UDGM`, `LogisticLoss` or `PisterHack`. An unknown name falls back to LogisticLoss, or to PisterHack when `EMULATE_6TISCHSIM` is set. `TraceLink`/`TraceManager` replay `.k7` trace files. `collision_analyzer.mjs` handles packet collisions.
- `packet.mjs`, `packet_source.mjs` (periodic and bursty app traffic), `route.mjs` (routing table), `mobility.mjs` (Line, RandomWaypoint), `random.mjs` (seeded RNG; use `random.rng`, never `Math.random`, so runs stay reproducible).

### Plugins
Plugins are plain modules that export `plugin_name`, which is matched against `SCHEDULING_ALGORITHM` / `ROUTING_ALGORITHM`. To add one, import it and add it to the arrays near the top of `simulator.mjs`.
- **Schedulers** (`scheduler_orchestra.mjs`, `scheduler_6tisch_min.mjs`, `scheduler_lf.mjs`) export `initialize`, `node_init`, `on_packet_ready`, `on_tx`, `on_rx`, `on_new_time_source`, `on_child_added`, `on_child_removed`, `add_root`, `on_node_becomes_root`.
- **Routing** (`routing_rpl.mjs` with MRHOF/OF0, `routing_null.mjs`, `routing_lf.mjs`) export `initialize(network)` and `create_node_state(node)`. `create_node_state` returns a per-node object, which becomes `node.routing`.

### User scripts
`SIMULATION_SCRIPT_FILE` points at a JS file that is evaluated as a function body with `state` (from `simulator.mjs`: network, timeline, config, log, scheduler, routing, …) in scope. The script returns an `{asn: callback}` map. See `examples/scripting/script.js` and the `.js` files under `tests/`.

## Conventions
- Each source file starts with the 3-clause BSD license header and a `\file` / `\author` doc comment. Keep this for new files.
- 4-space indentation, `snake_case` names, opening brace on its own line for top-level functions.
- Logging: `log.log(severity, node_or_null, "Topic", msg)`. Topics (`Main`, `TSCH`, `RPL`, `App`, `Link`, `Mobility`, `Node`, …) map to `LOG_LEVELS_DEFAULT`. Modules usually wrap this in a local `mlog()` helper.
- Use `utils.assert(cond, msg)` for invariants.
- Use `===` / `!==`; `x == null` is the only allowed loose comparison (ESLint `eqeqeq`, checked in CI on Node 22).
- `EMULATE_CONTIKI` / `EMULATE_COOJA` / `EMULATE_6TISCHSIM` switch on behaviour copied from those implementations (much of the TSCH/RPL logic is ported from Contiki-NG). Keep those branches intact when refactoring.
- `results/` holds generated output; don't commit it.
