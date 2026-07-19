const { BaseTemplate } = require('./BaseTemplate');

class LogoutTemplate extends BaseTemplate {
  static get validSteps() { return ['logout', 'login']; }

  constructor(page, selectors) {
    super(page, selectors);
  }

  async logout() {
    if (this.selectors.menuTrigger) {
      await this.click('menuTrigger');
      await this.page.waitForTimeout(300);
    }
    await this.click('logoutBtn');
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = { LogoutTemplate };