/** The page "Add mini app": paste a link (ixian:fetch:url), scan a code (ixian:quickscan) or take a file
 * (ixian:selectAppFile), and below it the list of apps when `discover` is on.
 * createAppsAdd({ strings, discover, onFetchUrl(url), onScan, onPickFile, onCategory, onBrowseWeb, onLearnBuild,
 * onOpenApp }). setAddUrl(el, url) opens and fills the field, after a scan; setAddError(el, msg) says that a link is
 * not good; setAddDiscoverFeed(el, feed, opts) brings the list of apps. */
import { getStrings } from './strings-runtime.js';
import { createButton } from './button.js';
import { createAppsDiscover, setDiscoverFeed } from './apps-discover.js';
import { icon } from './icons.js';
import { unfold } from './unfold.js';

let addSeq = 0;   // ids of its own for each page: labels point at them

export function createAppsAdd({ strings = getStrings(), discover = true, onFetchUrl, onScan, onPickFile, onCategory, onBrowseWeb, onLearnBuild, onOpenApp } = {}) {
  const el = document.createElement('div');
  el.className = 'c-apps-add';
  addSeq += 1;
  const uid = 'apps-add-' + addSeq;

  /* the first line */
  const lead = document.createElement('p');
  lead.className = 'c-apps-add__lead';
  lead.textContent = strings.addLead
    || 'Add a mini app from a link, a QR code, or a file.';
  el.append(lead);

  /* The field for a link, under the tiles; closed at first. */
  const field = document.createElement('div');
  field.className = 'c-apps-add__field';
  field.id = uid + '-field';
  field.hidden = true;
  const label = document.createElement('label');
  label.className = 'c-apps-add__label';
  label.textContent = strings.appUrlLabel || 'Mini app link';
  label.setAttribute('for', uid + '-url');
  const box = document.createElement('div');
  box.className = 'c-apps-add__inputbox';
  const linkIc = icon('link', { size: 20 });
  linkIc.classList.add('c-apps-add__input-icon');
  const input = document.createElement('input');
  input.type = 'url';
  input.id = uid + '-url';
  input.className = 'c-apps-add__input';
  input.placeholder = strings.appUrlPlaceholder || 'https://…';
  box.append(linkIc, input);
  const err = document.createElement('span');
  err.className = 'c-apps-add__error';
  err.id = uid + '-err';
  err.hidden = true;
  err.setAttribute('role', 'alert');
  const errText = document.createElement('span');
  errText.className = 'c-apps-add__error-text';
  err.append(icon('alert-square-rounded', { size: 16 }), errText);   // the sign stays, setAddError changes only the text
  input.addEventListener('input', () => {
    err.hidden = true;
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  });
  const getBtn = createButton({
    label: strings.getFromUrl || 'Get app', type: 'fill', size: 56, width: 'full',
    icon: icon('download', { size: 20 }),
    onClick: () => { if (onFetchUrl) onFetchUrl(input.value.trim()); },
  });
  field.append(label, box, err, getBtn);

  /* the three tiles */
  const methods = document.createElement('div');
  methods.className = 'c-apps-add__methods';
  methods.setAttribute('role', 'group');
  methods.setAttribute('aria-label', strings.addMethods || 'Ways to add a mini app');
  const method = (kind, hub, glyph, text, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-apps-add__method';
    b.dataset.method = kind;
    const ic = document.createElement('span');
    ic.className = 'c-apps-add__method-icon';
    ic.dataset.hub = hub;
    ic.append(icon(glyph, { size: 22 }));
    const t = document.createElement('span');
    t.className = 'c-apps-add__method-label';
    t.textContent = text;
    b.append(ic, t);
    b.addEventListener('click', onClick);
    return b;
  };
  // The tile for the link opens the field and stays chosen; a second tap only puts the cursor there.
  const linkTile = method('link', '7', 'link', strings.pasteLink || 'Paste link', () => { openAddField(el); input.focus({ preventScroll: true }); });
  linkTile.setAttribute('aria-expanded', 'false');
  linkTile.setAttribute('aria-controls', field.id);
  methods.append(
    linkTile,
    method('scan', '8', 'scan', strings.scanQr || 'Scan QR', () => { if (onScan) onScan(); }),
    method('file', '10', 'file-isr', strings.pickFile || 'From file', () => { if (onPickFile) onPickFile(); }),
  );
  el.append(methods, field);

  /* the line about trust */
  const info = document.createElement('p');
  info.className = 'c-apps-add__trust';
  info.append(icon('shield-lock', { size: 18 }));
  const itext = document.createElement('span');
  itext.textContent = strings.miniAppInfo
    || 'Mini apps are lightweight web apps that run securely inside Spixi. Only add apps from sources you trust.';
  info.append(itext);
  el.append(info);

  /* The list of apps; not there with discover: false. */
  if (discover) {
    const disc = document.createElement('section');
    disc.className = 'c-apps-add__discover';
    const dTitle = document.createElement('h2');
    dTitle.className = 'c-apps-add__sectiontitle';
    dTitle.textContent = strings.discover || 'Discover';
    disc.append(dTitle, createAppsDiscover({ strings, ready: false, onCategory, onBrowseWeb, onOpen: onOpenApp }));
    el.append(disc);
  }

  /* for developers */
  if (onLearnBuild) {
    const dev = document.createElement('div');
    dev.className = 'c-apps-add__dev';
    dev.append(icon('rocket', { size: 20 }));
    const dtext = document.createElement('span');
    dtext.className = 'c-apps-add__dev-text';
    dtext.textContent = strings.devLead
      || 'Anyone can build a mini app: web-friendly tech, no backend to run.';
    dev.append(dtext);
    const learn = document.createElement('button');
    learn.type = 'button';
    learn.className = 'c-apps-add__dev-link u-hover';
    learn.textContent = strings.devLearn || 'Learn how';
    learn.addEventListener('click', onLearnBuild);
    dev.append(learn);
    el.append(dev);
  }

  return el;
}

