# P177 · THE THEME "SYSTEM" AFTER A START WITH NO SCREEN (ANDROID); A PROOF PACKET WITH A WRONG SHAPE IS DROPPED (batch small1)

| Risk | Money / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (item 1) · LOW-MEDIUM (item 2: it stands in the way of each proof of a payment) | no key, seed, signing or sending code | none (no verb, no push, no text) | none | 4 min |

**Look here first:** the case `pitData2` in `Spixi/Network/NetworkProtocol.cs` and `ProofStart.treeAt` in `Spixi/Utils/ProofStart.cs` · the head of `MainActivity.OnCreate`.
No change in Ixian-Core.

## Item 1 · The theme (`MainActivity.OnCreate`, 6 lines)
MAUI reads the theme of the phone when it makes the `Application`, then only in `OnConfigurationChanged` of an activity. A process that a push starts has no activity, so a change in that time was not seen. Now, before `base.OnCreate`:
| Step | What it does |
|---|---|
| `IPlatformApplication.Current?.Application?.ThemeChanged()` | MAUI reads the theme again. The same value: nothing happens. A new one: its event `RequestedThemeChanged`, and our handler in `App.xaml.cs` as always |
| a theme was pushed since the documents were made (`UIHelpers.documentsHaveOldTheme`, small2) → `UIHelpers.reloadAllPages()` | the documents of the pages (the navigation stack, the overlays, the empty right pane) are made again, before the views of this activity load them |
| then `Instance = this` | the handler paints the system bars of `Instance`; this window has no content yet; `setEdgeToEdge()` below paints them |

## Item 2 · The shape of a proof packet
A node answers with `pitData2`: the block, the length, the tree. The look at the shape (a list of transactions, 3 levels, hashes of 44 bytes, every length inside the bytes) stood in `ProofStart` for its own copy. Now it is `ProofStart.treeAt(data)`, called one time in the case `pitData2`:
| Order | What |
|---|---|
| 1 | who sent it (M, H or R), as before |
| 2 | `treeAt`: a packet with a wrong shape is dropped, with one line in the log |
| 3 | `receivedPIT2` of Ixian-Core, with the same bytes as before |
| 4 | `ProofStart.proof`, only with `flagProofStart` ON; it takes the place of the tree from 2 and does not look again |

The look takes no lock and makes no copy. Three rules are new: the proof of a block with no transaction (6 bytes) is a right shape; the length that the packet names is the one of its tree; the leaves stand at the third level exactly. A packet whose first numbers cannot be read is dropped as before, by the caller, with its line `Error parsing network message`.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A good packet of a node is refused, so a payment waits | the shape is what `PrefixInclusionTree.getMinimumTreeTXList(…)` with 44 and 3 writes, the only call in the public node code (`Ixian-DLT` `96b11e1`, `handleGetPIT2`); the relay (`Ixian-S2` `6b4dfe6`) gives the bytes on unchanged | `scripts/pins-small1/run.mjs proof`, real Ixian-Core `097341a`: 3,230 of 3,230 packets, 0 to 5,000 transactions in a block, 0 to all of them asked for, old text ids and new ones, ON and OFF; `scripts/pins-syncfix/sync-run.mjs` over TCP |
| A packet with a wrong shape comes to a reader | step 2 is before both readers and has no switch | pin g1, g2; csh `the_tree_of_a_packet…`, `a_proof_that_has_not_the_shape…`; 18 shapes in `run.mjs proof` |
| Core is given a later node version with another shape | then its proofs are dropped and the log says so; `treeAt` changes together with `PrefixInclusionTree(44, 3)` | the line `Received pit data with a wrong shape from …` |
| The sync gets slower | under 0.1 microseconds for a packet beside 5 to 40 in Core's reader | `run.mjs proof` (TIME); `sync-run.mjs`, 120 s: 3,124 headers a minute at the base, 3,122 now; switch OFF 624 and 749 |
| The theme event comes at a moment when a step of the handler has nothing to work on | the order above | pin t1; `run.mjs theme`: the app's own text over a model of MAUI's `Application`: a start with no screen, a second activity, own choices, an ordinary start |

## Left open
- A second activity in the same process: a page that is modal, a page that is still loading behind another one, and a call that runs are not in `reloadAllPages` (a call must not be loaded again); they get the push only, as before this batch. A page that lies under another one loads its new document one time more when it comes back.
- When all 256 branches of one node of a tree are of one kind, Core writes their number in one byte (0) and cannot read its own packet; such a packet was refused by Core before and is dropped now.
- A theme that changed while the app was in front, then an activity that Android made again: the documents of the pages are made again since small2 (every push of a theme marks them as old). One document too many can be made after a change there and back.

⚠ C# UNCOMPILED here as an app: `MainActivity.cs`, `NetworkProtocol.cs`, `ProofStart.cs`. The new lines of `OnCreate` were compiled against our built `Microsoft.Maui.dll` 10.0.71 for Android; `ProofStart.cs` and the case `pitData2` were compiled and RUN with the real Ixian-Core `097341a`.
