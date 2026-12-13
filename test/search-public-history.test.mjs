import test from 'node:test';
import assert from 'node:assert/strict';
import { searchPublicHistory } from '../scripts/search-public-history.mjs';

const items = (count, offset = 0) => Array.from({ length: count }, (_, index) => ({ id: offset + index + 1 }));

function fixture(pages) {
  const calls = [];
  const warnings = [];
  const request = async url => {
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'https://api.github.com');
    assert.match(parsed.searchParams.get('q'), /is:issue author:3210448723 is:public/);
    const page = Number(parsed.searchParams.get('page'));
    calls.push(page);
    const response = pages[page - 1];
    if (!response) throw new Error('Unexpected page request: ' + page);
    return {
      json: async () => ({ incomplete_results: false, ...response.data }),
      headers: new Headers(response.next ? { link: '<https://api.github.com/search/issues?page=' + (page + 1) + '>; rel="next", <https://api.github.com/search/issues?page=10>; rel="last"' } : {}),
    };
  };
  return { calls, warnings, run: () => searchPublicHistory('issue', '3210448723', { request, warn: message => warnings.push(message) }) };
}

test('27 reported / 26 readable with no next page succeeds and warns', async () => {
  const f = fixture([{ data: { total_count: 27, items: items(26) } }]);
  assert.equal((await f.run()).length, 26);
  assert.deepEqual(f.calls, [1]);
  assert.equal(f.warnings.length, 1);
  assert.match(f.warnings[0], /issue.*26.*27/i);
});

test('matching single-page totals succeed without a warning', async () => {
  const f = fixture([{ data: { total_count: 2, items: items(2) } }]);
  assert.equal((await f.run()).length, 2);
  assert.equal(f.warnings.length, 0);
});

test('follows all next links and combines pages', async () => {
  const f = fixture([
    { data: { total_count: 3, items: items(2) }, next: true },
    { data: { total_count: 3, items: items(1, 2) } },
  ]);
  assert.deepEqual((await f.run()).map(item => item.id), [1, 2, 3]);
  assert.deepEqual(f.calls, [1, 2]);
});

test('does not stop early when a next link exists and the reported total changes', async () => {
  const f = fixture([
    { data: { total_count: 2, items: items(2) }, next: true },
    { data: { total_count: 3, items: items(1, 2) } },
  ]);
  assert.equal((await f.run()).length, 3);
  assert.deepEqual(f.calls, [1, 2]);
});

test('zero public results are a valid empty history', async () => {
  const f = fixture([{ data: { total_count: 0, items: [] } }]);
  assert.deepEqual(await f.run(), []);
  assert.equal(f.warnings.length, 0);
});

test('explicit incomplete_results still fails', async () => {
  const f = fixture([{ data: { total_count: 27, items: items(26), incomplete_results: true } }]);
  await assert.rejects(f.run(), /Incomplete GitHub issue search result.*page 1/);
});

test('more than 1000 search results still fails instead of publishing a subset', async () => {
  const f = fixture([{ data: { total_count: 1001, items: items(100) }, next: true }]);
  await assert.rejects(f.run(), /1,000/);
  assert.deepEqual(f.calls, [1]);
});

test('an empty page with a next link fails', async () => {
  const f = fixture([{ data: { total_count: 27, items: [] }, next: true }]);
  await assert.rejects(f.run(), /Empty GitHub issue search page 1/);
});

test('malformed search data fails with the search type and page', async () => {
  const f = fixture([{ data: { total_count: '27', items: items(26) } }]);
  await assert.rejects(f.run(), /Invalid GitHub issue search response.*page 1/);
});

test('a next link after page 10 fails even when the reported total is 1000', async () => {
  const f = fixture(Array.from({ length: 10 }, (_, page) => ({ data: { total_count: 1000, items: items(100, page * 100) }, next: true })));
  await assert.rejects(f.run(), /1,000/);
  assert.equal(f.calls.length, 10);
});

test('request errors propagate instead of returning a partial history', async () => {
  await assert.rejects(searchPublicHistory('issue', '3210448723', { request: async () => { throw new Error('GitHub request failed (403)'); } }), /403/);
});
