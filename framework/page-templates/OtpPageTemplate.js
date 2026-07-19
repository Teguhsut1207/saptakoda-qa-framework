const { BaseTemplate } = require('./BaseTemplate');

class OtpPageTemplate extends BaseTemplate {
  static get validSteps() { return ['enterOtp']; }

  /**
   * Enter an OTP code into the OTP input field.
   * Expects credentials.otp to be a string of digits.
   */
  async enterOtp(otp) {
    if (!otp) {
      throw new Error('enterOtp step requires an "otp" value in credentials');
    }
    // If the OTP input is a single combined field, fill it directly.
    // If it's a set of per-digit inputs (data-testid='otp-digit-0', etc.),
    // the selector should target the first input and we type the full code.
    await this.fill('otpInput', otp);
    // Some OTP forms auto-submit on completion; others need a submit button.
    if (this.selectors.submitBtn) {
      await this.click('submitBtn');
    }
  }
}

module.exports = { OtpPageTemplate };