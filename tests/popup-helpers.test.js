const test = require("node:test");
const assert = require("node:assert/strict");

globalThis.InstagramCalmShared = require("../shared.js");
const popupHelpers = require("../popup-helpers.js");

test("popup settings serialization preserves booleans and normalizes pause seconds", () => {
  const serialized = popupHelpers.serializePopupSettings({
    allowDMs: 1,
    hideSuggestions: true,
    hideRelatedPosts: false,
    hideComments: "yes",
    enablePause: 0,
    pauseSeconds: "10"
  });

  assert.deepEqual(serialized, {
    allowDMs: true,
    hideSuggestions: true,
    hideRelatedPosts: false,
    hideComments: true,
    enablePause: false,
    pauseSeconds: 10
  });
});

test("popup settings serialization falls back for invalid pause values", () => {
  const serialized = popupHelpers.serializePopupSettings({
    allowDMs: false,
    hideSuggestions: false,
    hideRelatedPosts: true,
    hideComments: false,
    enablePause: true,
    pauseSeconds: "not-a-number"
  });

  assert.equal(serialized.pauseSeconds, globalThis.InstagramCalmShared.DEFAULT_SETTINGS.pauseSeconds);
});

test("pause UI helper disables duration selection only when pause is off", () => {
  assert.deepEqual(popupHelpers.getPauseUiState(true), { pauseDisabled: false });
  assert.deepEqual(popupHelpers.getPauseUiState(false), { pauseDisabled: true });
});

test("message shortcut helper mirrors the DMs setting", () => {
  assert.deepEqual(popupHelpers.getMessageShortcutState(true), {
    disabled: false,
    title: ""
  });

  assert.deepEqual(popupHelpers.getMessageShortcutState(false), {
    disabled: true,
    title: "Enable Direct Messages above to use this shortcut."
  });
});
