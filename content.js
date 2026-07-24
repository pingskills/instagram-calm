const runtime = globalThis.InstagramCalmContentRuntime.createRuntime({
  window: globalThis.window,
  document: globalThis.document,
  chrome: globalThis.chrome
});

runtime.init();
