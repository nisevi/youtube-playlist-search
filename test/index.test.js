import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import search from '../index.js';

const realFetch = globalThis.fetch;
let calls;

function item(id, title, description = '') {
  return {
    kind: 'youtube#playlistItem',
    etag: 'etag-' + id,
    snippet: {
      title,
      description,
      publishedAt: '2020-01-01T00:00:00Z',
      channelId: 'ch',
      channelTitle: 'Channel',
      thumbnails: {},
      playlistId: 'PL1',
      position: 0,
      resourceId: { videoId: id }
    }
  };
}

function page(items, extra = {}) {
  return { pageInfo: { totalResults: items.length, resultsPerPage: 30 }, items, ...extra };
}

// responses: array of { status, body } returned in order.
function stub(responses) {
  calls = [];
  let i = 0;
  globalThis.fetch = async (url) => {
    calls.push(new URL(url));
    const r = responses[Math.min(i++, responses.length - 1)];
    const status = r.status || 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => {
        if (typeof r.body === 'string') throw new SyntaxError('Unexpected token');
        return r.body;
      }
    };
  };
}

const opts = { key: 'K', playlistId: 'PL1' };

beforeEach(() => { calls = []; });
afterEach(() => { globalThis.fetch = realFetch; });

test('consecutive matching items are all returned (regex g-flag bug)', async () => {
  stub([{ body: page([item('a', 'Scrum one'), item('b', 'Scrum two'), item('c', 'scrum three')]) }]);
  const { items } = await search('scrum', opts);
  assert.deepEqual(items.map((v) => v.id), ['a', 'b', 'c']);
});

test('regex metacharacters in the term are treated literally', async () => {
  stub([{ body: page([item('a', 'Learn C++ fast'), item('b', 'Learn C fast'), item('c', 'f(x) explained')]) }]);
  assert.deepEqual((await search('c++', opts)).items.map((v) => v.id), ['a']);
  assert.deepEqual((await search('(', opts)).items.map((v) => v.id), ['c']);
  assert.deepEqual((await search('.', opts)).items.map((v) => v.id), []);
});

test('does not match across the title/description boundary', async () => {
  stub([{ body: page([item('a', 'Daily stand', 'up meeting')]) }]);
  assert.equal((await search('standup', opts)).items.length, 0);
  assert.equal((await search('up meet', opts)).items.length, 1);
});

test('matches title or description, case-insensitively', async () => {
  stub([{ body: page([item('a', 'Intro', 'All about RETROS'), item('b', 'Retro tips'), item('c', 'Other')]) }]);
  assert.deepEqual((await search('retro', opts)).items.map((v) => v.id), ['a', 'b']);
});

test('empty term returns every item', async () => {
  stub([{ body: page([item('a', 'One'), item('b', 'Two')]) }]);
  assert.equal((await search('', opts)).items.length, 2);
});

test('maps item fields and page info', async () => {
  stub([{ body: page([item('abc', 'Title', 'Desc')], { nextPageToken: 'N', prevPageToken: 'P' }) }]);
  const { items, pageInfo } = await search('', opts);
  assert.equal(items[0].link, 'https://www.youtube.com/watch?v=abc');
  assert.equal(items[0].title, 'Title');
  assert.equal(items[0].etag, 'etag-abc');
  assert.deepEqual(pageInfo, {
    totalResults: 1, resultsPerPage: 30, nextPageToken: 'N', prevPageToken: 'P', pagesFetched: 1
  });
});

test('builds the request with defaults, allowed options only and no q', async () => {
  stub([{ body: page([]) }]);
  await search('scrum', { ...opts, pageToken: 'TOK', maxResults: 10, bogus: 'x' });
  const url = calls[0];
  assert.equal(url.origin + url.pathname, 'https://www.googleapis.com/youtube/v3/playlistItems');
  assert.equal(url.searchParams.get('key'), 'K');
  assert.equal(url.searchParams.get('playlistId'), 'PL1');
  assert.equal(url.searchParams.get('pageToken'), 'TOK');
  assert.equal(url.searchParams.get('maxResults'), '10');
  assert.equal(url.searchParams.get('part'), 'snippet,contentDetails');
  assert.equal(url.searchParams.has('q'), false);
  assert.equal(url.searchParams.has('bogus'), false);
});

