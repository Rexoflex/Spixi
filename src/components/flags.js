/** The languages of the app and the flag beside each. ONE list for every picker.
 * A flag emoji is two letters that the font turns into one picture. Windows has no such picture and shows the
 * letters. So the page asks the device one time whether it can draw a flag: yes = the emoji of the system; no = the
 * flag font (installFlagFont), and where that is not there, a PNG from img/flags.
 * Ask the device, not whether it is a desktop: a Mac can draw them. */

/* Where the PNGs are, seen from the page. The demo pages are in another folder and set it. */
let FLAG_BASE = 'img/flags/';

/** For the demo pages. */
export function setFlagBase(path) {
  FLAG_BASE = String(path || '');
}

/** The emoji for a code of two letters ('us' → two regional letters), or '' for anything else. Worked out and not
 * listed, so that it cannot differ from the code of its row. */
export function flagEmoji(code) {
  const c = String(code || '').toLowerCase();
  if (!/^[a-z]{2}$/.test(c)) return '';
  return String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 97)
    + String.fromCodePoint(0x1F1E6 + c.charCodeAt(1) - 97);
}

let glyphSupport = null;   // null = not asked yet

/** Can this device draw a flag? It paints one on a small canvas and looks for colour: two plain letters are grey.
 * Asked one time.
 * Any trouble (no canvas, no right to read it, a throw) means no: the PNG works everywhere. */
/* For the FONT the safe side is the other one: it must not take the place of the flags of a phone. So this remembers
 * whether the question was really answered, and the font goes in only after a real 'no'. */
let probeState = 'unknown';   // 'yes' | 'no' | 'unknown' — what the canvas actually said
export function flagGlyphAvailable() {
  if (glyphSupport !== null) return glyphSupport;
  glyphSupport = false;
  probeState = 'unknown';
  try {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    const ctx = c.getContext && c.getContext('2d');
    if (!ctx) return glyphSupport;
    ctx.textBaseline = 'top';
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#000000';
    ctx.fillText(flagEmoji('us'), 0, 0);
    const d = ctx.getImageData(0, 0, 16, 16).data;
    /* A canvas with nothing on it is no answer: the letters of a font without flags would be there. */
    let painted = false;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 32) painted = true;
      // a colour, and not grey
      if (d[i + 3] > 32 && (Math.abs(d[i] - d[i + 1]) > 24 || Math.abs(d[i + 1] - d[i + 2]) > 24)) {
        glyphSupport = true;
        probeState = 'yes';
        break;
      }
    }
    if (!glyphSupport) probeState = painted ? 'no' : 'unknown';
  } catch (e) {
    glyphSupport = false;   // the PNG is the safe answer
    probeState = 'unknown';
  }
  return glyphSupport;
}

/** For tests: null asks again, true or false is an answer, 'unknown' = it could not be asked. */
export function setFlagGlyphAvailable(v) {
  if (v === null) { glyphSupport = null; probeState = 'unknown'; return; }
  if (v === 'unknown') { glyphSupport = false; probeState = 'unknown'; return; }
  glyphSupport = !!v;
  probeState = glyphSupport ? 'yes' : 'no';
}

/* The flag font, for flags inside a text (a name, a message) on Windows: a small part of Twemoji (CC-BY 4.0) with the flags
 * only. It touches nothing else: `unicode-range` has the 26 regional letters only, and the family counts only under
 * `:root[data-flag-font]` (tokens.css), which is set after a real 'no' of the device. The black flag U+1F3F4 is left
 * out, because other emoji are built on it.
 * It comes as a SCRIPT with a data: URL: the pages are loaded from file://, where the browser refuses a font file
 * but takes a script. It is made by build-shells and loaded only on a device that needs it. */
export const FLAG_FONT_FAMILY = 'Twemoji Country Flags';
export const FLAG_FONT_SCRIPT = 'fonts/TwemojiCountryFlags.js';   // made by build-shells from src/assets/fonts/TwemojiCountryFlags.woff2
export const FLAG_FONT_GLOBAL = '__spixiFlagFont';                 // the data: URL that the script sets
/* the 26 regional letters, nothing else */
export const FLAG_FONT_RANGE = 'U+1F1E6-1F1FF';
const FLAG_FONT_STYLE_ID = 'spixi-flag-font';
let flagFontInstalled = false;   // true when the font is in the page (createFlag reads it)

