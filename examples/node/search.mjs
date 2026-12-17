#!/usr/bin/env node
// Search a YouTube playlist from the command line.
//
// Usage:
//   YT_API_KEY=... node examples/node/search.mjs <playlistId> [term] [--all]
//
// Example:
//   YT_API_KEY=... node examples/node/search.mjs PLH99prTh-VPqO7ld0o2Sny6bLxpf80Js0 retro --all
//
// In your own project, import from the package instead:
//   import search from 'youtube-playlist-search';
import search from '../../index.js';

const args = process.argv.slice(2);
const allPages = args.includes('--all');
const [playlistId, term = ''] = args.filter((a) => a !== '--all');
const key = process.env.YT_API_KEY;

if (!key || !playlistId) {
  console.error('Usage: YT_API_KEY=... node examples/node/search.mjs <playlistId> [term] [--all]');
  process.exit(1);
}

try {
  const { items, pageInfo } = await search(term, {
    key,
    playlistId,
    maxResults: 50,
    allPages
  });

  for (const video of items) {
    console.log(`${String(video.position).padStart(4)}  ${video.title}\n      ${video.link}`);
  }

  const scope = allPages ? `whole playlist, ${pageInfo.pagesFetched} page(s)` : 'first page';
  console.log(`\n${items.length} match(es) for "${term}" (${scope}, ${pageInfo.totalResults} videos in playlist)`);
  if (!allPages && pageInfo.nextPageToken) {
    console.log('There are more videos. Add --all to search the whole playlist.');
  }
} catch (err) {
  console.error(`Error${err.status ? ' ' + err.status : ''}: ${err.message}`);
  process.exit(1);
}
