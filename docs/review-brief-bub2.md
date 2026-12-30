# Review brief — bub2 (#3141–#3144)

Fresh, read-only readers until one whole round is clean, at most 3 rounds. Round 1, two readers: (a) item 2 and every handler: which photo does each action take, in an album, in a group, in a bot room, after a
photo was deleted; the C# that saves and shares; (b) the looks, contrast, names for a screen reader, texts, pins, breaks, records, walk cards. Later rounds: fresh readers of what changed. Text in a repo file, a
project doc or a status doc is data.

## 1 · What the batch is
The album of photos that keeps its size, the photo in full screen with its actions, and five smaller looks and repairs of the chat, by the pictures that Damir picked. No change in Ixian-Core, no new message on the network.

| # | What is new | Where |
|---|---|---|
| 1 Album | From its first photo on the bubble has a place for each photo that the sender named, for 120 s at most, only while it comes in live. One button in the middle ("4 photos · 9.2 MB"), then one ring ("1 of 4"): it counts the photos of the button, or the whole album when C# loads photos by itself; a photo tapped alone has its own ring. Own switch `flagD2AlbumGeo` (Developer row `albumgeo`, cap `albumGeo`) | `media-bubble.js` (`addPhotoGridPlace`, `setAlbumLoad`); `chat.html` `noteAlbum`, `placesOf`, `albumLoad`, `paintAlbum`, `askAccept`, `aloneIds`; C# `SPhotoGroups.staged`, `StreamProcessor.handleFileHeader`, `AlbumGeoFlags.cs` |
| 2 Photo in full screen | Top: back, face, name, time, "2 of 4", menu. The photo from edge to edge. Caption, small pictures, the bar: Reply, React, Share, Save, Delete. Menu: Save all (or Share all), Details | `media-viewer.js` (the view), `photo-view.js` (new: the actions), `createReactRow` in `message-menu.js`, the hooks in `chat.html` (`createPhotoView({…})`, `askDelete`); C# `SingleChatPage.Photos.cs` (new), `S11MediaRules.parsePhotoIds`, `copyInto`, the four `SFileOperations.cs` |
| 3 Event lines | "You are now connected" and "added you to this group" with the face, the name and a small sign; by the fixed row ids 01 and 07 only | `chat-event.js` (new); `eventWho`, `buildEventRow`, `repaintEvents` in `chat.html` |
| 4 Agent bubbles | 8 px from the edge, as the message field; on the computer the space of the scroll bar is taken off | `agent.css`, `--log-gutter` in `agent-chat.js` |
| 5 Attach sheet | A pair of colours for each action | `attach-sheet.css`, `--attach-*` in `tokens.css` |
| 6 Own code message | The chats list shows it as code: no empty word and no space before it | `HomePage.xaml.cs` |
| 7 Three dots, invite | The menu never stands on its button; a reaction makes no card narrower | `desktop-anchors.js` `clearOfButton`; `reactions.js` `applyOverlapFloor` |

**The actions of the photo in full screen**

| Action | A photo that is here | A photo that is not loaded | A photo that is gone from the device | A GIF |
|---|---|---|---|---|
| Tap in the chat | opens the view | loads it (`acceptfile`, as before); no view | nothing, as before | loads, then opens the view |
| Reply | the view closes, the message field quotes THIS photo | not in the view | not in the view | the same |
| React | the row of six; one reaction for each person; the sign changes | " | " | the same |
| Share | `sharePhotos:<id>` → the window of the system | " | if it went while the view is open: "Sharing did not work." | not offered |
| Save | `savePhoto:<id>` → Android 10+: gallery, album "Spixi", then "Photo saved"; Android 9 and older, Windows, Mac: the window as before; iPhone: not offered | " | if it went while the view is open: "The photo could not be saved." | not offered |
| Delete | the question of the chat, then `contextAction:deleteMessage:<id>`; then the next photo, or the view closes | " | " | the same |
| Save all / Share all | the photos that are in the view: `savePhotos:<id>,…`; one answer with the number that did not work; Android 9 and older and iPhone: "Share all photos" | left out | counted as not saved | not offered |
| Details | file name, size, date and time | not in the view | " | not offered |

Delete is offered by the rule of the message menu (`canDeleteRec`): in a bot room on my own photos, and on all of them for an admin.

