/* ==== fixb8 a-words — the privacy words without the OneSignal switch (Damir's ruled copy) ====
 * Four texts: the head line, the "Turning it off" paragraph of § 4.4 and the "Push tokens at OneSignal" cell of § 11 of the privacy
 * policy, and the whole held summary PRIVACY_HELD_SUMMARY. They change only by a ruling: a new wording re-bases the constants here.
 *   w1 source  — each text stands word for word in its source: the policy lines whole and once (docs/legal/privacy-policy.md), the
 *                constant whole, as its line is written (src/components/launch-shell.js).
 *   w2 baked   — the three policy texts stand once in the text that src/components/legal-docs.js exports (evaluated, in the sheet
 *                dialect: the table row is a bold-led bullet).
 *   w3 built   — the three policy texts and the new sentence of the held summary stand once each in the packaged bundle
 *                (Spixi/Resources/Raw/html/spixi.bundle.js) and in the demo bundle (src/demo/spixi.iife.js).
 *   w4 old     — the three old sentences stand in none of the five files.
 * LIMITS: text only. Whether the words are true of the C# is the review's check, not this pin's; another sentence elsewhere in the
 *   policy that names a switch in other words is not seen.
 * Deliberate breaks (#802): scripts/pins-fixb8/breaks-a.mjs. */
import { pathToFileURL } from 'node:url';

const POLICY = 'docs/legal/privacy-policy.md', BAKED = 'src/components/legal-docs.js', LAUNCH = 'src/components/launch-shell.js';
const SHELL = 'Spixi/Resources/Raw/html/spixi.bundle.js', DEMO = 'src/demo/spixi.iife.js';
const HEAD = '**Last updated: 15 December 2026** · Supersedes the version of 07 December 2025.';
const PARA = "**Turning it off.** The Android and iOS apps have no switch for push in this version: they use OneSignal for every account. To stop push notifications, turn off notifications for Spixi in your phone's settings. Your phone then shows no notifications from Spixi, and you see new messages when you open the app. This does not stop the app's connection to OneSignal, and it does not delete the record OneSignal already holds; only their processes can delete it.";
const CELL = "for as long as the installation is active; removed when you uninstall or turn off notifications for Spixi in your phone's settings";
/* the held summary as it stands between the quotes of its constant (raw: `\n` and `\'` are two characters) */
const HELD_NEW = String.raw`To stop push notifications, turn off notifications for Spixi in your phone\'s settings.`;
const HELD = String.raw`No phone number or email is required. Your messages stay on your device, and IXI Labs cannot read your message history or access your wallet keys.\n\nOn Android and iOS, notification delivery uses OneSignal, a push provider: a push token and your IP address reach it. ${HELD_NEW} The desktop app uses no push provider.\n\nThe full Privacy Policy is provided in English only.`;
const OLD = ['is a real opt-out', 'You can turn this off in Settings → Notifications', 'or disable notifications'];

export default async function ({ ok, root, readFileSync, join }) {
  const rd = (f) => String(readFileSync(join(root, f), 'utf8'));
  const count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => {
    const red = Object.keys(keys).filter((k) => !keys[k]);
    ok(red.length === 0, '★ fixb8 ' + id + ' ' + text + (red.length ? ' — failing: ' + JSON.stringify(red) : ''));
  };
  const files = Object.fromEntries([POLICY, BAKED, LAUNCH, SHELL, DEMO].map((f) => [f, rd(f)]));
  const lines = files[POLICY].split('\n');
  const once = (l) => lines.filter((x) => x === l).length === 1;
  row('w1', 'the four ruled texts stand word for word in their source (the policy head line, the § 4.4 paragraph, the § 11 cell, the held summary)', {
    head: once(HEAD) && lines[2] === HEAD, para: once(PARA), cell: once('| Push tokens at OneSignal | ' + CELL + ' |'), held: count(files[LAUNCH], "\nconst PRIVACY_HELD_SUMMARY = '" + HELD + "';\n") === 1 && count(files[LAUNCH], 'const PRIVACY_HELD_SUMMARY') === 1,
  });
  const baked = (await import(pathToFileURL(join(root, BAKED)).href)).LEGAL_DOCS.privacy.text || '';
  row('w2', 'the baked policy (legal-docs.js, evaluated) is live and holds the three policy texts once each', {
    head: baked.startsWith(HEAD + '\n') && count(baked, HEAD) === 1, para: count(baked, '\n' + PARA + '\n') === 1, cell: count(baked, '\n- **Push tokens at OneSignal** — ' + CELL + '\n') === 1,
  });
  const built = (t) => ({ Head: count(t, HEAD) === 1, Para: count(t, PARA) === 1, Cell: count(t, '- **Push tokens at OneSignal** — ' + CELL) === 1, Held: count(t, 'reach it. ' + HELD_NEW) === 1 });
  const keyed = (name, o) => Object.fromEntries(Object.keys(o).map((k) => [name + k, o[k]]));
  row('w3', 'the packaged bundle and the demo bundle hold the three policy texts and the new sentence of the held summary once each', {
    ...keyed('shell', built(files[SHELL])), ...keyed('demo', built(files[DEMO])),
  });
  const clean = (f) => OLD.every((s) => !files[f].includes(s));
  row('w4', 'the old sentences of the switch stand in none of the policy, the baked file, launch-shell.js and the two bundles', {
    policy: clean(POLICY), baked: clean(BAKED), launch: clean(LAUNCH), shell: clean(SHELL), demo: clean(DEMO),
  });
}
