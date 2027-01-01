/** A line of the app itself in a chat, such as "You are now connected". createChatEvent({ glyph, text, who: { name,
 * address, src }, words }) → row. With `who` the photo, the name and the words; without it the sign and the sentence
 * of C#, where a "\n" parts a title from a second line. Names and sentences can hold words of other people:
 * textContent only. */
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
