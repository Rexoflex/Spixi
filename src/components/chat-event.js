/**
 * chat-event: a line of the app itself in a chat ("You are now connected"), centred, never a bubble.
 *
 * createChatEvent({ glyph, text, who, words }) → row
 *   who    → { name, address, src }: a line about a person: the face with the small circle (`glyph`), the name, `words` below
 *   no who → the sign and `text`, C#'s whole sentence. A "\n" in it parts a title from a quiet second line; the second line keeps its
 *            "\n", so the text of the row is C#'s exact line. A leading "\n" is a line break
 * Everything is textContent: the name and the sentence can hold a stranger's words.
 */
import { icon } from './icons.js';
import { createAvatar, markFace } from './avatar.js';

const eventPart = (tag, cls, ...kids) => { const el = document.createElement(tag); el.className = cls; el.append(...kids); return el; };

export function createChatEvent({ glyph = 'heart-handshake', text = '', who = null, words = '' } = {}) {
  const chip = eventPart('div', 'chat-event__chip'), row = eventPart('div', 'chat-event', chip), sign = icon(glyph, { size: who ? 12 : 16 });
  if (who) {
    chip.classList.add('chat-event__chip--who');
    const name = eventPart('span', 'chat-event__name', who.name);
    name.dir = 'auto';
    chip.append(markFace(createAvatar({ src: who.src || null, name: who.name, address: who.address || '', size: 36 }), sign),
      eventPart('span', 'chat-event__who', name, eventPart('span', 'chat-event__sub', words)));
    return row;
  }
  const nl = text.indexOf('\n');
  if (nl >= 0) chip.dataset.lines = '';
  if (nl > 0) {
    chip.classList.add('chat-event__chip--stack');
    chip.append(eventPart('span', 'chat-event__title', sign, text.slice(0, nl)), eventPart('span', 'chat-event__sub', text.slice(nl)));
    return row;
  }
  const line = document.createElement('span');
  line.textContent = text;
  chip.append(sign, line);
  return row;
}
