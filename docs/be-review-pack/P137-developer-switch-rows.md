# P137 · SIX DEVELOPER ROWS FOR THE MEDIA AND MEMORY SWITCHES (batch mediagate2; developer surface)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (developer surface: a row stores 0 / 1 in its own switch key, only with Developer mode on; each switch acts at the next start and a stored 0 acts only in dev mode) | none | none new: the EXISTING verb family `ixian:devflash:<name>:<0\|1>` with six new names, and a SECOND argument of the EXISTING push `window.setFlagsDevSafety` (`"a,b,c,d,e,f"`); no verb name, no push name, no `spixi.*` key | none of its own (#1312 rule 1: developer surface); each row is the door of one switch | 3 min |

**Look here first:** `Spixi/Utils/SwitchRowRules.cs` (the one table, the verb map, the positions argument) ·
`Spixi/Pages/Dev/DevPage.Dev.cs:102-107` (the branch, before the catch-all `ixian:devflash:`), `:198-238` (`pushFlagsDev`) ·
`src/shells/dev.html:267-277` (`flagsDevRows`, `SWITCH_ROWS`), `:312`, `:439-446` (`setFlagsDevSafety(v, w)`).

**DECISIONS:** #2318, #2319 (this batch) · rulings #2172 (4), #2174, #2177 (1) (quoted in the prompt; not in the repo) · #2257
(the memlean switch script) · #2287 (the missing input of `mediagate`) · the Session Safety family (P33–P37: the pattern and the
polarity).

## The rows
| Name (`data-flag`, verb name) | Key | Switch | Label (fixed English; each ends with "next start)") |
|---|---|---|---|
| `mediaautoword` | `flagMediaAutoWord` | `MediaAutoFlags.AutoWord` (P134) | "Load pictures word to chats — flagMediaAutoWord (not the voice and paste row; next start)" |
| `mediasettings` | `flagMediaSettingsWord` | `MediaWordFlags.SettingsWord` (P135) | "Settings row shows the Load pictures value of C# — flagMediaSettingsWord (next start)" |
| `mediaresend` | `flagMediaWordResend` | `MediaWordFlags.Resend` (P136) | "Load pictures change re-sent to open chats — flagMediaWordResend (next start)" |
| `memcollect` | `flagMemCollect` | `MemoryFlags.MemCollect` (P129) | "Android: collect memory when the app goes to the background — flagMemCollect (next start)" |
| `cachetrim` | `flagCacheTrim` | `MemoryFlags.CacheTrim` (P130) | "Shared items keep no preview copies; Android: trim caches in the background — flagCacheTrim (next start)" |
| `invskipblock` | `flagInvSkipBlock` | `MemoryFlags.InvSkipBlock` (P131) | "Keep announced blocks above the last accepted height and the network height out of the inventory — flagInvSkipBlock (next start)" |

Polarity: 1 = the switch ON = the new path (the newest family, Session Safety). The OLDER row named `mediagate`
(`ixian:devflash:mediagate`, the switch `MediaInputGate` of P25: the microphone and the clipboard) is a different switch; the
`mediaautoword` label says so.

## The rules
- C# stores a value only with Developer mode on AND a tail of exactly `"0"` / `"1"` (`S16PassRules.parseFlagTail`); then it
  echoes the stored positions with the existing `pushFlagsDev()`. A failure logs the exception TYPE only.
- No earlier branch of `DevPage.onNavigatingDev` takes one of the six verbs (pin `b-cs` c2 checks every literal above it, the base
  class's global handler and the two other devflash tables).
- The positions: the stored value of each key, absent = 1, a read that throws = 1, in the table order.
- The dev shell shows the six rows only after C# sent the second argument; a one-argument push (an older exe), or a second
  argument that is not six digits 0 / 1, shows none of them. A tap sends exactly `ixian:devflash:<name>:<new state>`.

## What it does not do
- It adds no row for any other switch, and it changes no switch's default: absent = ON for all six.
- It is not a door in a store build: since `s1devscreen` (#2531) the rows and their verbs stand in `DevPage.Dev.cs`, whole
  inside `SPIXI_DEV_COEXIST`. In a developer build it is no door without Developer mode: a user who turns Developer mode
  on can store a 0. A stored 0 acts only while Developer mode is on (`S16PassRules.effectiveFlag`) and every switch reads its
  key once per process.

## Recorded, not changed
- A stored 0 survives leaving Developer mode: `ixian:disableDevMode` (`HomePage.xaml.cs:1903-1921`) removes the keys of the
  S16 and perfb1 switches but not these six, so a 0 set here acts again after the next "Developer mode on" and a restart (the
  row then shows it). The Session Safety rows have the same gap. It needs Developer mode both times; a fix belongs in
  `SpixiFlags.leaveDevMode()` (outside this batch's file areas) — a later item.

## The older door
`scripts/pins-memlean/walk-switches.sh` (the `run-as` door of #2257) is KEPT with the head "Debug builds only": Android refuses
`run-as` on the Release walk build (`-c Release -p:SpixiDevCoexist=true`, #2174); the walk uses these rows (#2319).
