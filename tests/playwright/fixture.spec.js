const { test, expect } = require("@playwright/test");

function fixtureUrl(route, settings = {}) {
  const params = new URLSearchParams({ route, ...settings });
  return `/tests/fixtures/instagram-fixture.html?${params.toString()}`;
}

test("home route is blocked with the calm overlay", async ({ page }) => {
  await page.goto(fixtureUrl("/", { enablePause: "false" }));

  await expect(page.locator("#instagram-calm-overlay")).toBeVisible();
  await expect(page.locator("#instagram-calm-overlay h1")).toHaveText("Home feed is off");
  await expect(page.locator("#feed-section")).toBeHidden();
});

test("explore route is blocked but search route is allowed", async ({ page }) => {
  await page.goto(fixtureUrl("/explore/", { enablePause: "false" }));
  await expect(page.locator("#instagram-calm-overlay h1")).toHaveText("Explore is off");

  await page.goto(fixtureUrl("/explore/search/", { enablePause: "false" }));
  await expect(page.locator("#instagram-calm-overlay h1")).toHaveText("Search is ready");
  await expect(page.locator("#feed-section")).toBeHidden();
  await expect(page.locator("#search-helper")).toBeHidden();

  await page.goto(fixtureUrl("/explore/search/keyword/?q=campus", { enablePause: "false" }));
  await expect(page.locator("#instagram-calm-overlay")).toHaveCount(0);
  await expect(page.locator("#feed-section")).toBeVisible();
  await expect(page.locator("#search-helper")).toBeVisible();
});

test("reels feed is blocked while direct reel pages stay allowed", async ({ page }) => {
  await page.goto(fixtureUrl("/reels/", { enablePause: "false" }));
  await expect(page.locator("#instagram-calm-overlay h1")).toHaveText("Reels are off");

  await page.goto(fixtureUrl("/reel/ABC123/", { enablePause: "false" }));
  await expect(page.locator("#instagram-calm-overlay")).toHaveCount(0);
});

test("direct messages can be optionally blocked", async ({ page }) => {
  await page.goto(fixtureUrl("/direct/inbox/", { allowDMs: "false", enablePause: "false" }));
  await expect(page.locator("#instagram-calm-overlay h1")).toHaveText("Messages are off");

  await page.goto(fixtureUrl("/direct/inbox/", { allowDMs: "true", enablePause: "false" }));
  await expect(page.locator("#instagram-calm-overlay")).toHaveCount(0);
});

test("mindful pause disables actions until the countdown completes", async ({ page }) => {
  await page.goto(fixtureUrl("/", { enablePause: "true", pauseSeconds: "1" }));

  const searchButton = page.locator('#instagram-calm-overlay [data-action="search"]');
  await expect(searchButton).toBeDisabled();
  await expect(page.locator(".instagram-calm-status")).toContainText("Actions unlock in 1s");

  await expect(searchButton).toBeEnabled({ timeout: 2500 });
  await expect(page.locator(".instagram-calm-status")).toHaveText("Ready when you are.");
});

test("suggestions can be hidden on allowed profile-like pages", async ({ page }) => {
  await page.goto(fixtureUrl("/campus_club/", { hideSuggestions: "true", enablePause: "false" }));
  await expect(page.locator("#suggested-section")).toBeHidden();

  await page.goto(fixtureUrl("/campus_club/", { hideSuggestions: "false", enablePause: "false" }));
  await expect(page.locator("#suggested-section")).toBeVisible();
});

test("related posts and comments can be hidden on direct post pages", async ({ page }) => {
  await page.goto(fixtureUrl("/p/ABC123/", {
    hideRelatedPosts: "true",
    hideComments: "true",
    enablePause: "false"
  }));

  await expect(page.locator("#related-section")).toBeHidden();
  await expect(page.locator("#comment-summary")).toBeHidden();
  await expect(page.locator("#comment-form")).toBeHidden();

  await page.goto(fixtureUrl("/p/ABC123/", {
    hideRelatedPosts: "false",
    hideComments: "false",
    enablePause: "false"
  }));

  await expect(page.locator("#related-section")).toBeVisible();
  await expect(page.locator("#comment-summary")).toBeVisible();
  await expect(page.locator("#comment-form")).toBeVisible();
});
