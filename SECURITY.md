# Security Policy

## Supported versions

Only the latest major release of `youtube-playlist-search` receives security fixes.

| Version | Supported |
| ------- | --------- |
| 2.x     | Yes       |
| < 2.0   | No        |

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report it privately through GitHub instead:
[Report a vulnerability](https://github.com/nisevi/youtube-playlist-search/security/advisories/new).

Include a description of the issue, the affected version, and steps to
reproduce it if possible. You can expect an acknowledgement within 7 days.
Once a fix is released, the advisory will be published with credit to the
reporter, unless you prefer to stay anonymous.

## API keys

The library never stores or logs your YouTube API key; it only sends it to
`googleapis.com` in each request. A key used in a browser is visible to anyone
who opens the page, so restrict it to the YouTube Data API v3 and to your
website's domain. A leaked key is not a vulnerability in this library: rotate
it in the Google Cloud console.

## Dependencies

The package has no runtime dependencies. The lockfile is checked on every push
and pull request with `npm audit`, and kept up to date by Dependabot.
Dependabot pull requests, security updates included, are merged automatically
once CI passes. Code is analysed with CodeQL.
