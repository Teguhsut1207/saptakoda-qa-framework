const { LoginPageTemplate } = require('../page-templates/LoginPageTemplate');
const { ChangePasswordPageTemplate } = require('../page-templates/ChangePasswordPageTemplate');
const { LogoutTemplate } = require('../page-templates/LogoutTemplate');
const { GenericFormTemplate } = require('../page-templates/GenericFormTemplate');
const { OtpPageTemplate } = require('../page-templates/OtpPageTemplate');
const { RegistrationFormTemplate } = require('../page-templates/RegistrationFormTemplate');

class TemplateRegistry {
  constructor() {
    this.templates = new Map();
    this.selectorKeys = new Map();
    
    this.register('login', LoginPageTemplate, 'login');
    this.register('changePassword', ChangePasswordPageTemplate, 'changePassword');
    this.register('logout', LogoutTemplate, 'logout');
    this.register('genericForm', GenericFormTemplate, 'genericForm');
    this.register('otp', OtpPageTemplate, 'otp');
    this.register('registrationForm', RegistrationFormTemplate, 'registrationForm');
  }

  register(pageName, templateClass, selectorKey) {
    if (this.templates.has(pageName)) {
      throw new Error(`Template already registered for page: ${pageName}`);
    }
    this.templates.set(pageName, templateClass);
    this.selectorKeys.set(pageName, selectorKey);
  }

  resolve(pageName) {
    const templateClass = this.templates.get(pageName);
    const selectorKey = this.selectorKeys.get(pageName);
    
    if (!templateClass || !selectorKey) {
      const available = Array.from(this.templates.keys()).join(', ');
      throw new Error(`Unknown page template: ${pageName}. Available: ${available}`);
    }
    
    return { TemplateClass: templateClass, selectorKey };
  }

  getAvailablePages() {
    return Array.from(this.templates.keys());
  }
}

module.exports = { TemplateRegistry };