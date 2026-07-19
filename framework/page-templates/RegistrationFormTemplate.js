const { BaseTemplate } = require('./BaseTemplate');

class RegistrationFormTemplate extends BaseTemplate {
  static get validSteps() { return ['fillRegistration', 'submitForm']; }

  /**
   * Fill a registration form from a `formData` object on the testcase.
   * Supports text inputs, dropdowns, checkboxes, radio buttons, file uploads,
   * and date pickers — all via BaseTemplate helpers.
   *
   * Expected formData keys (all optional, but must match selector keys):
   *   firstName, lastName, email, password, confirmPassword, bio,
   *   countryDropdown (select), subscriptionRadioMonthly/Yearly (click),
   *   termsCheckbox / marketingCheckbox (boolean), avatarUpload (filePath),
   *   birthDate (YYYY-MM-DD string)
   */
  async fillRegistration(data) {
    if (!data) {
      throw new Error('fillRegistration step requires formData on the testcase');
    }

    // Text inputs
    if (data.firstName)        await this.fill('firstName', data.firstName);
    if (data.lastName)         await this.fill('lastName', data.lastName);
    if (data.email)            await this.fill('email', data.email);
    if (data.password)         await this.fill('password', data.password);
    if (data.confirmPassword)  await this.fill('confirmPassword', data.confirmPassword);
    if (data.bio)              await this.fill('bio', data.bio);

    // Native <select> dropdown
    if (data.countryDropdown)  await this.selectOption('countryDropdown', data.countryDropdown);

    // Radio buttons — click the selected one
    if (data.subscriptionRadioMonthly) {
      await this.click('subscriptionRadioMonthly');
    } else if (data.subscriptionRadioYearly) {
      await this.click('subscriptionRadioYearly');
    }

    // Checkboxes — set to desired state
    if (data.termsCheckbox !== undefined) {
      await this.setCheckbox('termsCheckbox', data.termsCheckbox);
    }
    if (data.marketingCheckbox !== undefined) {
      await this.setCheckbox('marketingCheckbox', data.marketingCheckbox);
    }

    // File upload
    if (data.avatarUpload) {
      await this.uploadFile('avatarUpload', data.avatarUpload);
    }

    // Date picker (native input[type=date])
    if (data.birthDate) {
      await this.setDate('birthDate', data.birthDate);
    }
  }

  async submitForm() {
    await this.click('submitBtn');
  }
}

module.exports = { RegistrationFormTemplate };