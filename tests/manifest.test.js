const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const popupHtml = fs.readFileSync(path.join(root, "popup.html"), "utf8");

test("manifest wires shared logic before the content script", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.content_scripts.length, 1);
  assert.deepEqual(manifest.content_scripts[0].js, ["shared.js", "content-runtime.js", "content.js"]);
});

test("popup loads shared modules before popup.js", () => {
  const sharedIndex = popupHtml.indexOf('src="shared.js"');
  const popupHelpersIndex = popupHtml.indexOf('src="popup-helpers.js"');
  const popupIndex = popupHtml.indexOf('src="popup.js"');

  assert.notEqual(sharedIndex, -1);
  assert.notEqual(popupHelpersIndex, -1);
  assert.notEqual(popupIndex, -1);
  assert.ok(sharedIndex < popupHelpersIndex);
  assert.ok(popupHelpersIndex < popupIndex);
});

test("manifest references icon assets that exist on disk", () => {
  for (const iconPath of Object.values(manifest.icons)) {
    assert.equal(fs.existsSync(path.join(root, iconPath)), true, `${iconPath} should exist`);
  }
});

test("core extension files needed for the implemented features exist", () => {
  for (const file of [
    "shared.js",
    "content-runtime.js",
    "popup-helpers.js",
    "content.js",
    "popup.js",
    "popup.css",
    "popup.html"
  ]) {
    assert.equal(fs.existsSync(path.join(root, file)), true, `${file} should exist`);
  }
});
