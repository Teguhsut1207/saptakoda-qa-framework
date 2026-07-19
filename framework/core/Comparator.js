const { expect } = require('@playwright/test');

class Comparator {
  async assert(page, expected, selectorMap = {}) {
    const errors = [];

    for (const [key, value] of Object.entries(expected)) {
      try {
        await this._assertSingle(page, key, value, selectorMap);
      } catch (error) {
        errors.push(`${key}: ${error.message}`);
      }
    }

    if (errors.length > 0) {
      throw new Error(`Assertion failed:\n${errors.join('\n')}`);
    }
  }

  _resolveSelector(selectorMap, selectorKey) {
    if (!selectorKey) return null;
    // If the value is a named key in selectorMap, use the resolved CSS.
    // Otherwise treat the value itself as a raw CSS selector.
    return selectorMap[selectorKey] || selectorKey;
  }

  async _assertSingle(page, key, value, selectorMap) {
    switch (key) {
      case 'url': {
        await expect(page).toHaveURL(new RegExp(value));
        break;
      }
      case 'textVisible': {
        await expect(page.locator('body')).toContainText(value);
        break;
      }
      case 'textNotVisible': {
        await expect(page.locator('body')).not.toContainText(value);
        break;
      }
      case 'elementVisible': {
        const selector = this._resolveSelector(selectorMap, value);
        await expect(page.locator(selector)).toBeVisible();
        break;
      }
      case 'elementNotVisible': {
        const selector = this._resolveSelector(selectorMap, value);
        await expect(page.locator(selector)).toBeHidden();
        break;
      }
      case 'elementCount': {
        // value is an object: { "selector": "<namedKey or CSS>", "count": <integer> }
        // Backward compat: if value is a number, use the first selectorMap entry
        //   whose value resolves to a known selector. Prefer object form.
        let targetSelector;
        let expectedCount;
        if (typeof value === 'object' && value !== null) {
          targetSelector = this._resolveSelector(selectorMap, value.selector);
          expectedCount = value.count;
        } else {
          // Legacy: value is the count integer; selector must be supplied via
          // a sibling key. This branch is kept for backward compatibility but
          // the object form is preferred.
          throw new Error(
            `elementCount must be an object { "selector": "...", "count": N }. ` +
            `Received bare number — supply a selector explicitly.`
          );
        }
        await expect(page.locator(targetSelector)).toHaveCount(expectedCount);
        break;
      }
      case 'textValue': {
        // value: { "selector": "<namedKey or CSS>", "text": "<expected text>" }
        const selector = this._resolveSelector(selectorMap, value.selector);
        await expect(page.locator(selector)).toHaveText(value.text);
        break;
      }
      case 'inputValue': {
        // value: { "selector": "<namedKey or CSS>", "value": "<expected value>" }
        const selector = this._resolveSelector(selectorMap, value.selector);
        await expect(page.locator(selector)).toHaveValue(value.value);
        break;
      }
      case 'attributeValue': {
        // value: { "selector": "...", "attribute": "...", "value": "..." }
        const selector = this._resolveSelector(selectorMap, value.selector);
        const actual = await page.locator(selector).getAttribute(value.attribute);
        if (actual !== value.value) {
          throw new Error(
            `Attribute "${value.attribute}" expected "${value.value}" but got "${actual}"`
          );
        }
        break;
      }
      default: {
        throw new Error(`Unknown assertion type: ${key}`);
      }
    }
  }
}

module.exports = { Comparator };