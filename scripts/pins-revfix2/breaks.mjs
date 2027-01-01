/* revfix2 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix2/breaks.mjs [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins and the harness). Then per
 * break: ONE replacement in ONE file (`find` stands exactly once), the run, the file put back. The red rows AND their failing keys are exactly `pins`;
 * the red tests of LockGuardTests are exactly `csh` and no other test is red. Exit 1 unless the control and every break are as planned.
 * LIMITS: only the breaks written here. The shell breaks edit the BUILT bundle (the page that the pin loads). */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CP = 'Spixi/Utils/SpixiContentPage.cs', KC = 'Spixi/Utils/SpixiContentPage.KeyCover.cs', APP = 'Spixi/App.xaml.cs', LG = 'Spixi/App.LockGuard.cs', R = 'Spixi/Utils/LockGuardRules.cs',
  JS = 'Spixi/Resources/Raw/html/spixi.bundle.js';
const S = 'syncKeyCover();';
const BREAKS = [
  { id: 'c1a', file: CP, why: 'no key cover when the lock starts to stage', find: S + '   // the freeze above stops the pointer only; this stops the keys', replace: '', pins: { c1: ['afterFreeze', 'two'] } },
  { id: 'c1b', file: CP, why: 'a failed staging leaves the pages without keys', find: '                    ' + S + '\n                    try { target.Content = targetContent; } catch { }', replace: '                    try { target.Content = targetContent; } catch { }', pins: { c1: ['failure', 'two'] } },
  { id: 'c2a', file: CP, why: 'the lock is seen before the pages are covered', find: S + '   // before the lock is seen: a view that came since the staging is covered too', replace: '', pins: { c2: ['order', 'three'] } },
  { id: 'c2b', file: CP, why: 'the shown lock never takes the focus', find: S + '   // the lock takes the focus', replace: '', pins: { c2: ['order', 'three'] } },
  { id: 'c2c', file: CP, why: 'the lock still counts as staging when it is shown: the panel keeps the focus', find: 'modalOverlayOp = op; if (activePreload == op) activePreload = null; }', replace: 'modalOverlayOp = op; }', pins: { c2: ['order'] } },
  { id: 'c2d', file: CP, why: 'a lock that went the modal way leaves the pages below without keys', find: 'syncKeyCover();   // every other end of a staged lock: the modal push, abandoned, a throw', replace: '', pins: { c2: ['everyEnd', 'three'] } },
  { id: 'c3a', file: CP, why: 'the page does not get the focus back', find: S + '   // before the lock\'s view leaves the tree: the page that had the focus has it again', replace: '', pins: { c3: ['order'] } },
  { id: 'c3b', file: CP, why: 'a failed close leaves the pages without keys', find: S + '   // a failed close never leaves the pages without keys', replace: '', pins: { c3: ['onThrow'] } },
  { id: 'c4a', file: CP, why: 'the opaque cover does not stop the keys', find: 'if (expectingLock) ' + S, replace: '', pins: { c4: ['show'] } },
  { id: 'c4b', file: CP, why: 'the keys do not come back when the cover goes', find: S + '   // uncovered: a lock shown in place takes the focus, or the page gets it back', replace: '', pins: { c4: ['hide'] } },
  { id: 'c5a', file: KC, why: 'Windows: a covered view stays a tab stop', find: '() => { el.IsTabStop = false; return', replace: '() => { return', pins: { c5: ['windows'], c10: ['keyCover'] }, run: true },
  { id: 'c5b', file: KC, why: 'the lock itself is covered: nobody can type the password', find: 'if (child == top || ', replace: 'if (', pins: { c5: ['leftOut'], c10: ['keyCover'] }, run: true },
  { id: 'c5c', file: KC, why: 'Android: the covered view keeps the focus', find: '                v.Focusable = false;\n', replace: '', pins: { c5: ['android'], c10: ['keyCover'] }, run: true },
  { id: 'c5d', file: KC, why: 'iPhone / Mac: the covered page keeps the keyboard', find: '        UIKit.UIView_UITextField.EndEditing(root, true);   // an extension method of UIKit: in full, so no platform needs its using\n', replace: '', pins: { c5: ['apple'], c10: ['keyCover'] }, run: true },
  { id: 'c5f', file: KC, why: 'iPhone / Mac: the extension is called as a member and does not compile', find: 'UIKit.UIView_UITextField.EndEditing(root, true);', replace: 'root.EndEditing(true);', pins: { c5: ['apple'], c10: ['keyCover'] }, run: true, build: 'APPLE CS1061' },
  { id: 'c5e', file: KC, why: 'the focus goes back under a modal lock', find: 'if (rootNavigation?.ModalStack.LastOrDefault() is not LockPage) back', replace: 'back', pins: { c5: ['giveBack'], c10: ['keyCover'] }, run: true },
  { id: 'r1', file: KC, why: 'the views are hashed again: a disposed Android page throws', find: '(ReferenceEqualityComparer.Instance);\n    private static Action?', replace: '();\n    private static Action?', pins: { c10: ['keyCover'] }, run: true },
  { id: 'r2', file: KC, why: 'Windows: only the wrapper is covered, not the page in it', find: 'i < Microsoft.UI.Xaml.Media.VisualTreeHelper.GetChildrenCount(at)', replace: 'i < 0', pins: { c10: ['keyCover'] }, run: true },
  { id: 'r3', file: KC, why: 'Android: only the wrapper is covered', find: 'group && i < group.ChildCount', replace: 'group && i < 0', pins: { c10: ['keyCover'] }, run: true },
  { id: 'r4', file: KC, why: 'a view stays held after it is free: the next lock does not cover it', find: '                keyCoverHeld.Remove(view);\n', replace: '', pins: { c10: ['keyCover'] }, run: true },
  { id: 'r5', file: KC, why: 'a second call forgets the old values: the pages stay without keys', find: 'if (!keyCoverHeld.ContainsKey(view)) keyCoverHeld', replace: 'keyCoverHeld', pins: { c10: ['keyCover'] }, run: true },
  { id: 'r6', file: KC, why: 'the grid of a lock with no cover is not covered', find: 'new[] { staging?.hostGrid, shown?.hostGrid }.OfType<Grid>()', replace: 'new[] { new Grid() }', pins: { c10: ['keyCover'] }, run: true },
  { id: 'r7', file: KC, why: 'the shown lock does not get the focus', find: 'moveFocus(Enumerable.Reverse(grids), owner, keep, again);', replace: 'moveFocus(Enumerable.Reverse(grids), null, keep, again);', pins: { c10: ['keyCover'], c5: ['focus'] }, run: true },
  { id: 'r8', file: KC, why: 'the focus waits outside the modal page on top', find: 'Enumerable.Reverse(grids)', replace: 'grids', pins: { c10: ['keyCover'], c5: ['focus'] }, run: true },
  { id: 'r9', file: KC, why: 'one dead view stops the cover of the rest', find: 'catch (Exception ex) { whole = false; Logging', replace: 'catch (Exception ex) { throw; Logging', pins: { c10: ['keyCover'] }, run: true },
  { id: 'r10', file: KC, why: 'the panel of a page that is gone ends the search', find: 'if (panel.Focus(Microsoft.UI.Xaml.FocusState.Programmatic)) return;', replace: 'panel.Focus(Microsoft.UI.Xaml.FocusState.Programmatic); return;', pins: { c10: ['keyCover'] }, run: true },
  { id: 'c4c', file: CP, why: 'a spare chat warms over the cover of a lock that is not there', find: 'if (lockCoverWaits() || modalOverlayOp != null) refused', replace: 'if (modalOverlayOp != null) refused', pins: { c5: ['state'] } },
  { id: 'c6a', file: LG, why: 'the result of the show is dropped', find: 'if (!presentAppLock(cycleName)) retryAppLock(cycleName);\n    }\n\n    private void retry', replace: 'presentAppLock(cycleName);\n    }\n\n    private void retry', pins: { c10: ['lockGuard'], c6: ['allRead', 'show'] } },
  { id: 'c6b', file: APP, why: 'the resume lock goes round the new try', find: 'showAppLock("resume-lock");', replace: 'presentAppLock("resume-lock");', pins: { c6: ['allRead', 'resume'] } },
  { id: 'c7a', file: LG, why: 'an endless loop: the tries are not counted', find: '        lockShowTries++;\n', replace: '', pins: { c10: ['lockGuard'], c7: ['asksFirst'] } },
  { id: 'c8a', file: CP, why: 'the cover drops after 8 s with no lock on screen', find: '(Application.Current as App)?.holdLockCover() == true', replace: 'false', pins: { c8: ['asks'] } },
  { id: 'c8b', file: LG, why: 'the belt keeps the cover of an UNLOCKED app', find: 'return isLockScreenActive;', replace: 'return true;', pins: { c10: ['lockGuard'], c8: ['answer'] } },
  { id: 'c9a', file: APP, why: 'a later return shows no lock', find: '        if (relockIfLost()) return;\n', replace: '', pins: { c9: ['place'] } },
  { id: 's1', file: JS, why: 'the field does not take the caret', find: 'input.focus({ preventScroll: true });\n  };\n  let enterHeld', replace: 'void 0;\n  };\n  let enterHeld', pins: { s1: ['atBoot', 'onWindowFocus', 'secondTry', 'whenShown'] } },
  { id: 's2', file: JS, why: 'Tab leaves the lock page', find: "document.addEventListener('keydown', onTab);", replace: '', pins: { s2: ['appLock', 'backward', 'busy', 'forward'] } },
  { id: 's3', file: JS, why: 'Enter sends while it is down', find: 'e.preventDefault(); enterHeld = e.target; }', replace: 'e.preventDefault(); submit(); }', pins: { s3: ['cancelUp', 'inputDown', 'movedAway', 'unlockDown'] } },
  { id: 's3b', file: JS, why: 'a release after the focus moved unlocks', find: "el.addEventListener('focusout', () => { enterHeld = null; });", replace: '', pins: { s3: ['movedAway'] } },
  { id: 's1b', file: JS, why: 'after a wrong password the field needs a click', find: 'focusField();                              //', replace: '//', pins: { s1: ['secondTry'] } },
  { id: 's1c', file: JS, why: 'after Touch ID the field needs a click', find: 'new MutationObserver(focusField).observe', replace: 'new MutationObserver(() => {}).observe', pins: { s1: ['whenShown'] } },
  { id: 's4', file: JS, why: 'a phone opens the keyboard by itself', find: "document.documentElement.hasAttribute('data-desktop') && !el.closest", replace: "!el.closest", pins: { s4: ['enter', 'noFocus'] } },
  { id: 'k1', file: R, why: 'a staging lock does not cover', find: 'lockShown || lockStaging || coverWaitsForLock;', replace: 'lockShown || coverWaitsForLock;', pins: {}, csh: ['keys_covered_truth_table'] },
  { id: 'k2', file: R, why: 'one try more than the limit says', find: 'triesDone < MaxShowAgain', replace: 'triesDone <= MaxShowAgain', pins: {}, csh: ['show_again_is_bounded'] },
  { id: 'k3', file: R, why: 'a try after an unlock', find: 'latchUp && triesDone', replace: 'triesDone', pins: {}, csh: ['show_again_only_while_locked'] },
  { id: 'k4', file: R, why: 'a clock moved back reads as just now', find: 'sincePresent >= 0 && ', replace: '', pins: {}, csh: ['a_clock_moved_back_is_not_just_now'] },
  { id: 'k5', file: R, why: 'a second lock over a lock that is there', find: '!lockInReach && ', replace: '', pins: {}, csh: ['lock_lost_table'] },
];
const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'revfix2-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-revfix2/a-cs', 'pins-revfix2/b-shell']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ revfix2 (\w\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace('LockGuardTests.', '')).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
/* the key cover executed (keycover-run.mjs): red in at least one arm, and by a RED row or a throw. A build error counts only for a break that
   names it (`build`): the arm and the compiler's code. */
const exec = () => { const out = run(['scripts/pins-revfix2/keycover-run.mjs']); const err = [...new Set(out.split(/^(?=(?:WINDOWS|ANDROID|APPLE)$)/m).flatMap((t) => [...t.matchAll(/error (CS\d+)/g)].map((m) => /^\w+/.exec(t)[0] + ' ' + m[1])))];
  return err.length ? 'BUILD ERROR ' + err.join(', ') : (out.match(/RED \d+|Unhandled/g) || []).join(' ') || 'green'; };
let bad = 0;
const c0 = pins(), c1 = csh(), c2 = exec();
if (!same(c0, {}) || !same(c1, []) || c2 !== 'green') { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1)); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), old = readFileSync(at, 'utf8');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  writeFileSync(at, old.replace(b.find, () => b.replace));
  const p = order(pins()), k = b.csh ? csh() : [], x = b.run ? exec() : '';
  writeFileSync(at, old);
  const good = same(p, order(b.pins)) && same(k, b.csh || []) && (!b.run || (b.build ? x === 'BUILD ERROR ' + b.build : !/green|BUILD/.test(x)));
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (b.csh ? ' csh ' + JSON.stringify(k) : '') + (b.run ? ' run ' + x : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