test('fetches a single page by default even when there are more', async () => {
  stub([{ body: page([item('a', 'x')], { nextPageToken: 'N' }) }]);
  const { pageInfo } = await search('', opts);
  assert.equal(calls.length, 1);
  assert.equal(pageInfo.nextPageToken, 'N');
});

test('allPages follows nextPageToken through the whole playlist', async () => {
  stub([
    { body: page([item('a', 'scrum 1'), item('b', 'other')], { nextPageToken: 'P2' }) },
    { body: page([item('c', 'scrum 2')], { nextPageToken: 'P3' }) },
    { body: page([item('d', 'Scrum 3')]) }
  ]);
  const { items, pageInfo } = await search('scrum', { ...opts, allPages: true });
  assert.deepEqual(items.map((v) => v.id), ['a', 'c', 'd']);
  assert.equal(calls.length, 3);
  assert.equal(calls[1].searchParams.get('pageToken'), 'P2');
  assert.equal(calls[2].searchParams.get('pageToken'), 'P3');
  assert.equal(pageInfo.pagesFetched, 3);
  assert.equal(pageInfo.nextPageToken, undefined);
});

test('maxPages caps allPages', async () => {
  stub([{ body: page([item('a', 'x')], { nextPageToken: 'MORE' }) }]);
  const { pageInfo } = await search('', { ...opts, allPages: true, maxPages: 2 });
  assert.equal(calls.length, 2);
  assert.equal(pageInfo.nextPageToken, 'MORE');
});

test('rejects with the API error message', async () => {
  stub([{ status: 400, body: { error: { code: 400, message: 'top', errors: [{ message: 'API key not valid' }] } } }]);
  await assert.rejects(search('', opts), (err) => err.message === 'API key not valid' && err.status === 400);
});

test('falls back to error.message when errors[] is missing', async () => {
  stub([{ status: 403, body: { error: { code: 403, message: 'Quota exceeded' } } }]);
  await assert.rejects(search('', opts), /Quota exceeded/);
});

test('strips HTML tags from API error messages', async () => {
  stub([{ status: 404, body: { error: { errors: [{
    message: "The playlist identified with the request's <code>playlistId</code> parameter cannot be found."
  }] } } }]);
  await assert.rejects(search('', opts), (err) =>
    err.message === "The playlist identified with the request's playlistId parameter cannot be found." &&
    err.status === 404 &&
    err.details.errors[0].message.includes('<code>'));
});

test('rejects on a non-2xx response without a JSON body', async () => {
  stub([{ status: 502, body: '<html>Bad gateway</html>' }]);
  await assert.rejects(search('', opts), (err) => /status 502/.test(err.message) && err.status === 502);
});

test('rejects when part does not include snippet', async () => {
  stub([{ body: page([]) }]);
  await assert.rejects(search('', { ...opts, part: 'contentDetails' }), /snippet/);
  assert.equal(calls.length, 0);
});

test('skips items without a snippet', async () => {
  stub([{ body: page([{ kind: 'youtube#playlistItem' }, item('a', 'ok')]) }]);
  assert.deepEqual((await search('', opts)).items.map((v) => v.id), ['a']);
});

test('legacy callback receives (null, items, pageInfo)', async () => {
  stub([{ body: page([item('a', 'scrum')]) }]);
  const args = await new Promise((resolve) => search('scrum', opts, (...a) => resolve(a)));
  assert.equal(args[0], null);
  assert.equal(args[1][0].id, 'a');
  assert.equal(args[2].pagesFetched, 1);
});

test('legacy callback receives the error', async () => {
  stub([{ status: 400, body: { error: { message: 'bad' } } }]);
  const err = await new Promise((resolve) => search('', opts, (e) => resolve(e)));
  assert.match(err.message, /bad/);
});

test('callback as second argument still works', async () => {
  stub([{ body: page([]) }]);
  const err = await new Promise((resolve) => search('', (e) => resolve(e)));
  assert.equal(err, null);
});
