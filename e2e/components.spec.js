import { $, $$, browser, expect } from "@wdio/globals";

const PAGE = "/components.html";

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

async function heights(selector) {
  return browser.execute(
    match => [...document.querySelectorAll(match)].map(el => Math.round(el.getBoundingClientRect().height)),
    selector,
  );
}

async function cdp(command, params) {
  const { hostname, port, path = "/" } = browser.options;
  const base = `http://${hostname}:${port}${path === "/" ? "" : path}`;
  const response = await fetch(`${base}/session/${browser.sessionId}/goog/cdp/execute`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ cmd: command, params }),
  });
  if (!response.ok) throw new Error(`${command} failed: ${await response.text()}`);
}

/** Where each count in the navigation ends, with one on a plain, an expanding and a nested row. */
async function countEnds() {
  await browser.setViewport({ width: 1280, height: 800 });
  await browser.url("/shell.html");
  await $(".cs-nav-toggle").click();
  await $(".cs-nav-children").waitForDisplayed();
  return browser.execute(() => {
    document
      .querySelector(".cs-nav-row .cs-nav-item")
      ?.insertAdjacentHTML("beforeend", '<span class="cs-nav-count">1</span>');
    return [...document.querySelectorAll(".cs-nav .cs-nav-count:last-child")].map(count =>
      Math.round(count.getBoundingClientRect().right),
    );
  });
}

async function load(width, height) {
  await browser.setViewport({ width, height });
  await browser.url(PAGE);
  await $(".cs-title").waitForExist();
}