function injectFlagFace(dataUrl) {
  if (!document.getElementById(FLAG_FONT_STYLE_ID)) {
    const st = document.createElement('style');
    st.id = FLAG_FONT_STYLE_ID;
    st.textContent = '@font-face{font-family:"' + FLAG_FONT_FAMILY + '";unicode-range:' + FLAG_FONT_RANGE
      + ";src:url('" + dataUrl + "') format('woff2');font-display:swap;}";
    (document.head || document.documentElement).append(st);
  }
  document.documentElement.setAttribute('data-flag-font', '');
  flagFontInstalled = true;
  /* The font comes a moment after the first drawing. Flags that stand there as PNG already are changed to the font,
   * so that one page never shows two kinds. */
  try {
    for (const img of document.querySelectorAll('img.c-flag--img')) {
      const m = /([a-z]{2})\.png(?:[?#].*)?$/i.exec(img.getAttribute('src') || '');
      if (!m) continue;
      const span = createFlag(m[1].toLowerCase());
      if (span && span.classList.contains('c-flag--emoji')) img.replaceWith(span);
    }
  } catch (e) { /* the PNG stays */ }
}

/** Puts the flag font into the page, after a real 'no' of the device; else nothing. True when it is there. It can be
 * called more than once.
 * The two pages with a flag on their first screen (the first start and the settings) call it at once; the others
 * call installFlagFontLater(). */
export function installFlagFont() {
  try {
    if (typeof document === 'undefined' || !document.documentElement) return Promise.resolve(false);
    if (flagGlyphAvailable() || probeState !== 'no') return Promise.resolve(false);
    return installFlagFontNow();
  } catch (e) {
    return Promise.resolve(false);   // the system draws as it can
  }
}

/** The same, later on a phone: to ask the device draws an emoji, which is the most costly script of a start there,
 * and most pages show no flag at first. It waits for `load`, then one frame and a task. A page that is hidden gets
 * no frames (the spare chat page), so a timer does it there.
 * On a desktop it runs at once: on Windows the names in the first drawing already need the font, else letters would
 * show and change. */
export function installFlagFontLater() {
  try {
    if (typeof document === 'undefined' || !document.documentElement) return Promise.resolve(false);
    if (document.documentElement.hasAttribute('data-desktop')) return installFlagFont();   // flags inside a text need it at once
    const w = typeof window !== 'undefined' ? window : globalThis;
    return new Promise((resolve) => {
      let started = false;
      const run = () => { if (started) return; started = true; try { resolve(installFlagFont()); } catch (e) { resolve(false); } };
      const afterFrame = () => {
        if (typeof w.requestAnimationFrame === 'function') w.requestAnimationFrame(() => setTimeout(run, 0));
        else setTimeout(run, 0);
        setTimeout(run, HIDDEN_PROBE_MS);   // a hidden page gets no frame
      };
      if (document.readyState === 'complete') afterFrame();
      else w.addEventListener('load', afterFrame, { once: true });
    });
  } catch (e) {
    return Promise.resolve(false);
  }
}
/** For a hidden page: longer than a frame, shorter than it takes to show it. */
export const HIDDEN_PROBE_MS = 300;

/* the part after the question, for both ways to call */
function installFlagFontNow() {
  try {
    if (flagFontInstalled) return Promise.resolve(true);
    const w = typeof window !== 'undefined' ? window : globalThis;
    if (typeof w[FLAG_FONT_GLOBAL] === 'string' && w[FLAG_FONT_GLOBAL].startsWith('data:')) {
      injectFlagFace(w[FLAG_FONT_GLOBAL]);
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      /* A script from a call that did not bring the font is taken out and put in again, else its `load` would never
       * come. */
      const stale = document.querySelector('script[data-spixi-flag-font]');
      if (stale) stale.remove();
      const sc = document.createElement('script');
      sc.setAttribute('data-spixi-flag-font', '');
      sc.src = FLAG_FONT_SCRIPT;
      const done = () => {
        try {
          const v = w[FLAG_FONT_GLOBAL];
          if (typeof v === 'string' && v.startsWith('data:')) { injectFlagFace(v); resolve(true); } else resolve(false);
        } catch (e) { resolve(false); }
      };
      sc.addEventListener('load', done, { once: true });
      sc.addEventListener('error', () => resolve(false), { once: true });   // no file: the system draws as it can
      (document.head || document.documentElement).append(sc);
    });
  } catch (e) {
    return Promise.resolve(false);   // the system draws as it can
  }
}

/** Is the font in the page? */
export function isFlagFontInstalled() { return flagFontInstalled; }

/** The flag for a row or a button, or null for a code that is not in the list. The caller keeps the place free, so
 * that the row stays in line. */
export function createFlag(code) {
  const c = String(code || '').toLowerCase();
  /* In the list, not only two letters: for any other code there is no PNG, and a broken picture would show. */
  if (KNOWN.indexOf(c) < 0) return null;
  /* With the font in the page the emoji is used too, so that a flag in a picker looks like the one in a message. The
   * PNG is the last way. */
  if (flagGlyphAvailable() || flagFontInstalled) {
    const s = document.createElement('span');
    s.className = 'c-flag c-flag--emoji';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = flagEmoji(c);
    return s;
  }
  const img = document.createElement('img');
  img.className = 'c-flag c-flag--img';
  img.setAttribute('aria-hidden', 'true');
  img.setAttribute('alt', '');
  /* Decoration: without it the row still has the name of the language. */
  img.setAttribute('loading', 'lazy');
  img.src = FLAG_BASE + c + '.png';
  return img;
}

/** The languages. `flag` is the code of a COUNTRY, which is not always the second half of the language: sr-sp has the
 * flag rs.
 * A language without a dictionary is not in the list (build-locales.mjs): a tap on it would change only the texts of
 * C#. */
export const LANGUAGES = [
  { code: 'en-us', label: 'English', flag: 'us' },
  { code: 'es-co', label: 'Español', flag: 'co' },
  { code: 'de-de', label: 'Deutsch', flag: 'de' },
  { code: 'fr-fr', label: 'Français', flag: 'fr' },
  { code: 'pt-br', label: 'Português (Brasil)', flag: 'br' },
  { code: 'ru-ru', label: 'Русский', flag: 'ru' },
  { code: 'sl-si', label: 'Slovenščina', flag: 'si' },
  { code: 'sr-sp', label: 'Srpski', flag: 'rs' },   // the language is sr-sp, the flag rs
  { code: 'it-it', label: 'Italiano', flag: 'it' },
  { code: 'id-id', label: 'Bahasa Indonesia', flag: 'id' },
  { code: 'lt-lt', label: 'Lietuvių', flag: 'lt' },
  { code: 'cn-cn', label: '中文', flag: 'cn' },
  { code: 'ja-jp', label: '日本語', flag: 'jp' },
  { code: 'sq-al', label: 'Shqip', flag: 'al' },
];

/** Every code that the list uses. */
export const FLAG_CODES = LANGUAGES.map((l) => l.flag);
/* what createFlag may draw */
const KNOWN = FLAG_CODES;