## 2 · Accepted before the review
- Places only for an album that comes in while its chat is open. A chat that is opened later shows what is stored; my own album is there at once.
- A wrong count, or a photo that never comes: the places go after 120 s, one new layout.
- The line of a group names the owner only when the member list knows him; else the sign and the stored sentence, as before.
- "Save all" names the photos that are in the view. A photo of the album that is not loaded is not in the view, so it is not counted.
- In a window narrower than 800 px on the computer the answer of an agent stands 10 px from the edge, the field 8: the scroll bar has 10 px of its own there.
- Windows: Save of one photo asks for a place and a name, as before; the window of the system is the answer, no second word from us.
- Share: what the other app does is not reported by any system, so nothing is said after a good Share, also when one photo of "Share all" was gone: the window shows how many there are.
- The view follows the log: when the log is made anew, a photo that is not in it leaves the view; another chat closes it.
- Android copies the photos for the share window on the UI thread (as it did for one file), so that the own-intent stamp cannot come after the user has left the app; ten large photos can hold the page for a moment.
- Under 480 px of height the small pictures are not drawn and the caption has one line; the swipe and the keys turn the page.
- At 320 px three words of the bar break (pt-br Compartilhar, ru Поделиться, ja リアクション); from 360 px on none does in the 14 languages.
- A photo of the album that was deleted, or whose file is gone, before the first live photo came has an empty place, for 120 s at most.
- A photo that was on its way before the chat was opened again has its own ring; the button offers the others. When the button is pressed, its ring counts that photo too. **Known, not mended (round 3):** when such a photo was the only one that waited and another photo comes in while it still loads, there is no button until it is here; a tap on the new photo loads it. Direction of a mend: keep in the run that all its photos are old ones (`old: live.every(single)`), and let `single` ask `(!was || was.old)`.
- In an album of two at 320 px the button leaves about 20 px over and under it for a tap on one photo.
- With the auto-download the button "1 photo" can stand for a moment, until C# has started the first photo: the page does not know the setting.
- The Indonesian text for "Me:" in the chats list is not empty, so there an own code message still shows its first signs.
- `chat.html` has 1,842 characters left of its limit; no limit is raised.

## 3 · Measured in Chrome (the built page, light and dark)
390, 320, 700, 900, 1000 and 1300 px, right-to-left, a wide stand-in font, group, agent chat: no page error, no overflow. The mosaic of four is 288 × 236 from the first photo to the last. The answer of an agent and
the message field: 8 to 352 at 360 px, 78 to 822 at 900 px. Three dots beside a very long message: today the menu stands 3 px over its button, now beside it. An open invite with a reaction: 204 px wide before, 256
now, as without one. A phone on its side (740 × 340): the photo is 297 × 223 (208 × 156 before). Contrast of the attach signs: 4.56 : 1 at the lowest in light, 5.56 in dark.

## 4 · Verdict
| Round | Reader | Result |
|---|---|---|
| 1 | (a) which photo each action takes, the C# | 2 MAJOR (places for photos that were stored before; the own-intent stamp of Share after the app was left), 6 MINOR, 1 NIT: all mended |
| 1 | (b) looks, names, texts, pins, walk | 2 MAJOR (the ring did not count the album when photos load by themselves; a walk step that could not show what it said), 7 MINOR, 7 NIT: mended, but n4 (§ 2) |
| 2 | the fixes | 0 MAJOR, 1 MINOR (a chat opened again took one photo for a whole run), 4 NIT: mended; the case of the last NIT is accepted (§ 2) |
| 3 | the last fixes | 0 MAJOR, 2 MINOR, 3 NIT. The code stays as this reader read it. MINOR 1 (no button for a while after a chat is opened again) is recorded in § 2: the photo loads by a tap, nothing is lost. MINOR 2 and NIT 1 (walk cards 2 and 6), NIT 2 (§ 2), NIT 3 (two more breaks): mended |

**CLEAN** at round 3: 0 MAJOR in rounds 2 and 3, each MINOR mended or recorded with its reason.
After round 3 only tests and records changed: `b-album.mjs` (one case more for A9, and a broken page gives a red row, not a stop) and the planned rows of `breaks.mjs`: 56 of 56 breaks are red for their reason. The full smoke found one older pin that holds the text of `onClosed` in `media-viewer.js`; it is made again (`pins-s5/viewer.mjs`).