describe("components at desktop width", () => {
  beforeEach(async () => {
    await load(1280, 800);
  });

  it("buttons are 32px, small buttons 28px", async () => {
    const regular = await heights(".cs-button:not(.cs-small)");
    const small = await heights(".cs-button.cs-small");
    expect(regular.length).toBeGreaterThan(3);
    expect(small.length).toBeGreaterThan(1);
    expect(new Set(regular)).toEqual(new Set([32]));
    expect(new Set(small)).toEqual(new Set([28]));
  });

  it("segments are 28px", async () => {
    expect(new Set(await heights(".cs-segmented button"))).toEqual(new Set([28]));
  });

  it("table rows are between 34 and 40px", async () => {
    const rows = await heights(".cs-table tbody tr");
    expect(rows.length).toBeGreaterThan(8);
    for (const row of rows) {
      expect(row).toBeGreaterThanOrEqual(34);
      expect(row).toBeLessThanOrEqual(40);
    }
  });

  it("a 60-character repository name truncates and the row action stays visible", async () => {
    const cell = await $("#long-row .cs-truncate");
    expect((await cell.getText()).length).toBe(60);
    expect((await cell.getCSSProperty("text-overflow")).value).toBe("ellipsis");
    expect(await browser.execute(el => el.scrollWidth > el.clientWidth, cell)).toBe(true);
    const action = await $("#long-row .cs-actions .cs-button");
    expect(await action.isDisplayed()).toBe(true);
    const inside = await browser.execute(
      (button, scroller) => button.getBoundingClientRect().right <= scroller.getBoundingClientRect().right,
      action,
      await $("#needs-you .cs-scroll"),
    );
    expect(inside).toBe(true);
  });

  it("numeric cells use tabular figures and action cells are right-aligned", async () => {
    const [num] = await $$("#needs-you td.cs-num");
    expect(await browser.execute(el => getComputedStyle(el).fontVariantNumeric, num)).toContain("tabular-nums");
    const [actions] = await $$("#needs-you td.cs-actions");
    expect((await actions.getCSSProperty("text-align")).value).toBe("right");
  });

  it("a hovered row takes the raised background", async () => {
    const [row] = await $$("#needs-you tbody tr");
    await row.moveTo();
    const background = await browser.execute(el => getComputedStyle(el.querySelector("td")).backgroundColor, row);
    expect(background).toBe(await colourOf("--raised"));
  });

  it("segmented pressed button has the text fill", async () => {
    const pressed = await $('.cs-segmented button[aria-pressed="true"]');
    const background = await browser.execute(el => getComputedStyle(el).backgroundColor, pressed);
    expect(background).toBe(await colourOf("--text"));
    const [idle] = await $$('.cs-segmented button[aria-pressed="false"]');
    expect(await browser.execute(el => getComputedStyle(el).backgroundColor, idle)).not.toBe(await colourOf("--text"));
  });

  it("check cells carry their state in the accessible name", async () => {
    const checks = await $$("button.cs-check");
    expect(checks.length).toBeGreaterThan(20);
    for (const check of checks) {
      expect(await check.getAttribute("aria-label")).toMatch(/(Pass|Fail|Unknown|Doesn't apply|Excepted)$/);
    }
    const states = await browser.execute(() =>
      [".cs-pass", ".cs-fail", ".cs-unknown", ".cs-na", ".cs-excepted"].map(
        name => document.querySelector(`button.cs-check${name}`) !== null,
      ),
    );
    expect(states).toEqual([true, true, true, true, true]);
    const size = await browser.execute(() => {
      const box = document.querySelector("button.cs-check").getBoundingClientRect();
      return [Math.round(box.width), Math.round(box.height)];
    });
    expect(size).toEqual([26, 22]);
  });

  it("a failing check sits on a danger tint", async () => {
    const fail = await $("button.cs-check.cs-fail");
    expect(await browser.execute(el => getComputedStyle(el).color, fail)).toBe(await colourOf("--danger"));
  });

  it("the side panel sits beside the grid from 1024px", async () => {
    const beside = await browser.execute(() => {
      const side = document.querySelector(".cs-side").getBoundingClientRect();
      const grid = document.querySelector(".cs-split > :first-child").getBoundingClientRect();
      return side.left >= grid.right - 1 && Math.abs(side.top - grid.top) < 2;
    });
    expect(beside).toBe(true);
  });

  it("the stat tiles form one row of four", async () => {
    const tops = await browser.execute(() =>
      [...document.querySelectorAll(".cs-stats .cs-stat")].map(el => Math.round(el.getBoundingClientRect().top)),
    );
    expect(tops.length).toBe(4);
    expect(new Set(tops).size).toBe(1);
    const [value] = await $$(".cs-stat-value");
    expect((await value.getCSSProperty("font-size")).value).toBe("22px");
  });

  it("the fire rule is 32 by 3px with the fire gradient", async () => {
    const rule = await $(".cs-fire-rule");
    expect(await rule.getSize()).toEqual({ width: 32, height: 3 });
    expect(await browser.execute(el => getComputedStyle(el).backgroundImage, rule)).toContain("linear-gradient");
  });

  it("the current tab is underlined in the product colour, or the text colour", async () => {
    const fallback = await $('#tabs-plain .cs-tab[aria-current="page"]');
    expect(await fallback.getSize("height")).toBe(36);
    expect(await browser.execute(el => getComputedStyle(el).borderBottomWidth, fallback)).toBe("2px");
    expect(await browser.execute(el => getComputedStyle(el).borderBottomColor, fallback)).toBe(
      await colourOf("--text"),
    );
    const product = await $('#tabs-product .cs-tab[aria-current="page"]');
    expect(await browser.execute(el => getComputedStyle(el).borderBottomColor, product)).toBe(await colourOf("--gold"));
    const [other] = await $$("#tabs-plain .cs-tab:not([aria-current])");
    expect(await browser.execute(el => getComputedStyle(el).borderBottomColor, other)).toBe("rgba(0, 0, 0, 0)");
  });

  it("inputs are 32px and the key column is 160px", async () => {
    expect(new Set(await heights("input.cs-input"))).toEqual(new Set([32]));
    const [key] = await $$("#what-deploys dt");
    expect(await key.getSize("width")).toBe(160);
    expect(await $(".cs-error").isDisplayed()).toBe(true);
    expect(await $(".cs-hint").isDisplayed()).toBe(true);
  });

  it("buttons and fields show the 2px accent focus ring", async () => {
    for (const selector of [".cs-button", ".cs-input", ".cs-segmented button", "button.cs-check", ".cs-tab"]) {
      await browser.keys("Shift");
      await browser.execute(match => document.querySelector(match).focus(), selector);
      const outline = await browser.execute(() => {
        const style = getComputedStyle(document.activeElement);
        return [style.outlineWidth, style.outlineStyle, style.outlineColor];
      });
      expect(outline).toEqual(["2px", "solid", await colourOf("--accent")]);
    }
  });
});

describe("components at phone width", () => {
  beforeEach(async () => {
    await load(375, 812);
  });

  it("wide table scrolls inside its panel", async () => {
    const scroller = await $("#needs-you .cs-scroll");
    expect(await browser.execute(el => el.scrollWidth > el.clientWidth, scroller)).toBe(true);
    expect((await scroller.getCSSProperty("overflow-x")).value).toBe("auto");
    const overflow = await browser.execute(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  it("the grid scrolls inside its panel and the side panel sits below it", async () => {
    const scroller = await $("#grid .cs-scroll");
    expect(await browser.execute(el => el.scrollWidth > el.clientWidth, scroller)).toBe(true);
    const below = await browser.execute(() => {
      const side = document.querySelector(".cs-side").getBoundingClientRect();
      const grid = document.querySelector(".cs-split > :first-child").getBoundingClientRect();
      return side.top >= grid.bottom - 1;
    });
    expect(below).toBe(true);
    const overflow = await browser.execute(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  it("the key-value list stacks", async () => {
    const stacked = await browser.execute(() => {
      const [key, value] = document.querySelectorAll("#what-deploys dt, #what-deploys dd");
      return value.getBoundingClientRect().top >= key.getBoundingClientRect().bottom - 1;
    });
    expect(stacked).toBe(true);
  });
});

describe("components under a coarse pointer", () => {
  before(function () {
    if (browser.capabilities.browserName?.toLowerCase().includes("firefox")) this.skip();
  });

  afterEach(async () => {
    await cdp("Emulation.setEmitTouchEventsForMouse", { enabled: false });
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: false });
  });

  it("buttons, segments, nav items and fields are at least 44px", async () => {
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    await cdp("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" });
    await load(1280, 800);
    expect(await browser.execute(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const selector of [
      ".cs-button",
      ".cs-button.cs-small",
      ".cs-segmented button",
      ".cs-nav-item",
      ".cs-input",
      ".cs-tab",
      "button.cs-check",
    ]) {
      const sizes = await heights(selector);
      expect(sizes.length).toBeGreaterThan(0);
      for (const size of sizes) expect(size).toBeGreaterThanOrEqual(44);
    }
  });

  it("every count in the navigation ends at the same place, with a mouse and by touch", async () => {
    for (const enabled of [false, true]) {
      await cdp("Emulation.setTouchEmulationEnabled", { enabled, maxTouchPoints: 1 });
      const ends = await countEnds();
      expect(ends.length).toBeGreaterThan(4);
      expect(new Set(ends).size).toBe(1);
    }
  });

  it("a row keeps its background on a touchscreen, where the last one tapped still counts as hovered", async () => {
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    await load(375, 800);
    expect(await browser.execute(() => matchMedia("(hover: none)").matches)).toBe(true);
    const cell = await $("#needs-you tbody tr:first-child td:nth-child(2)");
    const background = () => browser.execute(el => getComputedStyle(el).backgroundColor, cell);
    const before = await background();
    await cell.moveTo();
    expect(await browser.execute(el => el.matches(":hover"), cell)).toBe(true);
    expect(await background()).toBe(before);
  });

  it("the navigation's expand control is at least 44px both ways", async () => {
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    await cdp("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" });
    await browser.setViewport({ width: 1280, height: 800 });
    await browser.url("/shell.html");
    const toggle = $(".cs-nav-toggle");
    await toggle.waitForDisplayed();
    expect(await toggle.getSize("width")).toBeGreaterThanOrEqual(44);
    expect(await toggle.getSize("height")).toBeGreaterThanOrEqual(44);
  });
});
