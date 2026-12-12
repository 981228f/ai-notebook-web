# AI Notebook performance

The original desktop interface rebuilt every row on every keystroke. The web editor keeps a window of visible rows, updates changed text in place and defers word counting while typing long entries. It searches original strings without keeping a second lowercase copy. Only the changed record needs encryption on save.

## Measurements

Chrome 158.0.8127.107 on Linux, 1,240 × 800 viewport, same browser binary for both versions. [Full results](benchmark.json).

| Entries | Median edit, desktop → web | Median search, desktop → web | Rendered rows, desktop → web |
| ---: | ---: | ---: | ---: |
| 100 | 19.1 → 0.1 ms | 2.8 → 1.8 ms | 100 → 11 |
| 1,000 | 174 → 0.2 ms | 22.6 → 4.0 ms | 1,000 → 11 |
| 3,259 | 611.6 → 0.2 ms | 86.8 → 7.5 ms | 3,259 → 11 |

| Full workload measure | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| CPU per edit on the measured thread | 633.18 ms | 0.263 ms | 99.96% |
| CPU per search on the measured thread | 171.307 ms | 7.143 ms | 95.8% |
| Renderer resident memory after search | 558,148 KiB | 398,564 KiB | 28.6% |
| V8 heap after search and garbage collection | 19,473,348 B | 19,274,104 B | 1.0% |
| Serialized library payload | 13,130,827 B | 7,936,159 B | 39.6% |
| Serialized payload rewritten by the first edit | 13,130,827 B | 1,141 B | 99.991% |
| Modeled full web upload vs one edited record | 7,796,022 B | 1,100 B | 99.986% |

The 100× target was exceeded for median edit processing on this workload. Search improved about 11.6× at the largest size. The 99.9% goal was reached for edit CPU and bytes rewritten in this example. **Total CPU, RAM, storage and network traffic have no demonstrated 99.9% reduction.** The old desktop version used no cloud bandwidth.

## What was measured

- The [pinned public prompts.chat dataset](https://github.com/f/awesome-chatgpt-prompts/blob/38fd8a9bf209f16a90cfe988a0e1905a2d0cf110/prompts.csv) contains 3,259 nonempty prompts. Text size in bytes was 1,161 at the median, 16,534 at p95 and 149,235 at maximum. The harness checks the CSV checksum and assigns repeatable IDs, tags and dates. No private telemetry or real credentials were used.
- [The benchmark](../tests/bench.cjs) uses [the original UI hot path](../tests/v1/) and the actual web module. It mounts the first N prompts in isolated browser contexts, warms each operation once, appends one character to the first entry 11 times and runs 10 searches cycling developer, function, business, python and an empty query. It forces layout for each sample. Each timing includes the JavaScript handler and layout. It excludes native bridges, persistence, physical typing, painting, network, startup and unlock. The sub-millisecond results are close to timer resolution. Exact speedup ratios will vary.
- CPU comes from Chrome DevTools threadTicks TaskDuration deltas per operation. Linux renderer RSS sums three renderer processes per test after forced collection. RSS includes shared pages and browser overhead. It is a rough process measure. V8 heap is a separate figure.
- The desktop size is compact UTF-8 JSON plus the 40-byte SecretBox overhead. The browser size is UTF-8 JSON of actual encrypted IndexedDB rows. Neither measures filesystem allocation. A separate real browser run created those records in 1,636 ms and saved one changed entry in about 1 ms. New notebooks still pay the initial encryption cost. The storage test uses a local guest key.
- Upload sizes count encrypted KV write bodies only. They exclude headers, SDK, authentication, listing keys, reads, journaling, deletes, retries and protocol overhead. A full refresh still lists the revision index. The SDK adds 523,805 uncompressed bytes when cloud mode is first used. It is excluded from the initial offline cache. A large edit costs more than this example.

## Iterations and regression checks

[First pass](round1.json) virtualized the list and added a lowercase cache. Edit time fell to 0.3 ms, but post-search JS heap rose to 36.1 MB. [Second pass](round2.json) removed the cache and redundant work. Search improved from 12.3 to 7.1 ms and heap fell to 19.1 MB. The final pass deferred long-entry statistics and hardened local saves during uploads. The same short edit and search finished in 0.2 and 7.5 ms. Further changes on this path were within run-to-run variation.

Run `npm test` as described in the [README](../README.md). The harness downloads the pinned corpus and saves results in work/benchmark.json. CI rejects more than 20 rendered rows, median edit time of 8 ms or more, less than or equal to 100× edit speedup, median search of 100 ms or more, serialized size at least 75% of baseline or either sample write at least 0.1% of its full payload. CPU and memory are reported without hard thresholds because shared runners vary. The test suite also covers responsive editing, offline reopening, prompt filling, account exclusion, backup recovery, authentication popup, simulated cloud conflicts, tampering and late acknowledgments.
