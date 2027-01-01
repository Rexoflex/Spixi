/** "Are you enjoying Spixi?", in a sheet. C# decides when it comes (showRatingPrompt). showRatingNudge({ host,
 * illustration, onRate, onDismiss, strings }) → the open sheet. Yes → onRate('yes'), and C# opens the store; no →
 * onRate('no'), and C# opens a mail to the support. Closed in another way it sends nothing, and C# asks again later. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { illustrationFor } from './illustrations.js';
import { createButton } from './button.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';

export function showRatingNudge({ host, illustration = '', onRate, onDismiss, strings = getStrings() } = {}) {
  const content = document.createElement('div');
  content.className = 'c-rating-nudge';

  const disc = document.createElement('div');
  disc.className = 'c-rating-nudge__disc';
  disc.setAttribute('aria-hidden', 'true');
  disc.append(icon('logo'));                     // the sign of the app, when there is no drawing

  let art = null;
  const inlineArt = illustrationFor(illustration);
  if (inlineArt) {
    /* a drawing of illustrations.js */
    art = inlineArt({ className: 'c-rating-nudge__illo' });
    disc.hidden = true;
  } else if (illustration) {
    /* The address of a picture; the sign takes its place when it does not load. No page uses it now. */
    art = document.createElement('img');
    art.className = 'c-rating-nudge__illo';
    art.src = illustration;
    art.alt = '';                                // decoration
    art.draggable = false;
    disc.hidden = true;
    art.addEventListener('error', () => { art.remove(); disc.hidden = false; }, { once: true });
  }

  const title = document.createElement('h3');
  title.className = 'c-rating-nudge__title t-heading-xs';
  title.textContent = strings.ratingTitle || 'Are you enjoying Spixi?';

  const body = document.createElement('p');
  body.className = 'c-rating-nudge__body t-body-sm';
  body.textContent = strings.ratingBody || 'Your feedback helps us make it better.';

  let used = false;                              // one answer
  const answer = (a) => {
    if (used) return;
    used = true;
    closeSheet(sheet);
    try { if (onRate) onRate(a); } catch { /* the page sends ixian:rating:<a> */ }
  };

  const yes = createButton({ label: strings.ratingYes || 'Yes, I am loving it', size: 56, width: 'full' });
  yes.addEventListener('click', () => answer('yes'));

  /* a second button in a sheet is a plain text */
  const no = createButton({ label: strings.ratingNo || 'Not so much…', type: 'text', size: 56, width: 'full' });
  no.addEventListener('click', () => answer('no'));

  if (art) content.append(art);
  content.append(disc, title, body, yes, no);

  const sheet = createSheet({ content, host, onDismiss, strings });
  sheet.classList.add('c-rating-nudge__sheet');
  // there is no title, so the name stands here
  sheet.setAttribute('aria-label', strings.ratingTitle || 'Are you enjoying Spixi?');
  openSheet(sheet);
  return sheet;
}
