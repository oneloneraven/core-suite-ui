/**
 * @param {string} cssText
 * @param {string} selector
 * @returns {Record<string, string>}
 */
export function customProperties(cssText, selector) {
  const text = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") {
      const prelude = text.slice(start, i).trim();
      const end = text.indexOf("}", i);
      const body = text.slice(i + 1, end);
      if (!body.includes("{")) {
        if (prelude === selector) return declarations(body);
        i = end;
      }
      start = i + 1;
    } else if (text[i] === "}") {
      start = i + 1;
    }
  }
  return {};
}

/**
 * @param {string} body
 * @returns {Record<string, string>}
 */
function declarations(body) {
  /** @type {Record<string, string>} */
  const properties = {};
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    properties[match[1]] = match[2].trim().replace(/\s+/g, " ");
  }
  return properties;
}
