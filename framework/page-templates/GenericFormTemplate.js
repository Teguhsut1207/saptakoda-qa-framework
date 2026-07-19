const { BaseTemplate } = require('./BaseTemplate');

class GenericFormTemplate extends BaseTemplate {
  static get validSteps() { return ['fillForm', 'submitForm']; }

  async fillForm(fieldMap) {
    for (const [selectorKey, value] of Object.entries(fieldMap)) {
      await this.fill(selectorKey, value);
    }
  }

  async submitForm() {
    await this.click('submitBtn');
  }
}

module.exports = { GenericFormTemplate };