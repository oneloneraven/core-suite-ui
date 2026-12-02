import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { customProperties } from "./css.js";

const css = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");

const fire = "linear-gradient(135deg, #ff3d1f, #ff8a1a 55%, #ffd23f)";

const dark = {
  "--ink": "#101010",
  "--surface": "#1a1a1a",
  "--raised": "#242424",
  "--line": "rgb(255 255 255 / 8%)",
  "--text": "#f5f5f5",
  "--muted": "#a8a8a8",
  "--accent": "#ffb23f",
  "--attention": "#ff7a1a",
  "--attention-text": "#ffb27a",
  "--on-attention": "#1a1206",
  "--danger": "#ff6b5e",
  "--primary": "#f5f5f5",
  "--on-primary": "#101010",
  "--gold": "#ffc93c",
  "--gold-text": "#ffe08a",
  "--flame": "#ff4d2e",
  "--flame-text": "#ff9a85",
  "--ember": "#e8454f",
  "--ember-text": "#ff9aa0",
  "--amber": "#ffa21f",
  "--amber-text": "#ffc577",
};

const light = {
  "--ink": "#f4f4f4",
  "--surface": "#ffffff",
  "--raised": "#ebebeb",
  "--line": "#d6d6d6",
  "--text": "#141414",
  "--muted": "#595959",
  "--accent": "#a34a00",
  "--attention": "#b84a00",
  "--attention-text": "#9c3f00",
  "--on-attention": "#ffffff",
  "--danger": "#c42b1c",
  "--primary": "#141414",
  "--on-primary": "#ffffff",
  "--gold": "#8a6100",
  "--gold-text": "#7a5500",
  "--flame": "#c7341a",
  "--flame-text": "#b02e17",
  "--ember": "#a8232b",
  "--ember-text": "#9a1f28",
  "--amber": "#9a5800",
  "--amber-text": "#8a4f00",
};

const shared = {
  "--fire": fire,
  "--font-display": '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif',
  "--font-text": '"Atkinson Hyperlegible Next Variable", "Atkinson Hyperlegible Next", system-ui, sans-serif',
  "--step-1": "4px",
  "--step-2": "8px",
  "--step-3": "12px",
  "--step-4": "16px",
  "--step-5": "20px",
  "--step-6": "24px",
  "--radius-control": "6px",
  "--radius-panel": "8px",
  "--radius-pill": "999px",
  "--control": "32px",
  "--control-small": "28px",
  "--text-title": "20px",
  "--text-heading": "14px",
  "--text-body": "14px",
  "--text-table": "13px",
  "--text-small": "12px",
};

const systemDark = '@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {';

describe("tokens", () => {
  it("dark tokens match docs/ui.md", () => {
    expect(customProperties(css, ':root[data-theme="dark"]')).toMatchObject(dark);
  });

  it("light tokens match docs/ui.md", () => {
    expect(customProperties(css, ":root")).toMatchObject(light);
  });

  it("the system dark preference and the explicit dark theme declare the same tokens", () => {
    const system = customProperties(css, ':root:not([data-theme="light"])');
    const explicit = customProperties(css, ':root[data-theme="dark"]');
    expect(Object.keys(system).length).toBeGreaterThan(0);
    expect(system).toEqual(explicit);
    expect(css.replace(/\s+/g, " ")).toContain(systemDark);
  });

  it("declares the fire gradient, type, spacing, radius and control tokens once, on :root", () => {
    expect(customProperties(css, ":root")).toMatchObject(shared);
  });

  it("no blue or violet", () => {
    const hexes = css.match(/#[0-9a-f]{6}\b/gi) ?? [];
    expect(hexes.length).toBeGreaterThan(0);
    for (const hex of hexes) {
      const { hue, saturation } = hsl(hex);
      expect(saturation < 0.1 || hue < 180 || hue > 300, `${hex} hue ${hue} saturation ${saturation}`).toBe(true);
    }
  });

  it("lower-case hex throughout", () => {
    expect(css).not.toMatch(/#[0-9a-f]*[A-F][0-9a-fA-F]*\b/);
  });

  it("no --glow", () => {
    expect(css).not.toContain("--glow");
  });
});

/**
 * @param {string} hex
 * @returns {{ hue: number, saturation: number }}
 */
function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  if (delta === 0) return { hue: 0, saturation: 0 };
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return { hue: (hue * 60 + 360) % 360, saturation };
}
