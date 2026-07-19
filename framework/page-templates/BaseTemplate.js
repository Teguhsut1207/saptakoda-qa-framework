class BaseTemplate {
  constructor(page, selectors) {
    this.page = page;
    this.selectors = selectors;
  }

  async fill(selectorKey, value) {
    const selector = this._resolve(selectorKey);
    await this.page.fill(selector, value);
  }

  async click(selectorKey) {
    const selector = this._resolve(selectorKey);
    await this.page.click(selector);
  }

  async waitForSelector(selectorKey, options = {}) {
    const selector = this._resolve(selectorKey);
    await this.page.waitForSelector(selector, options);
  }

  async selectOption(selectorKey, value) {
    const selector = this._resolve(selectorKey);
    await this.page.selectOption(selector, value);
  }

  async setCheckbox(selectorKey, checked) {
    const selector = this._resolve(selectorKey);
    const isChecked = await this.page.isChecked(selector).catch(() => false);
    if (isChecked !== checked) {
      await this.page.setChecked(selector, checked);
    }
  }

  async check(selectorKey) {
    const selector = this._resolve(selectorKey);
    await this.page.check(selector);
  }

  async uncheck(selectorKey) {
    const selector = this._resolve(selectorKey);
    await this.page.uncheck(selector);
  }

  async uploadFile(selectorKey, filePath) {
    const selector = this._resolve(selectorKey);
    await this.page.setInputFiles(selector, filePath);
  }

  async setDate(selectorKey, dateString) {
    // Expects YYYY-MM-DD format for native <input type="date">
    const selector = this._resolve(selectorKey);
    await this.page.fill(selector, dateString);
  }

  async pressKey(selectorKey, key) {
    const selector = this._resolve(selectorKey);
    await this.page.focus(selector);
    await this.page.keyboard.press(key);
  }

  async hover(selectorKey) {
    const selector = this._resolve(selectorKey);
    await this.page.hover(selector);
  }

  async getText(selectorKey) {
    const selector = this._resolve(selectorKey);
    return await this.page.textContent(selector);
  }

  async getValue(selectorKey) {
    const selector = this._resolve(selectorKey);
    return await this.page.inputValue(selector);
  }

  async getAttribute(selectorKey, attributeName) {
    const selector = this._resolve(selectorKey);
    return await this.page.getAttribute(selector, attributeName);
  }

  _resolve(selectorKey) {
    const selector = this.selectors[selectorKey];
    if (!selector) {
      throw new Error(`Selector not found: ${selectorKey}`);
    }
    return selector;
  }
}

module.exports = { BaseTemplate };