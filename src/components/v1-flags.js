/* Switches for changes that are only in the pages; all others come from C#. The bundle is the same in every build,
 * so a developer build is known by `<html data-p1>`, which the head of a page sets when `*SL{SpixiP1}` is '1'. There
 * every switch is ON. A release takes the value of V1_RELEASE_DEFAULTS, and a name that is not in it is OFF. When
 * p1.js goes, this needs another sign for a developer build. */

export const V1_RELEASE_DEFAULTS = { groupavatars: false };

export function v1Flag(name, doc = (typeof document !== 'undefined' ? document : null)) {
  try {
    if (doc && doc.documentElement && doc.documentElement.hasAttribute('data-p1')) return true;
  } catch (e) { /* no page (a test in Node): the value of a release */ }
  return Object.prototype.hasOwnProperty.call(V1_RELEASE_DEFAULTS, name) && V1_RELEASE_DEFAULTS[name] === true;
}
