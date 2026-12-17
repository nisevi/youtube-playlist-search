export interface SearchOptions {
  /** API key from the Google developer console. Required. */
  key: string;
  /** Playlist to search. Required. */
  playlistId: string;
  /** playlistItem parts; must include "snippet". Default "snippet,contentDetails". */
  part?: string;
  /** Items per page (0-50). Default 30. */
  maxResults?: number;
  /** Page to fetch (from a previous pageInfo). */
  pageToken?: string;
  /** Follow nextPageToken and search the whole playlist. Default false. */
  allPages?: boolean;
  /** Upper bound on pages fetched when allPages is true. */
  maxPages?: number;
}

export interface Video {
  id: string | undefined;
  link: string | undefined;
  kind: string;
  etag: string;
  publishedAt: string;
  channelId: string;
  channelTitle: string;
  title: string;
  description: string;
  thumbnails: Record<string, { url: string; width?: number; height?: number }>;
  playlistId: string;
  position: number;
}

export interface PageInfo {
  totalResults?: number;
  resultsPerPage?: number;
  nextPageToken?: string;
  prevPageToken?: string;
  pagesFetched: number;
}

export interface SearchResult {
  items: Video[];
  pageInfo: PageInfo;
}

export type SearchCallback = (err: Error | null, items?: Video[], pageInfo?: PageInfo) => void;

declare function youtubePlaylistSearch(term: string, opts: SearchOptions, cb?: SearchCallback): Promise<SearchResult>;

export { youtubePlaylistSearch };
export default youtubePlaylistSearch;
