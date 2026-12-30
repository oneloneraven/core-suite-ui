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
      expect(await item.getSize("width")).toBeLessThanOrEqual(width < 768 ? width : 248);
      for (const badge of await $$(".cs-nav-item.demo-long .cs-nav-count")) {
        const inside = await browser.execute(
          (badgeEl, itemEl) => badgeEl.getBoundingClientRect().right <= itemEl.getBoundingClientRect().right,
          badge,
          item,
        );
        expect(inside).toBe(true);
      }
    });

    it("a row opens its pages by keyboard, and its link is a separate stop", async () => {
      await openNavIfCollapsed();
      const pages = $(".cs-nav-children");
      expect(await pages.isDisplayed()).toBe(false);
      await tabTo(".cs-nav-toggle");
      await browser.keys("Enter");
      await pages.waitForDisplayed();
      expect(await $(".cs-nav-toggle").getAttribute("aria-expanded")).toBe("true");
      await browser.keys("Tab");
      expect(await browser.execute(() => document.activeElement?.matches(".cs-nav-row .cs-nav-item"))).toBe(true);
      await browser.keys("Tab");
      expect(await browser.execute(() => document.activeElement?.matches(".cs-nav-children .cs-nav-item"))).toBe(true);
      const overflow = await browser.execute(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    it("a quiet count looks different from one that needs attention", async () => {
      await openNavIfCollapsed();
      await $(".cs-nav-toggle").click();
      const background = selector =>
        browser.execute(match => getComputedStyle(document.querySelector(match)).backgroundColor, selector);
      expect(await background(".cs-nav-children .cs-nav-count:not(.cs-quiet)")).toBe(await colourOf("--attention"));
      expect(await background(".cs-nav-children .cs-quiet")).toBe(await colourOf("--raised"));
    });

    it("the product switcher menu is closed until opened, 260px wide and inside the viewport", async () => {
      const menu = $(".cs-switcher-menu");
      expect(await menu.isDisplayed()).toBe(false);
      await $(".cs-switcher-button").click();
      await menu.waitForDisplayed();
      const box = await browser.execute(
        el => {
          const { left, right, width: menuWidth, top } = el.getBoundingClientRect();
          const button = document.querySelector(".cs-switcher-button").getBoundingClientRect();
          return { left, right, width: Math.round(menuWidth), below: top >= button.bottom };
        },
        await menu,
      );
      expect(box.width).toBe(260);
      expect(box.below).toBe(true);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
      const onTop = await browser.execute(() => {
        const item = document.querySelector(".cs-switcher-item");
        const { left, top, width: w, height: h } = item.getBoundingClientRect();
        return item.contains(document.elementFromPoint(left + w / 2, top + h / 2));
      });
      expect(onTop).toBe(true);
    });

    it("the open switcher button takes the raised background", async () => {
      const button = $(".cs-switcher-button");
      await button.click();
      const background = await browser.execute(el => getComputedStyle(el).backgroundColor, await button);
      expect(background).toBe(await colourOf("--raised"));
    });

    it("the status shows the full text from 768px and the short label below it", async () => {
      const [text, short] = await browser.execute(() =>
        [".cs-topbar-status-text", ".cs-topbar-status-short"].map(selector => {
          const el = document.querySelector(selector);
          return { display: getComputedStyle(el).display, width: el.getBoundingClientRect().width };
        }),
      );
      expect(text.display).not.toBe("none");
      if (width < 768) {
        expect(text.width).toBeLessThanOrEqual(1);
        expect(short.display).not.toBe("none");
        expect(short.width).toBeGreaterThan(40);
      } else {
        expect(text.width).toBeGreaterThan(50);
        expect(short.display).toBe("none");
      }
      expect(await $(".cs-topbar-status .cs-dot").isDisplayed()).toBe(true);
      expect(await $(".cs-topbar-status .cs-mark").isDisplayed()).toBe(true);
      const overflow = await browser.execute(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    it("the status never overlaps its neighbours, and truncates only when it has no room", async () => {
      if (width >= 768) return;
      for (const [label, fits] of [
        ["All passing", true],
        ["3 failing", true],
        ["Not connected", true],
        ["12 repositories not connected", false],
      ]) {
        const result = await browser.execute(value => {
          const short = document.querySelector(".cs-topbar-status-short");
          short.textContent = value;
          const box = selector => document.querySelector(selector).getBoundingClientRect();
          const status = box(".cs-topbar-status");
          const label = short.getBoundingClientRect();
          const text = document.createRange();
          text.selectNodeContents(short);
          return {
            afterSwitcher: status.left >= box(".cs-switcher").right,
            beforeSearch: status.right <= box(".cs-search").left,
            labelInside: label.left >= status.left && label.right <= status.right + 0.5,
            whole: text.getBoundingClientRect().width <= label.width,
            ellipsis: getComputedStyle(short).textOverflow,
            sideways: document.documentElement.scrollWidth - window.innerWidth,
          };
        }, label);
        expect({ label, ...result }).toEqual({
          label,
          afterSwitcher: true,
          beforeSearch: true,
          labelInside: true,
          whole: fits,
          ellipsis: "ellipsis",
          sideways: 0,
        });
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
