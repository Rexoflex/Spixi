/** The sign for the kind of a file, with its ending (PDF, ZIP), for the downloads and the files of a chat.
 * createKindTile(name) → span, decoration only: the row has the name. A file and a stylesheet (file-tile.css) of its
 * own, so that a page which only needs the sign does not load more. */
import { icon } from './icons.js';
import { fileKind } from './typed-bubbles.js';   // one place that knows the kinds

export const DL_GLYPH = { image: 'photo', pdf: 'file-text', doc: 'file-text', archive: 'file-zip', audio: 'volume', video: 'player-play', code: 'code', other: 'file-isr' };
export function createKindTile(name) {
  const { family, label } = fileKind(String(name == null ? '' : name));
  const tile = document.createElement('span');
  tile.className = 'c-file-tile';
  tile.dataset.kind = family;
  tile.setAttribute('aria-hidden', 'true');
  tile.append(icon(DL_GLYPH[family] || DL_GLYPH.other, { size: 22 }));
  if (label) {
    const tag = document.createElement('em');
    tag.className = 'c-file-tile__tag';
    tag.textContent = label;
    tile.append(tag);
  }
  return tile;
}
