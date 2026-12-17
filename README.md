[![npm version](https://badge.fury.io/js/youtube-playlist-search.svg)](https://badge.fury.io/js/youtube-playlist-search)
[![CI](https://github.com/nisevi/youtube-playlist-search/actions/workflows/ci.yml/badge.svg)](https://github.com/nisevi/youtube-playlist-search/actions/workflows/ci.yml)
[![FOSSA Status](https://app.fossa.com/api/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search.svg?type=shield)](https://app.fossa.com/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search?ref=badge_shield)

# youtube-playlist-search

Searches over the title and description of the videos in a specific YouTube playlist.

The library fetches the playlist through the [playlistItems YouTube Data API](https://developers.google.com/youtube/v3/docs/playlistItems) and filters the videos locally: a video matches when its title **or** its description contains the search term (case-insensitive, plain text, no regex).

Zero dependencies. Works in Node.js 20+ and in modern browsers (it uses the global `fetch`).

## Installation

```sh
npm install youtube-playlist-search
```

## Getting an API key

1. In the [Google Cloud console](https://console.cloud.google.com/), create or select a project.
2. Enable the [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) for it.
3. In [Credentials](https://console.cloud.google.com/apis/credentials), choose **Create credentials → API key** and restrict it to **YouTube Data API v3**.

A key used in a browser app is visible to anyone who opens the page. For that case, create a separate key with the **Websites** application restriction set to your domain. Keep unrestricted keys on the server or in local scripts.

## Usage

```javascript
import search from 'youtube-playlist-search';

const { items, pageInfo } = await search('fowler', {
  key: process.env.YT_API_KEY,
  playlistId: 'PLH99prTh-VPqO7ld0o2Sny6bLxpf80Js0'
});

console.log(items.map((video) => video.title));
```

Search the whole playlist instead of a single page:

```javascript
const { items } = await search('fowler', {
  key: process.env.YT_API_KEY,
  playlistId: 'PLH99prTh-VPqO7ld0o2Sny6bLxpf80Js0',
  allPages: true,
  maxResults: 50
});
```

An empty term (`''`) returns every video of the page (or of the whole playlist with `allPages`).

The legacy callback style is still supported:

```javascript
search('fowler', options, (err, items, pageInfo) => {
  if (err) return console.error(err);
  console.log(items);
});
```

## Examples

Two runnable examples live in [`examples/`](examples). Both import the library from this repo, so they also work as a quick check of local changes.

**Command line** ([`examples/node/search.mjs`](examples/node/search.mjs)):

```sh
YT_API_KEY=your-key node examples/node/search.mjs PLH99prTh-VPqO7ld0o2Sny6bLxpf80Js0 fowler --all
```

It prints each matching video with its position and link. Without `--all`, it only searches the first page.

**Browser** ([`examples/browser/index.html`](examples/browser/index.html)): a search form with result cards and no build step. Serve the repo root and open the page:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/examples/browser/
```

Enter your API key, a playlist ID and a search text. In your own page, import the package from a CDN instead of the local file:

```javascript
import search from 'https://cdn.jsdelivr.net/npm/youtube-playlist-search@2.0.0/+esm';
```

## Options

| Option       | Type    | Default                    | Description |
|--------------|---------|----------------------------|-------------|
| `key`        | string  | —                          | **Required.** Your API key from the [Google developer console](https://console.developers.google.com/apis/credentials). |
| `playlistId` | string  | —                          | **Required.** ID of the playlist to search. |
| `maxResults` | number  | `30`                       | Items requested per page, `0` to `50`. The filter runs after fetching, so a page can return fewer matches. |
| `part`       | string  | `'snippet,contentDetails'` | `playlistItem` parts to request. Must include `snippet`. |
| `pageToken`  | string  | —                          | Page to fetch, taken from `pageInfo.nextPageToken` / `prevPageToken` of a previous call. |
| `allPages`   | boolean | `false`                    | Follow `nextPageToken` and search the entire playlist. Each page is one API request. |
| `maxPages`   | number  | unlimited                  | Upper bound on pages fetched when `allPages` is `true`. |

## Result

The promise resolves to `{ items, pageInfo }`.

Each item has: `id`, `link`, `kind`, `etag`, `publishedAt`, `channelId`, `channelTitle`, `title`, `description`, `thumbnails`, `playlistId`, `position`.

`pageInfo` has: `totalResults`, `resultsPerPage`, `nextPageToken`, `prevPageToken`, `pagesFetched`.

## Errors

API errors reject the promise (or reach the callback) with an `Error` that has:

- `message`: the API's message, with HTML tags removed.
- `status`: the HTTP status.
- `details`: the raw API error object, untouched.

Common cases:

| Status | Cause |
|--------|-------|
| `400`  | Invalid API key, or a malformed `playlistId`. |
| `403`  | The YouTube Data API is not enabled for the key's project, the key is restricted elsewhere, or the daily quota is exhausted. |
| `404`  | The playlist does not exist or is private. |

## Quota

Each call to `playlistItems` costs 1 unit of the [YouTube Data API quota](https://developers.google.com/youtube/v3/getting-started#quota), which is 10,000 units per day by default. A normal search is one call. With `allPages`, it is one call per page: a playlist of 143 videos with `maxResults: 50` costs 3 units. Use `maxPages` to cap it.

TypeScript types are included.

## Migrating from 1.x

- The package is now ESM-only and requires Node.js 20+. Use `import search from 'youtube-playlist-search'`.
- The function returns a promise resolving to `{ items, pageInfo }`. Callbacks still receive `(err, items, pageInfo)` as before.
- The search term is matched as plain text. In 1.x it was used as a regular expression, so terms like `c++` threw an error and consecutive matches could be skipped.
- The title and description are matched separately, so a match can no longer span the end of the title and the start of the description.
- A `part` without `snippet` now rejects with a clear error instead of crashing.
- New `allPages` and `maxPages` options.

## Development

```sh
npm test
```

Runs the test suite with the built-in `node --test` runner. Tests stub `fetch`, so no network or API key is needed. CI runs them on Node.js 20, 22 and 24.

## License

MIT

[![FOSSA Status](https://app.fossa.com/api/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search.svg?type=large)](https://app.fossa.com/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search?ref=badge_large)
