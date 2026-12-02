import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { browser, expect } from "@wdio/globals";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const PAGES = ["/shell.html", "/components.html"];
const THEMES = ["light", "dark"];
const VIEWPORTS = [
  [1280, 800],
  [375, 812],
];
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

async function scan() {
  return browser.execute(
    async (source, tags) => {
      if (!window.axe) {
        const script = document.createElement("script");
        script.textContent = source;
        document.head.append(script);
      }
      const { violations } = await window.axe.run(document, { runOnly: { type: "tag", values: tags } });
      return violations.map(v => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.map(n => ({ target: n.target.join(" "), summary: n.failureSummary })),
      }));
    },
    axeSource,
    TAGS,
  );
}

for (const page of PAGES) {
  for (const theme of THEMES) {
    for (const [width, height] of VIEWPORTS) {
      describe(`${page} in ${theme} at ${width}px`, () => {
        it("has no WCAG 2.2 AA violations", async () => {
          await browser.setViewport({ width, height });
          await browser.url(page);
          await browser.execute(name => {
            document.documentElement.dataset.theme = name;
          }, theme);
          const violations = await scan();
          expect(JSON.stringify(violations, null, 2)).toBe("[]");
        });
      });
    }
  }
}
