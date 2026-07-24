# Instagram Calm

Chrome and Microsoft Edge extension for a balanced Instagram setup:

- keeps search, profile pages, and standard post pages available
- blocks the home feed
- blocks Explore
- blocks Reels
- optionally disables DMs
- optionally adds a mindful pause on blocked surfaces
- can hide comments and related-post sections on direct post pages
- tries to hide recommendation-heavy sections on allowed pages

## Install locally

This extension uses standard Chromium Manifest V3 APIs and works in current Chrome and Microsoft Edge releases.

1. Open `chrome://extensions` in Chrome or `edge://extensions` in Microsoft Edge
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select this folder

## Run tests

```bash
npm test
```

## Run browser tests

```bash
npx playwright install chromium
npm run test:browser
```

The test suite covers:

- route blocking rules for Home, Explore, Reels, and optional DMs
- direct post-page detection
- search URL generation
- username sanitization
- pause-duration normalization
- popup settings serialization
- pause and DMs shortcut UI state
- manifest wiring for shared scripts and icon assets

The Playwright browser suite covers:

- blocked Home, Explore, Reels, and optional DMs routes
- allowed Search and direct reel/post routes
- mindful pause countdown behavior
- suggestion hiding on allowed profile-like pages
- related-post and comment hiding on direct post pages

## Current scope

This version is intentionally small and DOM-based. Instagram changes its markup often, so the route blocking is more reliable than the suggestion-hiding heuristics.
