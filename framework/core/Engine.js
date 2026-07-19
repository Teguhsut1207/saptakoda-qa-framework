const fs = require('fs');
const path = require('path');
const { TestcaseValidator } = require('./TestcaseValidator');
const { CredentialResolver } = require('./CredentialResolver');
const { Comparator } = require('./Comparator');
const { TemplateRegistry } = require('./TemplateRegistry');
const { expect } = require('@playwright/test');

class Engine {
  constructor(options = {}) {
    this.projectPath = options.projectPath || './projects/sample';
    this.env = options.env || process.env.QA_ENV || 'staging';
    this.registry = options.registry || new TemplateRegistry();
    this.validator = options.validator || new TestcaseValidator();
    this.comparator = options.comparator || new Comparator();
  }

  loadProjectConfig() {
    const configPath = path.join(this.projectPath, 'config.json');
    const environmentsPath = path.join(this.projectPath, 'environments.json');
    const selectorsPath = path.join(this.projectPath, 'selectors.json');
    const usersPath = path.join(this.projectPath, 'users.json');

    if (!fs.existsSync(configPath)) throw new Error(`Config not found: ${configPath}`);
    if (!fs.existsSync(environmentsPath)) throw new Error(`Environments not found: ${environmentsPath}`);
    if (!fs.existsSync(selectorsPath)) throw new Error(`Selectors not found: ${selectorsPath}`);
    if (!fs.existsSync(usersPath)) throw new Error(`Users not found: ${usersPath}`);

    this.config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    this.environments = JSON.parse(fs.readFileSync(environmentsPath, 'utf-8'));
    this.selectors = JSON.parse(fs.readFileSync(selectorsPath, 'utf-8'));
    this.users = JSON.parse(fs.readFileSync(usersPath, 'utf-8'));

    if (!this.environments[this.env]) {
      throw new Error(`Environment not found: ${this.env}. Available: ${Object.keys(this.environments).join(', ')}`);
    }

    this.baseUrl = this.environments[this.env].baseUrl;
    this.resolver = new CredentialResolver(this.users);
  }

  loadTestcases() {
    const testcasesDir = path.join(this.projectPath, 'testcases');
    if (!fs.existsSync(testcasesDir)) {
      throw new Error(`Testcases directory not found: ${testcasesDir}`);
    }

    const files = fs.readdirSync(testcasesDir).filter(f => f.endsWith('.json'));
    const testcases = [];

    for (const file of files) {
      const filePath = path.join(testcasesDir, file);
      const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const cases = Array.isArray(content) ? content : [content];
      testcases.push(...cases);
    }

    return testcases;
  }

  validateAndResolve(testcases) {
    const validTestcases = [];
    const userIds = this.resolver.getAllUserIds();
    const availablePages = this.registry.getAvailablePages();

    for (const tc of testcases) {
      this.validator.validateTestcase(tc);

      if (tc.userRef && !userIds.includes(tc.userRef)) {
        throw new Error(`Testcase ${tc.testCase}: unknown userRef "${tc.userRef}". Available: ${userIds.join(', ')}`);
      }

      if (!availablePages.includes(tc.page)) {
        throw new Error(`Testcase ${tc.testCase}: unknown page "${tc.page}". Available: ${availablePages.join(', ')}`);
      }

      for (const step of tc.steps) {
        const templateInfo = this.registry.resolve(tc.page);
        const validSteps = this.getValidSteps(templateInfo.TemplateClass);
        if (!validSteps.includes(step)) {
          throw new Error(`Testcase ${tc.testCase}: invalid step "${step}" for page "${tc.page}". Valid: ${validSteps.join(', ')}`);
        }
      }

      validTestcases.push(tc);
    }

    return validTestcases;
  }

  getValidSteps(templateClass) {
    // Read valid steps from the template class's static property.
    // Falls back to empty array if the template doesn't declare any.
    return templateClass.validSteps || [];
  }

  generateTests() {
    this.loadProjectConfig();
    const testcases = this.loadTestcases();
    const validTestcases = this.validateAndResolve(testcases);

    for (const tc of validTestcases) {
      const testTitle = tc.tags && tc.tags.length > 0 
        ? `[${tc.tags.join(',')}] ${tc.testCase}` 
        : tc.testCase;

      test(testTitle, async ({ page }) => {
        await this.runTestCase(page, tc);
      });
    }
  }

  async runTestCase(page, tc) {
    const targetUrl = tc.path ? `${this.baseUrl}${tc.path}` : this.baseUrl;
    await page.goto(targetUrl);

    const { username, password } = tc.userRef ? this.resolver.resolve(tc.userRef) : { username: null, password: null };
    
    const { TemplateClass, selectorKey } = this.registry.resolve(tc.page);
    const selectors = this.selectors[selectorKey] || {};
    const template = new TemplateClass(page, selectors);

    // Create login template for cross-cutting login step
    const loginSelectors = this.selectors[this.registry.resolve('login').selectorKey] || {};
    const loginTemplate = new (this.registry.resolve('login').TemplateClass)(page, loginSelectors);

    // Build credentials payload from user + testcase-level formData
    const credentials = { username, password };
    if (tc.formData) {
      Object.assign(credentials, tc.formData);
    }
    if (tc.otp) {
      credentials.otp = tc.otp;
    }

    await this.executeSteps(page, template, loginTemplate, tc.steps, credentials);

    // Merge all selector groups so the comparator can resolve any named key
    const allSelectors = Object.assign({}, ...Object.values(this.selectors));
    await this.comparator.assert(page, tc.expected, allSelectors);
  }

  async executeSteps(page, mainTemplate, loginTemplate, steps, credentials) {
    for (const step of steps) {
      switch (step) {
        case 'login':
          await loginTemplate.login(credentials.username, credentials.password);
          break;
        case 'changePassword':
          await mainTemplate.changePassword(credentials.oldPassword, credentials.newPassword, credentials.confirmPassword);
          break;
        case 'logout':
          await mainTemplate.logout();
          break;
        case 'fillForm':
          await mainTemplate.fillForm(credentials.formData || credentials);
          break;
        case 'fillRegistration':
          await mainTemplate.fillRegistration(credentials);
          break;
        case 'enterOtp':
          await mainTemplate.enterOtp(credentials.otp);
          break;
        case 'submitForm':
          await mainTemplate.submitForm();
          break;
        default:
          throw new Error(`Unknown step: ${step}`);
      }
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    }
  }
}

module.exports = { Engine };