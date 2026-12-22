/* ==== #1357 (Damir 2026-10-12 15:03) — the four-point SPARKLE is gone from the illustration set ====
 * Why: a white four-point star (in a violet tile) reads as the Gemini / generic "AI" mark, and the set drew it in 28
 * drawings (~90 uses) plus the Contributors chip-tap burst. Damir's pick on the render "Spixi Sparkle Swap"
 * (docs/renders/sparkle-swap): tile glyph = B Rocket · twinkles = 1 Bokeh dots · coin face = Shine bars. Ported into src
 * permanently (docs/renders/sparkle-swap/PORT.md). Reads SOURCE (the art table exactly as illustrations.js builds it:
 * IL_ART evaluated out of illustrations.js + S17_ART + momentAiEntry at several greeting lengths; settings-app.css):
 *  (a) no drawing carries the cubic sparkle path (M0-6.5C…) or a quadratic four-point star (4 Q segments around one
 *      centre — the old Contributors heart twinkles), and the chip burst is a round dot, not a clip-path star;
 *  (b) the 4 tile scenes draw the rocket (one, at the tile centre, no companion star) and the 6 coin scenes the shine bars;
 *  (c) every <use href> / url(#) resolves inside its own body, ids unique per body;
 *  (d) every decorative twinkle kept its motion class (il-tw / rn-tw / mo-tw / ct-tw) and its --i, per drawing count.
 * ★ artbuild (ruling 2600) RE-BASE: the art pack redrew most of the set. (b) the rocket is kept by the 2 drawings that still have an app tile (Apps empty, Welcome 4),
 *   ONE each, and the shine bars by the 4 that still draw the gold coin (Wallet B, About, First IXI, Pay); both may be written out (no <use>).
 *   (d) counts the MOTION class with its --i per drawing, on a dot <use> or on the piece itself. (a) and (c) are unchanged: no sparkle, no broken ref.
 * ★ artbuild2 (ruling 2606) RE-BASE: the new pictures have no twinkle, no rocket and another coin. (a) also finds a star whose four curves bend near its
 *   centre: the picked "Translated with AI" drawing has TWO of them (a pick against #1357, DECISIONS #2664), no other drawing has one; (b) the rocket: Welcome 4 only
 *   (How-to and the legacy table still name that set) · the shine bars: Wallet B and About · NEW: every new coin has the two bars, one pair per coin;
 *   (d) 29 twinkles in 8 drawings (Wallet B, the six What's new foregrounds, the Contributors heart).
 * ★ artbatch2 (ruling 2682 (2), DECISIONS #2703) SHARPER: the two stars are out of "Translated with AI", so NO drawing may have one, straight or bent.
 * Deliberate breaks run (each on a scratch copy of the root, 0 fails unbroken): the old appsEmpty body back →
 * (a) + (b) + (d) fail naming appsEmpty; `class="il-tw"` dropped from one welcome2 twinkle → (d) fails
 * naming welcome2; the clip-path polygon back in .c-settings-contrib__spark → the spark check fails; a second rocket
 * <use> in welcome4 → (b) fails naming welcome4; moPay's coin <use> pointed at the old #mpaSp@@ → (b) + (c) fail naming moPay. */
