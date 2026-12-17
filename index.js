const API_URL = 'https://www.googleapis.com/youtube/v3/playlistItems';

const ALLOWED_PARAMS = ['key', 'maxResults', 'part', 'playlistId', 'pageToken'];

const DEFAULTS = {
  part: 'snippet,contentDetails',
  maxResults: 30
};

function normalize(text) {
  return String(text || '').toLocaleLowerCase();
}

function matches(term, snippet) {
  if (!term) return true;
  return normalize(snippet.title).includes(term) ||
    normalize(snippet.description).includes(term);
}

function toVideo(item) {
  const snippet = item.snippet;
  const videoId = snippet.resourceId && snippet.resourceId.videoId;
  return {
    id: videoId,
    link: videoId ? 'https://www.youtube.com/watch?v=' + videoId : undefined,
    kind: item.kind,
    etag: item.etag,
    publishedAt: snippet.publishedAt,
    channelId: snippet.channelId,
    channelTitle: snippet.channelTitle,
    title: snippet.title,
    description: snippet.description,
    thumbnails: snippet.thumbnails,
    playlistId: snippet.playlistId,
    position: snippet.position
  };
}

function apiError(result, res) {
  const err = result && result.error;
  const first = err && Array.isArray(err.errors) && err.errors[0];
  const raw = (first && first.message) || (err && err.message);
  const message = (raw && String(raw).replace(/<[^>]*>/g, '').trim()) ||
    'YouTube API request failed with status ' + res.status;
  const error = new Error(message);
  error.status = res.status;
  if (err) error.details = err;
  return error;
}

async function fetchPage(params) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) query.set(k, String(v));
  }

  const res = await fetch(API_URL + '?' + query.toString(), { method: 'GET' });

  let result;
  try {
    result = await res.json();
  } catch (e) {
    if (!res.ok) throw apiError(null, res);
    throw e;
  }

  if (!res.ok || result.error) throw apiError(result, res);
  return result;
}

async function search(term, opts) {
  opts = opts || {};
  const needle = normalize(term).trim();

  const params = { ...DEFAULTS };
  for (const k of ALLOWED_PARAMS) {
    if (opts[k] !== undefined) params[k] = opts[k];
  }

  if (!String(params.part).split(',').map((p) => p.trim()).includes('snippet')) {
    throw new Error('The "part" option must include "snippet" to search titles and descriptions');
  }

  const items = [];
  let result;
  let pages = 0;
  const maxPages = opts.allPages ? (opts.maxPages || Infinity) : 1;

  do {
    result = await fetchPage(params);
    pages++;
    for (const item of result.items || []) {
      if (item.snippet && matches(needle, item.snippet)) items.push(toVideo(item));
    }
    params.pageToken = result.nextPageToken;
  } while (opts.allPages && result.nextPageToken && pages < maxPages);

  const pageInfo = {
    totalResults: result.pageInfo && result.pageInfo.totalResults,
    resultsPerPage: result.pageInfo && result.pageInfo.resultsPerPage,
    nextPageToken: result.nextPageToken,
    prevPageToken: result.prevPageToken,
    pagesFetched: pages
  };

  return { items, pageInfo };
}

/**
 * Search the videos of a YouTube playlist by title and description.
 *
 * @param {string} term  Case-insensitive text to look for. Empty returns every video.
 * @param {object} [opts]  key, playlistId, part, maxResults, pageToken, allPages, maxPages.
 * @param {function} [cb]  Optional legacy callback: (err, items, pageInfo).
 * @returns {Promise<{items: object[], pageInfo: object}>}
 */
export default function youtubePlaylistSearch(term, opts, cb) {
  if (typeof opts === 'function') {
    cb = opts;
    opts = {};
  }

  const promise = search(term, opts);

  if (typeof cb === 'function') {
    promise.then(
      ({ items, pageInfo }) => cb(null, items, pageInfo),
      (err) => cb(err)
    );
  }

  return promise;
}

export { youtubePlaylistSearch };
