/* The texts of a page in the language of the user: window.SL. Every component takes getStrings() when it gets no
 * `strings`, and a text that is missing shows in English (`|| '…'`). setStrings() changes the language of an open
 * page; only the demo pages use it. */
export function getStrings() {
  return (typeof window !== 'undefined' && window.SL) || {};
}

export function setStrings(dict) {
  if (typeof window !== 'undefined') window.SL = dict || {};
  return getStrings();
}
