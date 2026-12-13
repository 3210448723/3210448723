export async function searchPublicHistory(type, user, { request, warn = message => console.warn('::warning::' + message) }) {
  const items = [];
  for (let page = 1; page <= 10; page++) {
    const query = new URLSearchParams({ q: `is:${type} author:${user} is:public`, per_page: '100', page: String(page), sort: 'created', order: 'asc' });
    const response = await request(`https://api.github.com/search/issues?${query}`);
    const data = await response.json();
    if (!data || !Array.isArray(data.items) || !Number.isSafeInteger(data.total_count) || data.total_count < 0 || typeof data.incomplete_results !== 'boolean') {
      throw new Error(`Invalid GitHub ${type} search response on page ${page}`);
    }
    if (data.incomplete_results) throw new Error(`Incomplete GitHub ${type} search result on page ${page}`);
    if (data.total_count > 1000) throw new Error(`GitHub ${type} search exceeds the 1,000-result limit on page ${page}`);
    items.push(...data.items);
    // total_count can include results that are no longer publicly readable.
    // Follow pagination instead of requiring that count to equal returned items.
    const hasNext = /;\s*rel="next"/i.test(response.headers.get('link') || '');
    if (!hasNext) {
      if (items.length !== data.total_count) {
        warn(`GitHub ${type} search: ${items.length} readable public items; API reports ${data.total_count} (last page ${page})`);
      }
      return items;
    }
    if (!data.items.length) throw new Error(`Empty GitHub ${type} search page ${page} has a next-page link`);
  }
  throw new Error(`GitHub ${type} search exceeds the 1,000-result pagination limit`);
}
