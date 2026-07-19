const { BaseTemplate } = require('./BaseTemplate');

class ChangePasswordPageTemplate extends BaseTemplate {
  static get validSteps() { return ['changePassword']; }

  async changePassword(oldPassword, newPassword, confirmPassword) {
    await this.fill('oldPasswordInput', oldPassword);
    await this.fill('newPasswordInput', newPassword);
    await this.fill('confirmPasswordInput', confirmPassword);
    await this.click('submitBtn');
  }
}

module.exports = { ChangePasswordPageTemplate };