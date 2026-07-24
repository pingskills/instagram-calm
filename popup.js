const {
  DEFAULT_SETTINGS,
  sanitizeUsername,
  buildSearchUrl
} = globalThis.InstagramCalmShared;

const {
  serializePopupSettings,
  getPauseUiState,
  getMessageShortcutState
} = globalThis.InstagramCalmPopupHelpers;

const allowDMsInput = document.getElementById("allowDMs");
const hideSuggestionsInput = document.getElementById("hideSuggestions");
const hideRelatedPostsInput = document.getElementById("hideRelatedPosts");
const hideCommentsInput = document.getElementById("hideComments");
const enablePauseInput = document.getElementById("enablePause");
const pauseSecondsInput = document.getElementById("pauseSeconds");
const searchForm = document.getElementById("searchForm");
const searchQueryInput = document.getElementById("searchQuery");
const profileForm = document.getElementById("profileForm");
const usernameInput = document.getElementById("username");

init();

async function init() {
  const settings = await loadSettings();
  allowDMsInput.checked = settings.allowDMs;
  hideSuggestionsInput.checked = settings.hideSuggestions;
  hideRelatedPostsInput.checked = settings.hideRelatedPosts;
  hideCommentsInput.checked = settings.hideComments;
  enablePauseInput.checked = settings.enablePause;
  pauseSecondsInput.value = String(settings.pauseSeconds);
  if (!pauseSecondsInput.value) {
    pauseSecondsInput.value = String(DEFAULT_SETTINGS.pauseSeconds);
  }

  allowDMsInput.addEventListener("change", saveSettings);
  hideSuggestionsInput.addEventListener("change", saveSettings);
  hideRelatedPostsInput.addEventListener("change", saveSettings);
  hideCommentsInput.addEventListener("change", saveSettings);
  enablePauseInput.addEventListener("change", () => {
    syncPauseControls();
    saveSettings();
  });
  pauseSecondsInput.addEventListener("change", saveSettings);

  syncPauseControls();

  searchForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = searchQueryInput.value.trim();
    await openUrl(buildSearchUrl(query));
    window.close();
  });

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = sanitizeUsername(usernameInput.value);
    if (!username) {
      usernameInput.focus();
      return;
    }

    await openUrl(`https://www.instagram.com/${username}/`);
    window.close();
  });

  for (const button of document.querySelectorAll("[data-url]")) {
    button.addEventListener("click", async () => {
      await openUrl(button.dataset.url);
      window.close();
    });
  }

  syncMessageQuickLink();
}

function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
      resolve({ ...DEFAULT_SETTINGS, ...items });
    });
  });
}

function saveSettings() {
  chrome.storage.local.set(serializePopupSettings({
    allowDMs: allowDMsInput.checked,
    hideSuggestions: hideSuggestionsInput.checked,
    hideRelatedPosts: hideRelatedPostsInput.checked,
    hideComments: hideCommentsInput.checked,
    enablePause: enablePauseInput.checked,
    pauseSeconds: pauseSecondsInput.value
  }));

  syncMessageQuickLink();
}

function openUrl(url) {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const [activeTab] = tabs;
      if (activeTab && activeTab.id) {
        chrome.tabs.update(activeTab.id, { url }, () => resolve());
        return;
      }

      chrome.tabs.create({ url }, () => resolve());
    });
  });
}

function syncPauseControls() {
  const state = getPauseUiState(enablePauseInput.checked);
  pauseSecondsInput.disabled = state.pauseDisabled;
}

function syncMessageQuickLink() {
  const messageButton = document.querySelector('[data-url="https://www.instagram.com/direct/inbox/"]');
  if (!messageButton) {
    return;
  }

  const state = getMessageShortcutState(allowDMsInput.checked);
  messageButton.disabled = state.disabled;
  messageButton.title = state.title;
}
