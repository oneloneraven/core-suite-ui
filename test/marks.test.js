import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const letters = ["e", "g", "c"];
const sizes = [16, 32, 48, 180];

/**
 * @param {string} name
 * @returns {string}
 */
function svg(name) {
  return readFileSync(new URL(`../marks/${name}.svg`, import.meta.url), "utf8");
}

/**
 * @param {string} name
 * @returns {Buffer}
 */
function png(name) {
  return readFileSync(new URL(`../marks/${name}.png`, import.meta.url));
}

/**
 * @param {Buffer} bytes
 * @returns {{ width: number, height: number, bitDepth: number, colourType: number, idat: Buffer[] }}
 */
function chunks(bytes) {
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colourType = 0;
  const idat = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colourType = data[9];
    } else if (type === "IDAT") {
      idat.push(data);
    }
    offset += 12 + length;
  }
  return { width, height, bitDepth, colourType, idat };
}

/**
 * @param {number} a
 * @param {number} b
 * @param {number} c
 * @returns {number}
 */
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

/**
 * @param {Buffer} bytes
 * @returns {{ width: number, height: number, channels: number, pixels: Uint8Array }}
 */
function decode(bytes) {
  const { width, height, bitDepth, colourType, idat } = chunks(bytes);
  if (bitDepth !== 8 || (colourType !== 2 && colourType !== 6)) {
    throw new Error("expected 8-bit RGB or RGBA");
  }
  const channels = colourType === 6 ? 4 : 3;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x];
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) predicted = paeth(left, up, upLeft);
      pixels[y * stride + x] = (value + predicted) & 255;
    }
  }
  return { width, height, channels, pixels };
}

describe("marks", () => {
  it("every mark and size exists", () => {
    for (const letter of letters) {
      expect(existsSync(new URL(`../marks/${letter}.svg`, import.meta.url))).toBe(true);
      for (const size of sizes) {
        expect(existsSync(new URL(`../marks/${letter}-${size}.png`, import.meta.url))).toBe(true);
      }
    }
  });

  it("SVGs contain no text element and one letter path", () => {
    for (const letter of letters) {
      const source = svg(letter);
      expect(source).toContain('viewBox="0 0 64 64"');
      expect(source).not.toMatch(/<text[\s>]/);
      expect(source.match(/<path[\s>]/g)).toHaveLength(1);
    }
  });

  it("SVG uses the fire stops, 22% radius and the dark letter", () => {
    for (const letter of letters) {
      const source = svg(letter);
      expect(source).toContain('rx="14"');
      expect(source).toMatch(/stop offset="0" stop-color="#ff3d1f"/);
      expect(source).toMatch(/stop offset="0.55" stop-color="#ff8a1a"/);
      expect(source).toMatch(/stop offset="1" stop-color="#ffd23f"/);
      expect(source).toContain('x1="0" y1="0" x2="1" y2="1"');
      expect(source).toMatch(/<path fill="#1a1206"/);
    }
  });

  it("PNG dimensions match their names", () => {
    for (const letter of letters) {
      for (const size of sizes) {
        const bytes = png(`${letter}-${size}`);
        expect(bytes.toString("latin1", 1, 4)).toBe("PNG");
        expect(bytes.readUInt32BE(16)).toBe(size);
        expect(bytes.readUInt32BE(20)).toBe(size);
      }
    }
  });

  it("the 16px PNG keeps a dark letter", () => {
    for (const letter of letters) {
      const { width, channels, pixels } = decode(png(`${letter}-16`));
      let dark = 0;
      for (let y = 4; y < 12; y++) {
        for (let x = 4; x < 12; x++) {
          const i = (y * width + x) * channels;
          const luminance = (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
          if (luminance < 0.2) dark++;
        }
      }
      expect(dark, letter).toBeGreaterThanOrEqual(8);
    }
  });
});
