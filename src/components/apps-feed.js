/** The form of the list on apps.spixi.io, and how it becomes our model. Nothing is loaded here.
 * An entry: { id, name, publisher, description, category, featured, version, icon, spixiUrl, github, singleUser,
 * multiUser }; the whole: { apps, categories }. feedEntryToApp(entry, state) marks what is installed;
 * parseAppsFeed(json, state) → { apps, categories } throws on a broken text, and the caller must catch that. */

export const APPS_FEED_URL = 'https://apps.spixi.io/data/apps.json';

export function feedEntryToApp(entry, state) {
  if (!entry || typeof entry !== 'object' || entry.id == null) return null;
  const installed = !!(state && (state.apps || []).some((a) => a && a.id === entry.id));
  const caps = [];
  if (entry.multiUser) caps.push('MultiUser');
  return {
    id: entry.id,
    name: String(entry.name || ''),
    publisher: entry.publisher || '',
    description: entry.description || '',
    category: entry.category || '',
    featured: !!entry.featured,
    version: entry.version || '',
    icon: entry.icon || null,
    url: entry.spixiUrl || '',
    github: entry.github || '',
    capabilities: caps,
    installed,
  };
}

export function parseAppsFeed(json, state) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  const entries = data && Array.isArray(data.apps) ? data.apps : [];
  const cats = data && Array.isArray(data.categories) ? data.categories.filter(Boolean) : [];
  return {
    apps: entries.map((e) => feedEntryToApp(e, state)).filter(Boolean),
    categories: cats.length ? cats : undefined,
  };
}
