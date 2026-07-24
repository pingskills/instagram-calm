const test = require("node:test");
const assert = require("node:assert/strict");

const shared = require("../shared.js");

test("default settings include all balanced-mode feature flags", () => {
  assert.deepEqual(shared.DEFAULT_SETTINGS, {
    allowDMs: true,
    hideSuggestions: true,
    hideRelatedPosts: true,
    hideComments: false,
    enablePause: true,
    pauseSeconds: 5
  });
});

test("route classification blocks only the intended surfaces", () => {
  assert.equal(shared.getRouteType("/", { allowDMs: true }), "home");
  assert.equal(shared.getRouteType("/explore/", { allowDMs: true }), "explore");
  assert.equal(shared.getRouteType("/explore/tags/campus/", { allowDMs: true }), "explore");
  assert.equal(shared.getRouteType("/reels/", { allowDMs: true }), "reels");
  assert.equal(shared.getRouteType("/reels/audio/abc/", { allowDMs: true }), "reels");
  assert.equal(shared.getRouteType("/direct/inbox/", { allowDMs: false }), "blocked-dms");

  assert.equal(shared.getRouteType("/explore/search/", { allowDMs: true }), "allowed");
  assert.equal(shared.getRouteType("/campus_debate_club/", { allowDMs: true }), "allowed");
  assert.equal(shared.getRouteType("/p/ABC123/", { allowDMs: true }), "allowed");
  assert.equal(shared.getRouteType("/direct/inbox/", { allowDMs: true }), "allowed");
});

test("direct post detection matches posts, reels, and IGTV pages only", () => {
  assert.equal(shared.isDirectPostPage("/p/ABC123/"), true);
  assert.equal(shared.isDirectPostPage("/reel/ABC123/"), true);
  assert.equal(shared.isDirectPostPage("/tv/ABC123/"), true);
  assert.equal(shared.isDirectPostPage("/reels/"), false);
  assert.equal(shared.isDirectPostPage("/campus_club/"), false);
});

test("search URL builder keeps empty search on the search surface and encodes queries", () => {
  assert.equal(shared.buildSearchUrl(""), "https://www.instagram.com/explore/search/");
  assert.equal(
    shared.buildSearchUrl("student gov"),
    "https://www.instagram.com/explore/search/keyword/?q=student%20gov"
  );
  assert.equal(
    shared.buildSearchUrl("@campus/arts"),
    "https://www.instagram.com/explore/search/keyword/?q=%40campus%2Farts"
  );
});

test("empty search page detection matches only the blank search surface", () => {
  assert.equal(shared.isEmptySearchPage("/explore/search/"), true);
  assert.equal(shared.isEmptySearchPage("/explore/search"), true);
  assert.equal(shared.isEmptySearchPage("/explore/search/keyword/"), false);
  assert.equal(shared.isEmptySearchPage("/campus_club/"), false);
});

test("username sanitizer removes leading at-signs and trailing slashes", () => {
  assert.equal(shared.sanitizeUsername("@campus_club/"), "campus_club");
  assert.equal(shared.sanitizeUsername("  @@radio_station//  "), "radio_station");
  assert.equal(shared.sanitizeUsername(""), "");
});

test("pause second normalization falls back safely", () => {
  assert.equal(shared.normalizePauseSeconds("10"), 10);
  assert.equal(shared.normalizePauseSeconds("0"), shared.DEFAULT_SETTINGS.pauseSeconds);
  assert.equal(shared.normalizePauseSeconds("abc"), shared.DEFAULT_SETTINGS.pauseSeconds);
});

test("feature gating helpers match balanced-mode behavior", () => {
  const enabled = {
    hideSuggestions: true,
    hideRelatedPosts: true,
    hideComments: true
  };

  assert.equal(shared.shouldBlockRoute("home"), true);
  assert.equal(shared.shouldBlockRoute("allowed"), false);

  assert.equal(shared.shouldHideSuggestions(enabled, "allowed"), true);
  assert.equal(shared.shouldHideSuggestions(enabled, "explore"), false);

  assert.equal(shared.shouldHideRelatedPosts(enabled, "allowed"), true);
  assert.equal(shared.shouldHideRelatedPosts({ hideRelatedPosts: false }, "allowed"), false);

  assert.equal(shared.shouldHideComments(enabled, "allowed", "/p/ABC123/"), true);
  assert.equal(shared.shouldHideComments(enabled, "allowed", "/campus_club/"), false);
  assert.equal(shared.shouldHideComments(enabled, "home", "/p/ABC123/"), false);
});

test("overlay copy exists for every blocked route", () => {
  for (const route of ["home", "explore", "reels", "blocked-dms"]) {
    const copy = shared.getOverlayCopy(route);
    assert.ok(copy.title);
    assert.ok(copy.body);
  }
});

test("overlay copy exists for the empty search surface", () => {
  const copy = shared.getOverlayCopy("empty-search");
  assert.ok(copy.title);
  assert.ok(copy.body);
});

test("label sets include the recommendation/comment markers used by the heuristics", () => {
  assert.ok(shared.SUGGESTION_LABELS.includes("Suggested for you"));
  assert.ok(shared.RELATED_LABELS.includes("More posts"));
  assert.ok(shared.COMMENT_LABELS.includes("add a comment"));
});
