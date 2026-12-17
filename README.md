[![npm version](https://badge.fury.io/js/youtube-playlist-search.svg)](https://badge.fury.io/js/youtube-playlist-search)
[![CI](https://github.com/nisevi/youtube-playlist-search/actions/workflows/ci.yml/badge.svg)](https://github.com/nisevi/youtube-playlist-search/actions/workflows/ci.yml)
[![FOSSA Status](https://app.fossa.io/api/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search.svg?type=shield)](https://app.fossa.io/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search?ref=badge_shield)

# youtube-playlist-search

Searches over the title and description of the videos in a specific YouTube playlist.

The library fetches the playlist through the [playlistItems YouTube Data API](https://developers.google.com/youtube/v3/docs/playlistItems) and filters the videos locally: a video matches when its title **or** its description contains the search term (case-insensitive, plain text, no regex).

Zero dependencies. Works in Node.js 18+ and in modern browsers (it uses the global `fetch`).

# Installation

```sh
npm install youtube-playlist-search
```

# Usage

```javascript
import search from 'youtube-playlist-search';

const { items, pageInfo } = await search('retro', {
  key: process.env.YT_API_KEY,
  playlistId: 'PLH99prTh-VPqO7ld0o2Sny6bLxpf80Js0'
});

console.log(items.map((video) => video.title));
```

Search the whole playlist instead of a single page:

```javascript
const { items } = await search('retro', {
  key: process.env.YT_API_KEY,
  playlistId: 'PLH99prTh-VPqO7ld0o2Sny6bLxpf80Js0',
  allPages: true,
  maxResults: 50
});
```

An empty term (`''`) returns every video of the page (or of the whole playlist with `allPages`).

The legacy callback style is still supported:

```javascript
search('retro', options, (err, items, pageInfo) => {
  if (err) return console.error(err);
  console.log(items);
});
```

# Options

| Option       | Type    | Default                    | Description |
|--------------|---------|----------------------------|-------------|
| `key`        | string  | —                          | **Required.** Your API key from the [Google developer console](https://console.developers.google.com/apis/credentials). |
| `playlistId` | string  | —                          | **Required.** ID of the playlist to search. |
| `maxResults` | number  | `30`                       | Items requested per page, `0` to `50`. The filter runs after fetching, so a page can return fewer matches. |
| `part`       | string  | `'snippet,contentDetails'` | `playlistItem` parts to request. Must include `snippet`. Each part costs [quota](https://developers.google.com/youtube/v3/getting-started#quota). |
| `pageToken`  | string  | —                          | Page to fetch, taken from `pageInfo.nextPageToken` / `prevPageToken` of a previous call. |
| `allPages`   | boolean | `false`                    | Follow `nextPageToken` and search the entire playlist. Each page is one API request. |
| `maxPages`   | number  | unlimited                  | Upper bound on pages fetched when `allPages` is `true`. |

# Result

The promise resolves to `{ items, pageInfo }`.

Each item has: `id`, `link`, `kind`, `etag`, `publishedAt`, `channelId`, `channelTitle`, `title`, `description`, `thumbnails`, `playlistId`, `position`.

`pageInfo` has: `totalResults`, `resultsPerPage`, `nextPageToken`, `prevPageToken`, `pagesFetched`.

Errors from the API reject the promise with an `Error` whose `message` is the API message, plus `status` (HTTP status) and `details` (the raw API error object).

TypeScript types are included.

# Migrating from 1.x

- The package is now ESM-only and requires Node.js 18+. Use `import search from 'youtube-playlist-search'`.
- The function returns a promise resolving to `{ items, pageInfo }`. Callbacks still receive `(err, items, pageInfo)` as before.
- The search term is matched as plain text. In 1.x it was used as a regular expression, so terms like `c++` threw an error and consecutive matches could be skipped.
- The title and description are matched separately, so a match can no longer span the end of the title and the start of the description.
- A `part` without `snippet` now rejects with a clear error instead of crashing.
- New `allPages` and `maxPages` options.

## License

MIT

[![FOSSA Status](https://app.fossa.io/api/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search.svg?type=large)](https://app.fossa.io/projects/git%2Bgithub.com%2Fnisevi%2Fyoutube-playlist-search?ref=badge_large)
