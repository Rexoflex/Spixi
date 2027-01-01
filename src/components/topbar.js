/** The bar at the top of a page. createTopbar({ variant: 'root' | 'view' | 'chat', title, logo, identity: { name,
 * sub, avatar, address, online, group, agent }, onBack, backLabel, onIdentity, actions: [{ icon, label, text,
 * onClick }] }); setTopbarSub(el, text) changes the small line of a chat.
 * backLabel comes from the dictionary when it is left out. With onIdentity the name of a chat is a button. An action
 * with a `text` shows it beside its icon; `label` stays its name for a screen reader. */
import { getStrings } from './strings-runtime.js';
import { createButton } from './button.js';
import { icon } from './icons.js';
import { createAvatar } from './avatar.js';

export function createTopbar({ variant = 'view', title = '', logo = false, identity = null, onBack, strings = getStrings(), backLabel = strings.back || 'Back', onIdentity = null, actions = [] } = {}) {
  const el = document.createElement('header');
  el.className = 'c-topbar';
  el.dataset.variant = variant;

  if ((variant === 'view' || variant === 'chat') && onBack) {
    el.append(createButton({
      type: 'text', size: 44,
      icon: icon('arrow-left'),
      ariaLabel: backLabel,
      onClick: onBack,
    }));
  }

  if (variant === 'chat' && identity) {
    // A button when a tap does something; its words come from the name and the small line.
    const wrap = document.createElement(onIdentity ? 'button' : 'div');
    wrap.className = 'c-topbar__identity-wrap';
    if (onIdentity) {
      wrap.type = 'button';
      wrap.addEventListener('click', onIdentity);
    }
    wrap.append(createAvatar({
      src: identity.avatar, name: identity.name, address: identity.address,
      size: 40, online: !!identity.online,
      group: !!identity.group, // a group has the glyph of a group
      agent: !!identity.agent,
    }));
    const id = document.createElement('div');
    id.className = 'c-topbar__identity';
    const nameEl = document.createElement('span');
    nameEl.className = 'c-topbar__name';
    nameEl.textContent = identity.name || identity.address || '';
    const subEl = document.createElement('span');
    subEl.className = 'c-topbar__sub';
    subEl.setAttribute('aria-live', 'polite'); // a screen reader hears "typing…" and "Online"
    subEl.textContent = identity.sub || '';
    id.append(nameEl, subEl);
    wrap.append(id);
    el.append(wrap);
  } else {
    const titleEl = document.createElement('div');
    titleEl.className = 'c-topbar__title';
    if (variant === 'root' && logo) {
      // the sign of the app and its name
      const mark = icon('logo', { size: 28 });
      mark.classList.add('c-topbar__logo');
      const word = document.createElement('span');
      word.className = 'c-topbar__word';   // only the name of the app has its own font
      word.textContent = title || 'Spixi';
      /* The colour of the app is for this title only; the stylesheet needs a mark for that, because it cannot ask a
       * parent for its child. */
      titleEl.dataset.logotype = '';
      titleEl.append(mark, word);
    } else if (variant === 'root') {
      // A plain title has a span too: the page writes its state into it, and it is cut with dots. Not the
      // class c-topbar__word: its font is for the name of the app only.
      const word = document.createElement('span');
      word.textContent = title;
      titleEl.append(word);
    } else {
      titleEl.textContent = title;
    }
    el.append(titleEl);
  }

  if (actions.length) {
    const wrap = document.createElement('div');
    wrap.className = 'c-topbar__actions';
    for (const a of actions) {
      const hasText = a.text != null && a.text !== '';
      const btn = createButton({
        label: hasText ? a.text : undefined,
        type: hasText ? 'tonal' : 'text',
        size: hasText ? 32 : 44,
        // the size that button.css gives to an icon of a button of 32
        icon: a.icon ? icon(a.icon, hasText ? { size: 16 } : undefined) : null,
        ariaLabel: a.label,
        onClick: a.onClick,
      });
      // The limit for the width is on the ROW: on the button it would be a part of the button itself.
      if (hasText) { btn.classList.add('c-topbar__action--text'); wrap.classList.add('c-topbar__actions--text'); }
      wrap.append(btn);
    }
    el.append(wrap);
  }

  return el;
}

/** The small line: typing, online, or how many members. */
export function setTopbarSub(el, text) {
  const sub = el.querySelector('.c-topbar__sub');
  if (sub) sub.textContent = text || '';
}