/* Opens the field and marks its tile. It never closes it. */
function openAddField(el) {
  const field = el && el.querySelector('.c-apps-add__field');
  const tile = el && el.querySelector('.c-apps-add__method[data-method="link"]');
  const input = field && field.querySelector('.c-apps-add__input');
  /* in a low window: scroll to it when it has its height */
  const seen = () => { if (input && input.scrollIntoView) input.scrollIntoView({ block: 'nearest' }); };
  if (field && field.hidden) unfold(field, true, { done: seen }); else seen();
  if (tile) { tile.setAttribute('aria-expanded', 'true'); tile.setAttribute('data-selected', ''); }
}

/** Opens and fills the field; for a scanned code. */
export function setAddUrl(el, url) {
  const input = el && el.querySelector('.c-apps-add__input');
  openAddField(el);
  if (input) { input.value = url == null ? '' : String(url); input.focus({ preventScroll: true }); }
}

/** The list of apps has come. */
export function setAddDiscoverFeed(el, feed, opts = {}) {
  const disc = el && el.querySelector('.c-apps-discover');
  if (disc) setDiscoverFeed(disc, feed, opts);
  return el;
}

/** Says that the link is not good (showUrlError). */
export function setAddError(el, msg) {
  if (!el) return;
  const errEl = el.querySelector('.c-apps-add__error');
  const input = el.querySelector('.c-apps-add__input');
  openAddField(el);
  if (!errEl) return;
  const t = errEl.querySelector('.c-apps-add__error-text') || errEl;
  t.textContent = msg || 'That doesn’t look like a valid mini-app link.';
  errEl.hidden = false;
  if (input) {
    input.setAttribute('aria-invalid', 'true');
    if (errEl.id) input.setAttribute('aria-describedby', errEl.id);
  }
}
