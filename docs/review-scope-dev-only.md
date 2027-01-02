# Review scope: the dev-only C# files

A file here is compiled only into a developer build. The full-code review of a store build lists these files and does not read them; the review of a developer build reads them.

## What "dev-only" means

Every store-compiled code line of the file is a directive line. The store flag of `scripts/size-lib.mjs` (`classifyCs`) decides this: a store build has `DEBUG`, `SPIXI_DEV_COEXIST` and `SPIXI_CSH` false, every other symbol unknown. A store package is a build made with `-c Release -p:SpixiStoreRelease=true` whose build log shows `Spixi store-release gate: passed` (freeze-checklist row O-35): that gate (`SpixiStoreReleaseGate` in `Spixi/Spixi.csproj`) refuses `SpixiDevCoexist=true` and `SPIXI_DEV_COEXIST` in DefineConstants, so the fence is closed in such a package. A build made WITHOUT that flag has no gate: a Release build with `SpixiDevCoexist=true` from a `-p:` or an environment variable, or with `SPIXI_DEV_COEXIST` added to DefineConstants (for example by a local `.user` file), opens the fence; it is not a store package.

Scope: every `Spixi/**/*.cs` file that `isAppCs` of the lib accepts (it leaves out the vendored `RocksDbSharp` folder), outside the project-level `Spixi/bin` and `Spixi/obj`. A file counts as listed when it holds at least one code line, `parseErrors` is 0, `suspect` is empty, and no store-true code line is anything but a directive line.

## The files

| File | Code lines | Store lines | What it is |
|---|---|---|---|
| `Spixi/Pages/Dev/DevPage.Dev.cs` | 216 | 4 | The switch verbs, the probe verbs and their pushes of the Developer screen (the page file keeps the log and Send log). |
| `Spixi/Utils/ColdStartRules.cs` | 124 | 2 | The pure half of the developer cold-start marks (`[P1] cold <token> t=<ms>`). |
| `Spixi/Utils/DevLogTail.cs` | 118 | 4 | Mirrors Core's `ixian.log` file to logcat on Android developer builds. |
| `Spixi/Utils/MemProbe.cs` | 54 | 4 | The memory readings of the adb script: the `memtag` intent extra logs one `[P1] mem` line. |
| `Spixi/Utils/MemoryFlagsLine.cs` | 7 | 2 | The developer-build state line of the three memory switches of `memlean` (`[P1] flags memlean …`); added by merge train 4 (the file came with `memlean`, the list with `s1devfiles`). |
| `Spixi/Utils/PerfB1ExtraRules.cs` | 69 | 2 | Parses the `perfb1flags` launch-intent extra that sets the four batch-1a switches. |
| `Spixi/Utils/SDevSeed.cs` | 690 | 2 | The seed harness: deterministic contacts with history written through the real message store. |
| `Spixi/Utils/SDevSeedGuard.cs` | 64 | 2 | The one-request-at-a-time gate of the seed harness. |
| `Spixi/Utils/SDevSeedPlan.cs` | 874 | 2 | The pure half of the dev seed: message plan and the deterministic PNG. |

## Proof and upkeep

| Item | Rule |
|---|---|
| Command | `node scripts/run-pins.mjs pins-s1devfiles/b-devonly` |
| What it checks | The list above equals the tree's dev-only set (both directions), and each row's code and store numbers equal the measured ones. |
| When it turns red | A file gains a store-compiled code line, a new file is fenced whole, or a row's numbers drift. Update this table from the pin's message, then re-run. |
| Regenerated | After the stage-1 rename track (it renames `PerfB1ExtraRules`), the list is regenerated. |

## What the review does with the list

| Review | Dev-only files |
|---|---|
| Store build review | Listed, not read. |
| Developer build review | Read. |

`Spixi/Utils/PushFetchProbe.cs`, `Spixi/Meta/SLockDiag.cs` and `Spixi/Utils/P1Perf.cs` are NOT on this list: their member heads compile in a store build (the bodies are fenced), so the store review reads their heads. The pin of the two probe files: `pins-s1devfiles/a-stubs` (`P1Perf.cs` has its own pins).

## Decisions

| Number | What it rules here |
|---|---|
| #1963 (1) | The stage-1 scenario: the order of D6 (steps 1, 2, 3, 5 before the handoff). |
| #1844 (7) | Our additions stay out of store builds: they are compiled only into developer builds. |
| Q2 (a) of the endgame plan, ruling #1979 (quoted in DECISIONS #2230) | No move: the dev-only files stay where they are (`Spixi/Utils/`); the review brief and the BE pack list them by this table. |