export default async function (h) {
  const { ok, readFileSync, join, root } = h;
  const s17 = await import('file://' + join(root, 'src/components/illustrations-s17.js'));
  const ilSrc = readFileSync(join(root, 'src/components/illustrations.js'), 'utf8');
  const a0 = ilSrc.indexOf('const IL_ART = {');
  const a1 = ilSrc.indexOf('\n};', a0);
  // eslint-disable-next-line no-eval
  const ART = (0, eval)('(' + ilSrc.slice(a0 + 15, a1 + 2) + ')');
  Object.assign(ART, s17.S17_ART);
  for (const n of [0, 4, 12, 40]) ART['moAi#' + n] = s17.momentAiEntry(n);
  const names = Object.keys(ART);

  /* (a) no four-point sparkle anywhere in the art, and none in the chip burst */
  const quadStar = (d) => {
    const q = [...d.matchAll(/Q(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => m[1] + ',' + m[2]);
    return q.length === 4 && new Set(q).size === 1;
  };
  /* artbuild2: four curves whose control points lie near the centre and whose tips lie far from it */
  const bentStar = (d) => {
    const q = [...d.matchAll(/Q(-?[\d.]+)[ ,](-?[\d.]+)[ ,](-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => m.slice(1).map(Number));
    if (q.length !== 4 || /[CLHVA]/i.test(d.replace(/z/gi, ''))) return false;
    const cx = q.reduce((n, p) => n + p[2], 0) / 4, cy = q.reduce((n, p) => n + p[3], 0) / 4;
    return q.every((p) => Math.hypot(p[0] - cx, p[1] - cy) * 3 < Math.hypot(p[2] - cx, p[3] - cy));
  };
  const bent = names.map((k) => [k, [...ART[k].b.matchAll(/ d="([^"]*)"/g)].filter((m) => bentStar(m[1])).length]).filter((x) => x[1]);
  const bentOk = bent.length === 0;   // ★ artbatch2 (ruling 2682 (2)): the two stars of "Translated with AI" are out
  const withSparkle = names.filter((k) => /M0-6\.5C/.test(ART[k].b) || [...ART[k].b.matchAll(/ d="([^"]*)"/g)].some((m) => quadStar(m[1])));
  ok(names.length >= 40 && withSparkle.length === 0 && bentOk,
    '★ #1357 (Damir 15:03): no drawing of the illustration set draws the four-point sparkle (the Gemini / AI mark) — ' + names.length + ' drawings · still there: ' + (withSparkle.join(', ') || 'none') + ' · no star with bent sides either (artbatch2) — ' + JSON.stringify(bent));
  const css = readFileSync(join(root, 'src/styles/components/settings-app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const spark = (/\.c-settings-contrib__spark\s*\{([^}]*)\}/.exec(css) || [, ''])[1];
  ok(/border-radius:\s*50%/.test(spark) && !/clip-path/.test(spark) && /animation:\s*ct-spark/.test(spark) && /width:\s*6px/.test(spark),
    '★ #1357: the Contributors chip-tap burst (.c-settings-contrib__spark) throws round dots — no clip-path star, same 6 px, same ct-spark motion');

  /* (b) the content glyphs: rocket in the violet tiles, shine bars on the gold coin */
  const ROCKET = 'M12 2.2C15.6 4.6 17.2 8.6 17.2 13.2V16.4H6.8V13.2C6.8 8.6 8.4 4.6 12 2.2Z';
  const SHINE = '<rect x="-1.6" y="-5.4" width="3.2" height="10.8" rx="1.6"/>';
  const times = (k, mark) => ART[k].b.split(mark).length - 1;
  /* a mark inside a <g id> counts by its <use>s, a written-out mark counts once */
  const drawn = (k, mark) => { const b = ART[k].b; const ids = [...b.matchAll(/<(g|path) id="([^"]+)"[^>]*>/g)].filter((m) => b.slice(m.index, b.indexOf(m[1] === 'g' ? '</g>' : '>', m.index) + 1).includes(mark)).map((m) => m[2]);
    return ids.length ? b.split('href="#' + ids[ids.length - 1] + '"').length - 1 : times(k, mark); };
  const TILE = ['welcome4'];
  const tileBad = TILE.filter((k) => times(k, ROCKET) !== 1 || drawn(k, ROCKET) !== 1).map((k) => k + ' ' + drawn(k, ROCKET));
  ok(tileBad.length === 0, '★ #1357 (artbuild re-base): the drawing with the old app tile (Welcome 4) draws ONE rocket — wrong: ' + (tileBad.join(', ') || 'none'));
  const COIN = ['walletEmptyB', 'aboutGlassFg'];
  const coinBad = COIN.filter((k) => times(k, SHINE) !== 1 || drawn(k, SHINE) !== 1).map((k) => k + ' ' + drawn(k, SHINE));
  ok(coinBad.length === 0, '★ #1357 (artbuild re-base): the gold-coin scenes Wallet B and About carry the shine bars as the coin face, one time — wrong: ' + (coinBad.join(', ') || 'none'));
  const BARS = /<rect x="-7\.4" y="-9\.5" width="5\.6" height="15" rx="2\.8"\/><rect x="1\.8" y="-5\.5" width="5\.6" height="15" rx="2\.8"\/>/g;
  const NEWCOIN = { walletEmptyA: 1, restore: 1, backup: 1, backupSheet: 1, sendIxi: 1, moFirstixi: 1, moPay: 1, welcomeLayer: 1 };
  const barBad = names.filter((k) => (ART[k].b.match(BARS) || []).length !== (NEWCOIN[k] || 0)).map((k) => k + ' ' + (ART[k].b.match(BARS) || []).length);
  ok(barBad.length === 0, '★ artbuild2 (ruling 2606): the IXI coin of the new pictures has its two bars, one pair per coin, in ' + Object.keys(NEWCOIN).length + ' drawings — wrong: ' + (barBad.join(', ') || 'none'));
  const glyphElsewhere = names.filter((k) => !TILE.includes(k) && ART[k].b.includes(ROCKET));
  ok(glyphElsewhere.length === 0, '★ #1357: the tile rocket is only in the tile scenes — also in: ' + (glyphElsewhere.join(', ') || 'none'));

  /* (c) every reference resolves inside its own body (ids are per call: @@ → -i<n>) */
  const unresolved = [];
  for (const k of names) {
    const b = ART[k].b;
    const ids = [...b.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    if (new Set(ids).size !== ids.length) unresolved.push(k + ' (duplicate id)');
    for (const m of b.matchAll(/href="#([^"]+)"|url\(#([^)]+)\)/g)) { const id = m[1] || m[2]; if (ids.indexOf(id) < 0) unresolved.push(k + ' → #' + id); }
  }
  ok(unresolved.length === 0, '★ #1357: every <use href> / url(#) of the art resolves to an id in its own drawing, ids unique — broken: ' + (unresolved.slice(0, 6).join(', ') || 'none'));

  /* (d) every decorative dot twinkles: the motion class (+ its --i) on the <use> or on the <g> that wraps it */
  /* ★ artbuild: the art pack has no twinkles in the empty states, the welcome set and backup (one entrance, then still: ruling 2592); the sheets
     write their dots out. Every piece with a twinkle class must carry its --i, and the count per drawing is held. */
  const DOTS = { walletEmptyB: 4, wnHeroFg: 4, wnReplyFg: 3, wnVoiceFg: 3, wnPhotosFg: 3, wnPrivacyFg: 3, wnAppsFg: 3, heartBg: 6 };
  const MOTION = /class="(?:il-tw|rn-tw|mo-tw wn-loop|ct-tw wn-loop)" (?:[^>]*?)?style="[^"]*--i:\d/;
  const twBad = [];
  for (const k of names) {
    const b = ART[k].b;
    const tagged = [...b.matchAll(/<[a-z]+ [^>]*\b(?:il|rn|mo|ct)-tw\b[^>]*>/g)].map((m) => m[0]);
    const uses = [...b.matchAll(/<use href="#[^"]*Dot@@"([^>]*)\/>/g)];
    const still = uses.filter((m) => !(MOTION.test(m[1]) || MOTION.test((/<g [^>]*>$/.exec(b.slice(Math.max(0, m.index - 160), m.index)) || [''])[0])));
    const moving = tagged.filter((t) => MOTION.test(t));
    if (tagged.length !== (DOTS[k] || 0) || moving.length !== tagged.length || still.length) twBad.push(k + ' ' + moving.length + '/' + tagged.length + ' still ' + still.length + ' (want ' + (DOTS[k] || 0) + ')');
  }
  ok(twBad.length === 0, '★ #1357: every decorative twinkle became a bokeh dot and kept its motion class + --i (artbuild2: 29 in 8 drawings, the new pictures have none) — off: ' + (twBad.join(', ') || 'none'));
}
