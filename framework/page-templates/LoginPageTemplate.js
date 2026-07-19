const { BaseTemplate } = require('./BaseTemplate');

class LoginPageTemplate extends BaseTemplate {
  static get validSteps() { return ['login']; }

  async login(username, password) {
    await this.fill('usernameInput', username);
    await this.fill('passwordInput', password);
    
    if (this.selectors.rememberMe) {
      const isChecked = await this.page.isChecked(this.selectors.rememberMe).catch(() => false);
      if (!isChecked) {
        await this.click('rememberMe').catch(() => {});
      }
    }
    
    await this.click('submitBtn');
  }

  async getErrorMessage() {
    if (!this.selectors.errorMessage) {
      return null;
    }
    return await this.page.textContent(this.selectors.errorMessage).catch(() => null);
  }
}

module.exports = { LoginPageTemplate };