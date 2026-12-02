import { $, $$, browser, expect } from "@wdio/globals";

const PAGE = "/shell.html";
const VIEWPORTS = [
  ["desktop", 1280, 800],
  ["phone", 375, 812],
];

async function colourOf(token) {
  return browser.execute(name => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.hidden = true;
    return colour;
  }, token);
}

async function openNavIfCollapsed() {
  const menu = $(".cs-menu");
  if (await menu.isDisplayed()) {
    await menu.click();
    await browser.waitUntil(async () => await $(".cs-nav").isDisplayed());
  }
}

async function tabTo(selector) {
  for (let presses = 0; presses < 40; presses += 1) {
    await browser.keys("Tab");
    const matched = await browser.execute(match => document.activeElement?.matches(match) === true, selector);
    if (matched) return;
  }
  throw new Error(`Tab never reached ${selector}`);
}

for (const [name, width, height] of VIEWPORTS) {
  describe(`shell at ${name} width`, () => {
    beforeEach(async () => {
      await browser.setViewport({ width, height });
      await browser.url(PAGE);
      await $(".cs-title").waitForExist();
    });

    it("top bar is 48px", async () => {
      expect(await $(".cs-topbar").getSize("height")).toBe(48);
    });

    it("page title is 20px Bricolage Grotesque", async () => {
      const title = $(".cs-title");
      expect((await title.getCSSProperty("font-size")).value).toBe("20px");
      expect(await browser.execute(el => getComputedStyle(el).fontFamily, await title)).toContain(
        "Bricolage Grotesque Variable",
      );
      const loaded = await browser.execute(() => document.fonts.check('700 20px "Bricolage Grotesque Variable"'));
      expect(loaded).toBe(true);
    });

    it("current nav item has aria-current and the raised background", async () => {
      await openNavIfCollapsed();
      const current = await $('.cs-nav-item[aria-current="page"]');
      expect(await current.isExisting()).toBe(true);
      const background = await browser.execute(el => getComputedStyle(el).backgroundColor, current);
      expect(background).toBe(await colourOf("--raised"));
    });

    it("below 768px the nav is hidden until the menu button opens it, and the page never scrolls sideways", async () => {
      const collapsed = width < 768;
      expect(await $(".cs-menu").isDisplayed()).toBe(collapsed);
      expect(await $(".cs-nav").isDisplayed()).toBe(!collapsed);
      if (collapsed) {
        expect(await $(".cs-menu").getAttribute("aria-expanded")).toBe("false");
        await $(".cs-menu").click();
        expect(await $(".cs-menu").getAttribute("aria-expanded")).toBe("true");
        expect(await $(".cs-nav").isDisplayed()).toBe(true);
      }
      const overflow = await browser.execute(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    it("a 60-character nav item truncates with an ellipsis", async () => {
      await openNavIfCollapsed();
      const text = await $(".cs-nav-item.demo-long .cs-nav-text");
      expect((await text.getText()).length).toBe(60);
      expect((await text.getCSSProperty("text-overflow")).value).toBe("ellipsis");
      const clipped = await browser.execute(el => el.scrollWidth > el.clientWidth, text);
      expect(clipped).toBe(true);
      const item = await $(".cs-nav-item.demo-long");
      expect(await item.getSize("width")).toBeLessThanOrEqual(width < 768 ? width : 220);
      for (const badge of await $$(".cs-nav-item.demo-long .cs-nav-count")) {
        const inside = await browser.execute(
          (badgeEl, itemEl) => badgeEl.getBoundingClientRect().right <= itemEl.getBoundingClientRect().right,
          badge,
          item,
        );
        expect(inside).toBe(true);
      }
    });

    it("focus ring is a 2px accent outline", async () => {
      await openNavIfCollapsed();
      await tabTo(".cs-nav-item");
      const focused = await browser.execute(() => {
        const style = getComputedStyle(document.activeElement);
        return {
          width: style.outlineWidth,
          style: style.outlineStyle,
          offset: style.outlineOffset,
          colour: style.outlineColor,
        };
      });
      const accent = await colourOf("--accent");
      expect(focused).toEqual({ width: "2px", style: "solid", offset: "2px", colour: accent });
    });
  });
}
