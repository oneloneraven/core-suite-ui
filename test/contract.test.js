import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const srcDir = new URL("../src/", import.meta.url);

const css = readdirSync(srcDir)
  .filter(name => name.endsWith(".css"))
  .map(name => readFileSync(new URL(name, srcDir), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""))
  .join("\n");

/**
 * @param {string} text
 * @param {RegExp} pattern
 * @returns {Set<string>}
 */
function matches(text, pattern) {
  return new Set([...text.matchAll(pattern)].map(match => match[1]));
}

const inCss = matches(css, /\.(cs-[a-z0-9-]+)/g);
const inReadme = matches(readme, /`\.(cs-[a-z0-9-]+)`/g);

describe("markup contract", () => {
  it("every class in the README contract exists in the CSS", () => {
    const missing = [...inReadme].filter(name => !inCss.has(name));
    expect(missing).toEqual([]);
  });

  it("every .cs- class in the CSS is documented", () => {
    const undocumented = [...inCss].filter(name => !inReadme.has(name));
    expect(undocumented).toEqual([]);
  });

  it("the README does not claim a version the package has not published", () => {
    expect(readme).not.toMatch(/v?0\.1\.0/);
  });

  it("the README names no hostnames other than the package registry setting", () => {
    const hosts = [...readme.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map(match => match[1]);
    expect(new Set(hosts)).toEqual(new Set(["npm.pkg.github.com"]));
  });
});
