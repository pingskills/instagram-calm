(function bootstrapShared(root, factory) {
  const api = factory();
  root.InstagramCalmShared = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createSharedApi() {
  const DEFAULT_SETTINGS = {
    allowDMs: true,
    hideSuggestions: true,
    hideRelatedPosts: true,
    hideComments: false,
    enablePause: true,
    pauseSeconds: 5
  };

  const SUGGESTION_LABELS = [
    "Suggested for you",
    "Suggested",
    "Suggested profiles",
    "Suggested users"
  ];

  const RELATED_LABELS = [
    "Recommended for you",
    "More posts",
    "Related posts"
  ];

  const COMMENT_LABELS = [
    "view all comments",
    "comments",
    "comment",
    "add a comment"
  ];

  function normalizeText(value) {
    return (value || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function sanitizeUsername(value) {
    return String(value || "").trim().replace(/^@+/, "").replace(/\/+$/, "");
  }

  function buildSearchUrl(query) {
    const normalized = String(query || "").trim();
    if (!normalized) {
      return "https://www.instagram.com/explore/search/";
    }

    return `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(normalized)}`;
  }

  function isEmptySearchPage(pathname) {
    return /^\/explore\/search\/?$/.test(pathname || "");
  }

  function normalizePauseSeconds(value, fallback = DEFAULT_SETTINGS.pauseSeconds) {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }

  function getRouteType(pathname, options = {}) {
    const { allowDMs = DEFAULT_SETTINGS.allowDMs } = options;
    const path = pathname || "/";

    if (path === "/" || path === "") {
      return "home";
    }

    if (path === "/explore" || path === "/explore/") {
      return "explore";
    }

    if (path.startsWith("/explore/") && !path.startsWith("/explore/search/")) {
      return "explore";
    }

    if (path === "/reels" || path === "/reels/" || path.startsWith("/reels/")) {
      return "reels";
    }

    if (!allowDMs && (path === "/direct" || path.startsWith("/direct/"))) {
      return "blocked-dms";
    }

    return "allowed";
  }

  function isDirectPostPage(pathname) {
    return /^\/(p|reel|tv)\/[^/]+\/?$/.test(pathname || "");
  }

  function shouldBlockRoute(route) {
    return route === "home" || route === "explore" || route === "reels" || route === "blocked-dms";
  }

  function shouldHideSuggestions(settings, route) {
    return Boolean(settings.hideSuggestions) && route === "allowed";
  }

  function shouldHideRelatedPosts(settings, route) {
    return Boolean(settings.hideRelatedPosts) && route === "allowed";
  }

  function shouldHideComments(settings, route, pathname) {
    return Boolean(settings.hideComments) && route === "allowed" && isDirectPostPage(pathname);
  }

  function getOverlayCopy(route) {
    const titleMap = {
      home: "Home feed is off",
      explore: "Explore is off",
      reels: "Reels are off",
      "blocked-dms": "Messages are off",
      "empty-search": "Search is ready"
    };

    const bodyMap = {
      home: "Instagram Calm keeps the algorithmic home feed hidden. Search, profile pages, and direct post links still work.",
      explore: "Explore is one of the easiest ways to drift into recommendation loops. Use Search instead, or jump straight to a profile.",
      reels: "Reels stay blocked in balanced mode. You can still search for accounts, open profiles, and visit direct post pages.",
      "blocked-dms": "Direct Messages are disabled in the popup settings right now. Turn them back on if you need them.",
      "empty-search": "Type a search or jump straight to a profile. Instagram Calm keeps the blank search page clear until you ask for something specific."
    };

    return {
      title: titleMap[route],
      body: bodyMap[route]
    };
  }

  return {
    DEFAULT_SETTINGS,
    SUGGESTION_LABELS,
    RELATED_LABELS,
    COMMENT_LABELS,
    normalizeText,
    sanitizeUsername,
    buildSearchUrl,
    isEmptySearchPage,
    normalizePauseSeconds,
    getRouteType,
    isDirectPostPage,
    shouldBlockRoute,
    shouldHideSuggestions,
    shouldHideRelatedPosts,
    shouldHideComments,
    getOverlayCopy
  };
});
