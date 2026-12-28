/* The shared parts of the ag2 page pins. NOT a pin module. */
import { agentKit } from '../pins-ag1/b-kit.mjs';
/* one long answer that holds every part of the subset */
export const ANSWER = `# Backup report

All **three** jobs finished, *almost* full, ~~nothing~~ little ***left***. See https://a.example.com/x_y_ now.

## What I checked

- Documents: \`1,204\` files
- Photos
  - 2 files skipped
  1. first
  and more
- Settings

1. Read
2. **Clean up**

| Job | Files | Size |
|:--|---|--:|
| Documents | 1204 | 3.1 GB |
| Photos \\| more | 18930 | [all](https://b.example.org/p) |

Run this:

\`\`\`bash
cd /srv && ls -1t | tail -n 14
# not a title
\`\`\`

> Never touched.
> _Really._

---

The steps are in [the guide](https://docs.example.org/clean?a=1). Shall I?`;
/* the notation of vectors.json: the tags, and the classes that carry a meaning */
export const plainHtml = (root) => root.innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/c-agent-md__/g, '').replace(/c-code-copy__/g, '').replace(/c-code-copy/g, 'copy').replace(/ (?:dir|role|tabindex|title|aria-[\w-]+|scope|type|id)="[^"]*"/g, '')
  .replace(/ class="(?:p|h1|h2|li|mark|item|list|sub|icode|q|hr|table|scroll|code|pre)?"/g, '');
export function formatKit(h) {
  const K = agentKit(h);
  /* a page with the third argument of setAgentChat, before the first message */
  const boot = (o = {}) => K.boot({ ...o, state: null, pre(s) { if (o.state != null) s.push('setAgentChat', ...[o.state, o.offline || '0', ...(o.fmt == null ? ['1'] : o.fmt ? [o.fmt] : [])]); if (o.pre) o.pre(s); } });
  const update = (s, id, text, { edited = '1', me = 'False' } = {}) => s.push('updateMessage', id, text, 'True', 'True', 'True', me, 'False', edited, '', '', '', '', '');
  const row = (s, id) => s.d.querySelector('[data-msgid="' + id + '"]');
  const body = (s, id) => row(s, id).querySelector('.c-bubble__text');
  return { ...K, boot, update, row, body };
}
