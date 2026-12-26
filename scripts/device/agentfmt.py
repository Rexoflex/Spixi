#!/usr/bin/env python3
"""Sends test answers of an agent through your own QuIXI node (WSL, port 8001). It sends chat messages only: no IXI, no
contact change. Use: python3 ~/agentfmt.py <what> <win|phone>    what = report | wide | code | link | signs | grow"""
import base64, json, os, sys, time, urllib.error, urllib.parse, urllib.request
H = os.path.expanduser("~")
API, KEEP = os.environ.get("AGENTWALK_URL", "http://127.0.0.1:8001/"), os.path.expanduser("~/.agentgrow.json")
REPORT = """# Backup report

All **three** jobs finished. One needs you: the photo disk is *almost* full, and ~~nothing~~ little is left.

## What I checked

- Documents: no errors
- Photos
  - 2 files skipped, both open in another program
  - 94% of the disk is in use
- Settings: no change since Monday

1. Read the `list` first
2. Then **clean up**

> The newest 30 backups are never touched.

---

That is all."""
WIDE = """## Sizes

| Job | Files | Size | Time | Errors | Next run |
|---|---:|---|---|---:|---|
| Documents | 1,204 | 3.1 GB | 2 min | 0 | Tonight, 02:00 |
| Photos | 18,930 | 412 GB | 58 min | 2 | Tonight, 02:10 |
| Settings | 86 | 4 MB | 1 s | 0 | Monday, 02:00 |"""
CODE = """Run this on `attic`:

```bash
cd /srv/backup/photos
ls -1t | tail -n 14
du -sh photos-01-05 photos-01-12 photos-01-19 photos-01-26 | sort -h
```

It changes nothing."""
LINK = """A link by label stays as it was written: [the guide](https://example.org/guide). Only the address in it is a link.

A line with no address: **bold**.
A line with an address looks as in every chat: **bold**, see https://example.org/clean_up_

This is a picture sign and must stay text: ![cat](https://example.org/cat.png)"""
SIGNS = """# not a title in a normal chat
**two stars** and *one star* and `code`
- a point
| a | b |
|---|---|
| 1 | 2 |"""
LINES = ["Line %d of a long answer: the job reads a folder, writes a line and goes on.\n\n" % n for n in range(1, 21)]
GROW = ("## The answer that grows\n\n" + "".join(LINES[:8]) + "| Step | State |\n|---|---|\n| Read | done |\n| Copy | done |\n| Check | **running** |\n\n"
        + "```\nstep 1\nstep 2\nstep 3\n```\n\n" + "".join(LINES[8:]) + "**The end.**")


def stop(text):
    print("STOP: " + text)
    sys.exit(1)


def call(method, **params):
    url = API + method + ("?" + urllib.parse.urlencode(params) if params else "")
    try:
        pw = open(H + "/spixi-agent-test/node/.api-password").read().strip()
        req = urllib.request.Request(url, headers={"Authorization": "Basic " + base64.b64encode(("hermes:" + pw).encode()).decode()})
        with urllib.request.urlopen(req, timeout=20) as r:
            got = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        stop("the node answers with the error %d for %s" % (e.code, method))
    except Exception as e:
        stop("the node does not answer (%s). Is it running in window 1?" % type(e).__name__)
    if got.get("error"):
        stop("the node says: " + str(got["error"].get("message")))
    return got.get("result")


def address(who):
    try:
        return open(H + "/agentwalk-" + who + ".txt").read().strip()   # kept by agentwalk.py accept
    except FileNotFoundError:
        pass
    try:
        with open(KEEP) as f:
            kept = json.load(f)
    except Exception:
        kept = {}
    known = [str((c.get("walletAddress") or {}).get("base58Address") or "") for c in call("contacts") or []]
    if kept.get(who) in known:
        return kept[who]
    name = "Spixi on Windows" if who == "win" else "the phone"
    tail = input("Account > My address in %s. Type its last 6 characters: " % name).strip()
    hits = [a for a in known if len(tail) == 6 and a.endswith(tail)]
    if len(hits) != 1:
        stop("no contact of the agent ends with these 6 characters (or more than one). Run the line again.")
    kept[who] = hits[0]
    with open(KEEP, "w") as f:
        json.dump(kept, f)
    return hits[0]


def grow(to):
    # the first half comes as added parts, the second half as a new text each time: both ways that an agent can use
    size, half = 60, len(GROW) // 2
    first = call("sendChatStreamMessage", address=to, channel=0, message=GROW[:size], sequence=0, isStream="true")
    mid = (first or {}).get("id")
    if not mid:
        stop("the node gave no message id. Put this line in the note: " + json.dumps(first)[:200])
    at, n = size, 0
    while at < len(GROW):
        time.sleep(0.8)
        n += 1
        nxt = min(at + size, len(GROW))
        part = {"message": GROW[at:nxt], "isStream": "true"} if at < half else {"message": GROW[:nxt], "isStream": "false"}
        call("sendChatStreamMessage", address=to, channel=0, messageId=mid, sequence=n, **part)
        at = nxt
        print("\rpart %d of %d " % (n, -(-(len(GROW) - size) // size)), end="", flush=True)
    print()


def main():
    texts = {"report": REPORT, "wide": WIDE, "code": CODE, "link": LINK, "signs": SIGNS}
    if len(sys.argv) != 3 or sys.argv[1] not in list(texts) + ["grow"] or sys.argv[2] not in ("win", "phone"):
        stop("write one of: report wide code link signs grow, and then win or phone")
    what, who = sys.argv[1:]
    to = address(who)
    if what == "grow":
        grow(to)
    else:
        call("sendChatMessage", address=to, channel=0, message=texts[what])
    print("SENT %s to %s" % (what, who))


main()
