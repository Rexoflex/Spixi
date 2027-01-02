/* Switches for changes that are only in the pages; all others come from C#. A name that is not in the list is OFF. */

export const V1_RELEASE_DEFAULTS = { groupavatars: false };

export function v1Flag(name) {
  return Object.prototype.hasOwnProperty.call(V1_RELEASE_DEFAULTS, name) && V1_RELEASE_DEFAULTS[name] === true;
}
