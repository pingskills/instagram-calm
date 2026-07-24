(function bootstrapPopupHelpers(root, factory) {
  const api = factory(root.InstagramCalmShared);
  root.InstagramCalmPopupHelpers = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createPopupHelpers(shared) {
  function serializePopupSettings(values) {
    return {
      allowDMs: Boolean(values.allowDMs),
      hideSuggestions: Boolean(values.hideSuggestions),
      hideRelatedPosts: Boolean(values.hideRelatedPosts),
      hideComments: Boolean(values.hideComments),
      enablePause: Boolean(values.enablePause),
      pauseSeconds: shared.normalizePauseSeconds(values.pauseSeconds)
    };
  }

  function getPauseUiState(enablePause) {
    return {
      pauseDisabled: !enablePause
    };
  }

  function getMessageShortcutState(allowDMs) {
    return {
      disabled: !allowDMs,
      title: allowDMs ? "" : "Enable Direct Messages above to use this shortcut."
    };
  }

  return {
    serializePopupSettings,
    getPauseUiState,
    getMessageShortcutState
  };
});
