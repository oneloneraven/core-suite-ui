import { $, browser, expect } from "@wdio/globals";

/**
 * @param {number} width
 * @param {string} [page]
 */
async function open(width, page = "/shell.html") {
  await browser.setViewport({ width, height: 800 });
  await browser.url(page);
}

describe("expanding navigation", () => {
  it("the toggle sits after the product and points up once open", async () => {
    await open(1280);
    const toggle = $(".cs-nav-toggle");
    const link = $(".cs-nav-row .cs-nav-item");
    expect(await toggle.getLocation("x")).toBeGreaterThan(await link.getLocation("x"));
    await link.click();
    await browser.keys("Tab");
    await browser.keys("Enter");
    await expect($(".cs-nav-children")).toBeDisplayed();
    await browser.waitUntil(
      async () => (await toggle.$("svg").getCSSProperty("transform")).value === "matrix(-1, 0, 0, -1, 0, 0)",
    );
  });

  it("a product's icon has corners of 24%", async () => {
    await open(1280);
    expect((await $(".cs-icon").getCSSProperty("border-top-left-radius")).value).toBe("24%");
  });
});

describe("the home link", () => {
  for (const [width, shown] of /** @type {[number, boolean][]} */ ([
    [767, true],
    [768, false],
  ])) {
    it(`is ${shown ? "shown" : "hidden"} at ${width}px`, async () => {
      await open(width, "/components.html");
      expect(await $(".cs-home").isDisplayed()).toBe(shown);
    });
  }
});
