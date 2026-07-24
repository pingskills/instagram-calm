(function bootstrapContentRuntime(root, factory) {
  const api = factory(root.InstagramCalmShared);
  root.InstagramCalmContentRuntime = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createContentRuntime(shared) {
  const {
    DEFAULT_SETTINGS,
    SUGGESTION_LABELS,
    RELATED_LABELS,
    COMMENT_LABELS,
    normalizeText,
    sanitizeUsername,
    buildSearchUrl,
    isEmptySearchPage: isEmptySearchPagePath,
    getRouteType: getRouteTypeForPath,
    isDirectPostPage: isDirectPostPagePath,
    shouldBlockRoute,
    shouldHideSuggestions: shouldHideSuggestionsForRoute,
    shouldHideRelatedPosts: shouldHideRelatedPostsForRoute,
    shouldHideComments: shouldHideCommentsForRoute,
    getOverlayCopy
  } = shared;

  const STYLE_ID = "instagram-calm-style";
  const OVERLAY_ID = "instagram-calm-overlay";
  const HIDDEN_CLASS = "instagram-calm-hidden";
  const SUGGESTION_HIDDEN_CLASS = "instagram-calm-suggestion-hidden";
  const COMMENT_HIDDEN_CLASS = "instagram-calm-comment-hidden";

  function createRuntime(deps = {}) {
    const runtimeWindow = deps.window || globalThis.window;
    const runtimeDocument = deps.document || runtimeWindow.document;
    const runtimeChrome = deps.chrome || globalThis.chrome;

    let settings = { ...DEFAULT_SETTINGS };
    let mutationObserver;
    let rafHandle = 0;

    async function init() {
      settings = await loadSettings();
      ensureStyles();
      installHistoryHooks();

      if (runtimeChrome?.storage?.onChanged?.addListener) {
        runtimeChrome.storage.onChanged.addListener(handleStorageChange);
      }

      mutationObserver = new runtimeWindow.MutationObserver(scheduleApply);
      mutationObserver.observe(runtimeDocument.documentElement, {
        childList: true,
        subtree: true
      });

      scheduleApply();
    }

    function loadSettings() {
      return new Promise((resolve) => {
        if (!runtimeChrome?.storage?.local?.get) {
          resolve({ ...DEFAULT_SETTINGS });
          return;
        }

        runtimeChrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
          resolve({ ...DEFAULT_SETTINGS, ...items });
        });
      });
    }

    function handleStorageChange(changes, areaName) {
      if (areaName !== "local") {
        return;
      }

      for (const [key, value] of Object.entries(changes)) {
        settings[key] = value.newValue;
      }

      ensureStyles();
      scheduleApply();
    }

    function installHistoryHooks() {
      if (runtimeWindow.__instagramCalmHistoryHooked) {
        return;
      }

      runtimeWindow.__instagramCalmHistoryHooked = true;

      const wrap = (name) => {
        const original = runtimeWindow.history[name];
        runtimeWindow.history[name] = function wrappedHistoryMethod(...args) {
          const result = original.apply(this, args);
          scheduleApply();
          return result;
        };
      };

      wrap("pushState");
      wrap("replaceState");
      runtimeWindow.addEventListener("popstate", scheduleApply);
    }

    function ensureStyles() {
      let style = runtimeDocument.getElementById(STYLE_ID);
      if (!style) {
        style = runtimeDocument.createElement("style");
        style.id = STYLE_ID;
        runtimeDocument.documentElement.appendChild(style);
      }

      style.textContent = `
        .${HIDDEN_CLASS} {
          display: none !important;
        }

        .${SUGGESTION_HIDDEN_CLASS} {
          display: none !important;
        }

        .${COMMENT_HIDDEN_CLASS} {
          display: none !important;
        }

        #${OVERLAY_ID} {
          align-items: center;
          background: linear-gradient(180deg, rgba(17, 24, 39, 0.95), rgba(31, 41, 55, 0.96));
          box-sizing: border-box;
          color: #f9fafb;
          display: flex;
          inset: 0;
          justify-content: center;
          padding: 24px;
          position: absolute;
          z-index: 2147483647;
        }

        #${OVERLAY_ID} .instagram-calm-card {
          background: rgba(17, 24, 39, 0.88);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 20px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
          max-width: 520px;
          padding: 24px;
          width: min(100%, 520px);
        }

        #${OVERLAY_ID} h1,
        #${OVERLAY_ID} p,
        #${OVERLAY_ID} label,
        #${OVERLAY_ID} button,
        #${OVERLAY_ID} input {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        #${OVERLAY_ID} h1 {
          font-size: 24px;
          line-height: 1.2;
          margin: 0 0 12px;
        }

        #${OVERLAY_ID} p {
          color: rgba(249, 250, 251, 0.82);
          line-height: 1.5;
          margin: 0 0 18px;
        }

        #${OVERLAY_ID} .instagram-calm-actions,
        #${OVERLAY_ID} .instagram-calm-profile-form {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        #${OVERLAY_ID} .instagram-calm-profile-form {
          margin-top: 18px;
        }

        #${OVERLAY_ID} .instagram-calm-status {
          color: rgba(125, 211, 252, 0.95);
          font-size: 13px;
          font-weight: 600;
          margin: 0 0 16px;
        }

        #${OVERLAY_ID} .instagram-calm-button,
        #${OVERLAY_ID} .instagram-calm-profile-form button {
          appearance: none;
          background: #f9fafb;
          border: 0;
          border-radius: 999px;
          color: #111827;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          padding: 10px 16px;
        }

        #${OVERLAY_ID} .instagram-calm-button:disabled,
        #${OVERLAY_ID} .instagram-calm-profile-form button:disabled,
        #${OVERLAY_ID} .instagram-calm-profile-form input:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        #${OVERLAY_ID} .instagram-calm-button[data-variant="ghost"] {
          background: rgba(255, 255, 255, 0.08);
          color: #f9fafb;
          outline: 1px solid rgba(255, 255, 255, 0.12);
        }

        #${OVERLAY_ID} .instagram-calm-profile-form input {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 999px;
          color: #f9fafb;
          flex: 1 1 220px;
          font-size: 14px;
          min-width: 0;
          padding: 10px 14px;
        }

        #${OVERLAY_ID} .instagram-calm-hint {
          color: rgba(255, 255, 255, 0.68);
          font-size: 13px;
          margin-top: 18px;
        }
      `;
    }

    function scheduleApply() {
      if (rafHandle) {
        return;
      }

      rafHandle = runtimeWindow.requestAnimationFrame(() => {
        rafHandle = 0;
        applyCalmMode();
      });
    }

    function applyCalmMode() {
      const route = getRouteType();
      const isEmptySearchPage = isEmptySearchPagePath(runtimeWindow.location.pathname);
      const existingOverlay = runtimeDocument.getElementById(OVERLAY_ID);

      if (shouldBlockRoute(route)) {
        hideBlockedRoute(route, existingOverlay);
        return;
      }

      clearOverlay();
      revealMainChildren();
      revealSuggestionContainers();
      revealCommentContainers();

      if (isEmptySearchPage) {
        hideEmptySearchRecommendations();
        return;
      }

      if (shouldHideSuggestionsForRoute(settings, route)) {
        hideSuggestions();
      }

      if (shouldHideRelatedPostsForRoute(settings, route)) {
        hideRelatedPosts();
      }

      if (shouldHideCommentsForRoute(settings, route, runtimeWindow.location.pathname)) {
        hideComments();
      }
    }

    function getRouteType() {
      return getRouteTypeForPath(runtimeWindow.location.pathname, { allowDMs: settings.allowDMs });
    }

    function getMainElement() {
      return runtimeDocument.querySelector("main[role='main'], main");
    }

    function hideBlockedRoute(route, existingOverlay) {
      const main = getMainElement();
      if (!main) {
        return;
      }

      main.style.position = "relative";

      for (const child of Array.from(main.children)) {
        if (child.id !== OVERLAY_ID) {
          child.classList.add(HIDDEN_CLASS);
        }
      }

      if (existingOverlay && existingOverlay.dataset.route === route) {
        return;
      }

      clearOverlay();
      main.appendChild(buildOverlay(route));
    }

    function clearOverlay() {
      const overlay = runtimeDocument.getElementById(OVERLAY_ID);
      if (overlay) {
        overlay.remove();
      }
    }

    function revealMainChildren() {
      const main = getMainElement();
      if (!main) {
        return;
      }

      for (const child of Array.from(main.children)) {
        child.classList.remove(HIDDEN_CLASS);
      }
    }

    function buildOverlay(route) {
      const overlay = runtimeDocument.createElement("div");
      overlay.id = OVERLAY_ID;
      overlay.dataset.route = route;

      const copy = getOverlayCopy(route);

      overlay.innerHTML = `
        <div class="instagram-calm-card">
          <h1>${copy.title}</h1>
          <p>${copy.body}</p>
          <p class="instagram-calm-status"></p>
          <div class="instagram-calm-actions">
            <button class="instagram-calm-button" data-action="search" type="button">Open Search</button>
            ${settings.allowDMs ? '<button class="instagram-calm-button" data-action="messages" data-variant="ghost" type="button">Messages</button>' : ""}
            <button class="instagram-calm-button" data-action="notifications" data-variant="ghost" type="button">Notifications</button>
          </div>
          <form class="instagram-calm-profile-form" data-form="search">
            <input aria-label="Instagram search" name="query" placeholder="Search Instagram" spellcheck="false" type="text" />
            <button type="submit">Search</button>
          </form>
          <form class="instagram-calm-profile-form">
            <input aria-label="Instagram username" name="username" placeholder="Go to a profile by username" spellcheck="false" type="text" />
            <button type="submit">Open Profile</button>
          </form>
          <p class="instagram-calm-hint">Tip: Search, profiles, and direct post links still work in balanced mode. Home, Explore, and Reels do not.</p>
        </div>
      `;

      overlay.querySelector('[data-action="search"]').addEventListener("click", () => openSearch());

      const messagesButton = overlay.querySelector('[data-action="messages"]');
      if (messagesButton) {
        messagesButton.addEventListener("click", () => {
          runtimeWindow.location.href = "https://www.instagram.com/direct/inbox/";
        });
      }

      overlay.querySelector('[data-action="notifications"]').addEventListener("click", () => {
        runtimeWindow.location.href = "https://www.instagram.com/accounts/activity/";
      });

      overlay.querySelector('[data-form="search"]').addEventListener("submit", (event) => {
        event.preventDefault();
        const input = overlay.querySelector('input[name="query"]');
        openSearch(input.value);
      });

      overlay.querySelector('form:not([data-form="search"])').addEventListener("submit", (event) => {
        event.preventDefault();
        const input = overlay.querySelector('input[name="username"]');
        const username = sanitizeUsername(input.value);
        if (!username) {
          input.focus();
          return;
        }

        runtimeWindow.location.href = `https://www.instagram.com/${username}/`;
      });

      setupMindfulPause(overlay);

      return overlay;
    }

    function openSearch(query = "") {
      runtimeWindow.location.href = buildSearchUrl(query);
    }

    function hideEmptySearchRecommendations() {
      const main = getMainElement();
      if (!main) {
        return;
      }

      for (const child of Array.from(main.children)) {
        if (child.querySelector("form, input, textarea")) {
          continue;
        }

        const linkCount = child.querySelectorAll("a").length;
        const mediaCount = child.querySelectorAll("img, video").length;
        if (linkCount >= 1 || mediaCount >= 1) {
          child.classList.add(HIDDEN_CLASS);
        }
      }
    }

    function hideSuggestions() {
      const candidates = Array.from(runtimeDocument.querySelectorAll("h1, h2, h3, h4, span, div"));

      for (const candidate of candidates) {
        if (candidate.closest(`#${OVERLAY_ID}`)) {
          continue;
        }

        const text = normalizeText(candidate.textContent);
        if (!text || text.length > 32) {
          continue;
        }

        if (!SUGGESTION_LABELS.some((label) => text === normalizeText(label))) {
          continue;
        }

        const container = findHideableContainer(candidate);
        if (container && !container.closest(`#${OVERLAY_ID}`)) {
          container.classList.add(SUGGESTION_HIDDEN_CLASS);
        }
      }
    }

    function hideRelatedPosts() {
      hideLabeledSections(RELATED_LABELS, SUGGESTION_HIDDEN_CLASS);
    }

    function hideComments() {
      hideCommentInputs();
      hideCommentButtons();
      hideLabeledSections(COMMENT_LABELS, COMMENT_HIDDEN_CLASS, { exact: false, withinArticle: true });
    }

    function revealSuggestionContainers() {
      for (const element of runtimeDocument.querySelectorAll(`.${SUGGESTION_HIDDEN_CLASS}`)) {
        element.classList.remove(SUGGESTION_HIDDEN_CLASS);
      }
    }

    function revealCommentContainers() {
      for (const element of runtimeDocument.querySelectorAll(`.${COMMENT_HIDDEN_CLASS}`)) {
        element.classList.remove(COMMENT_HIDDEN_CLASS);
      }
    }

    function hideLabeledSections(labels, className, options = {}) {
      const { exact = true, withinArticle = false } = options;
      const normalizedLabels = labels.map(normalizeText);
      const candidates = Array.from(runtimeDocument.querySelectorAll("h1, h2, h3, h4, span, div, a, button"));

      for (const candidate of candidates) {
        if (candidate.closest(`#${OVERLAY_ID}`)) {
          continue;
        }

        if (withinArticle && !candidate.closest("article")) {
          continue;
        }

        const text = normalizeText(candidate.textContent);
        if (!text || text.length > 40) {
          continue;
        }

        const matches = normalizedLabels.some((label) => (exact ? text === label : text.includes(label)));
        if (!matches) {
          continue;
        }

        const container = findHideableContainer(candidate);
        if (container && !container.closest(`#${OVERLAY_ID}`)) {
          container.classList.add(className);
        }
      }
    }

    function hideCommentInputs() {
      const inputs = Array.from(runtimeDocument.querySelectorAll("textarea, input"));
      for (const input of inputs) {
        const label = normalizeText(input.getAttribute("aria-label") || input.getAttribute("placeholder"));
        if (!label || !COMMENT_LABELS.some((commentLabel) => label.includes(commentLabel))) {
          continue;
        }

        const container = input.closest("form, section, article") || input;
        container.classList.add(COMMENT_HIDDEN_CLASS);
      }
    }

    function hideCommentButtons() {
      const controls = Array.from(runtimeDocument.querySelectorAll("button, a, div[role='button']"));
      for (const control of controls) {
        const label = normalizeText(control.getAttribute("aria-label") || control.getAttribute("title") || control.textContent);
        if (!label || !COMMENT_LABELS.some((commentLabel) => label.includes(commentLabel))) {
          continue;
        }

        if (control.closest(`#${OVERLAY_ID}`)) {
          continue;
        }

        control.classList.add(COMMENT_HIDDEN_CLASS);
      }
    }

    function setupMindfulPause(overlay) {
      const status = overlay.querySelector(".instagram-calm-status");
      const controls = overlay.querySelectorAll("button, input");

      if (!settings.enablePause || settings.pauseSeconds <= 0) {
        if (status) {
          status.textContent = "Balanced mode is active. Choose your next step intentionally.";
        }
        return;
      }

      let remaining = settings.pauseSeconds;
      setControlsDisabled(controls, true);
      status.textContent = `Take a breath. Actions unlock in ${remaining}s.`;

      const intervalId = runtimeWindow.setInterval(() => {
        if (!runtimeDocument.body.contains(overlay)) {
          runtimeWindow.clearInterval(intervalId);
          return;
        }

        remaining -= 1;
        if (remaining <= 0) {
          runtimeWindow.clearInterval(intervalId);
          setControlsDisabled(controls, false);
          status.textContent = "Ready when you are.";
          return;
        }

        status.textContent = `Take a breath. Actions unlock in ${remaining}s.`;
      }, 1000);
    }

    function setControlsDisabled(controls, disabled) {
      for (const control of controls) {
        control.disabled = disabled;
      }
    }

    function findHideableContainer(start) {
      let node = start;

      while (node && node !== runtimeDocument.body) {
        if (node.matches("section, li, ul, aside")) {
          return node;
        }

        const linkCount = node.querySelectorAll("a").length;
        const mediaCount = node.querySelectorAll("img, video").length;
        if ((linkCount >= 2 || mediaCount >= 1) && node.children.length <= 14) {
          return node;
        }

        node = node.parentElement;
      }

      return null;
    }

    return {
      init,
      applyCalmMode,
      loadSettings,
      openSearch,
      getRouteType,
      getMainElement,
      isDirectPostPage: () => isDirectPostPagePath(runtimeWindow.location.pathname),
      getSettings: () => ({ ...settings })
    };
  }

  return {
    createRuntime
  };
});
