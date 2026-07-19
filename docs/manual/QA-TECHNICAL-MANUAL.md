# QA Technical Manual
## SaptaKoda Playwright JSON-Driven Testing Framework

**Version:** 1.1.0  
**Framework:** `@saptakoda/qa-framework`  
**Last Updated:** 2026-07-19

---

## 1. Overview

This framework enables junior QA/testers to write and execute E2E test cases using **only JSON configuration files** — no Playwright code required for standard flows.

### Key Benefits
- **Zero-code test authoring** for common flows (login, change password, logout, generic forms)
- **Data-driven** — test cases are JSON files with a validated schema
- **Reusable across projects** — selectors configured per project, templates shared
- **HTML reports** with screenshots/traces on failure for stakeholder review
- **CI/CD ready** — runs with `npx playwright test`

### Architecture Layers
```
┌─────────────────────────────────────────────────────────────┐
│  Test Data Layer (JSON)                                     │
│  ├── selectors.json    # CSS selectors per template         │
│  ├── users.json        # Credentials (plaintext or env ref) │
│  ├── environments.json # Base URLs per environment          │
│  ├── config.json       # Screenshot policy, retries, etc.   │
│  └── testcases/        # Test case JSON files               │
├─────────────────────────────────────────────────────────────┤
│  Framework Core (reusable)                                  │
│  ├── Engine.js           # Loads JSON → generates tests     │
│  ├── TemplateRegistry    # Maps page name → template class  │
│  ├── Page Templates      # Login, ChangePassword, Logout... │
│  ├── Comparator          # Generic assertions (url, text...)│
│  ├── CredentialResolver  # Resolves userRef → credentials   │
│  └── TestcaseValidator   # Validates JSON against schema    │
├─────────────────────────────────────────────────────────────┤
│  Playwright Test Runner                                     │
│  ├── generated.spec.js   # Entry point (auto-generates)     │
│  └── playwright.config.js # Reporter, screenshots, baseURL  │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Quick Start

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Installation
```bash
# Clone / copy framework
cd QA_framework

# Install dependencies
npm install

# Install Playwright browsers
npm run install-browsers
```

### Run Tests
```bash
# Default (staging env, sample project)
npm test

# Different environment
QA_ENV=dev npm test

# Different project
QA_PROJECT=./projects/my-client npm test

# Headed mode (see browser)
npm run test:headed

# View HTML report
npm run test:report
```

### Troubleshoot
```bash
1. Error: Cannot find module 'ajv-formats'
# install ajv-formats
npm install ajv-formats

2. Error: browserType.launch: Executable doesn't exist
#reinstall the playwright's browser
npx playwright install
```
---

## 3. Project Structure

```
QA_framework/
├── framework/                    # Framework core (do not modify for new projects)
│   ├── core/
│   │   ├── Engine.js            # Test generation engine
│   │   ├── TemplateRegistry.js  # Page → template mapping
│   │   ├── Comparator.js        # Assertion library
│   │   ├── CredentialResolver.js # User reference resolution
│   │   ├── TestcaseValidator.js # JSON schema validation
│   │   └── schema/
│   │       └── testcase.schema.json
│   └── page-templates/
│       ├── BaseTemplate.js      # Base class with fill/click/select/checkbox/upload/date/press helpers
│       ├── LoginPageTemplate.js
│       ├── ChangePasswordPageTemplate.js
│       ├── LogoutTemplate.js
│       ├── GenericFormTemplate.js
│       ├── OtpPageTemplate.js
│       └── RegistrationFormTemplate.js
├── projects/                     # Per-project config & data
│   └── sample/                   # Example project
│       ├── selectors.json
│       ├── users.json
│       ├── environments.json
│       ├── config.json
│       └── testcases/
│           ├── login.json
│           ├── change-password.json
│           └── logout.json
├── docs/
│   └── manual/
│       └── QA-TECHNICAL-MANUAL.md  # This file
├── generated.spec.js             # Playwright entry point
├── playwright.config.js          # Playwright configuration
├── package.json
└── .gitignore
```

---

## 4. Writing Test Cases (JSON-Only Workflow)

### 4.1 Test Case Schema

Each test case is a JSON object with these fields:

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `testCase` | Yes | string | Unique ID (uppercase, numbers, underscore) |
| `page` | Yes | string | Template to use: `login`, `changePassword`, `logout`, `genericForm`, `otp`, `registrationForm` |
| `userRef` | No | string | Reference to user in `users.json` |
| `path` | No | string | Path appended to baseUrl for this test (e.g. `"/login"`) |
| `steps` | Yes | array[string] | Sequence of actions: `login`, `changePassword`, `logout`, `fillForm`, `submitForm`, `enterOtp`, `fillRegistration` |
| `formData` | No | object | Data passed to `fillForm`/`fillRegistration` steps (keyed by selector name) |
| `otp` | No | string | OTP code for `enterOtp` step |
| `expected` | Yes | object | Assertions (see below) |
| `tags` | No | array[string] | Tags for filtering: `smoke`, `regression`, `login`, `negative` |

> **`path` field:** If omitted, the test navigates to `baseUrl` directly. Use `path` when the target page is not the root (e.g. `"/login"`, `"/dashboard"`). The engine builds the URL as `baseUrl + path`.

### 4.2 Assertion Types (in `expected`)

| Key | Value Type | Description |
|-----|------------|-------------|
| `url` | string (regex) | Current URL must match this pattern |
| `textVisible` | string | Text must appear somewhere on page |
| `textNotVisible` | string | Text must NOT appear on page |
| `elementVisible` | string | CSS selector OR named selector key must be visible |
| `elementNotVisible` | string | CSS selector OR named selector key must be hidden |
| `elementCount` | `{ "selector": "...", "count": N }` | Number of matching elements must equal N |
| `textValue` | `{ "selector": "...", "text": "..." }` | Element must contain exactly this text |
| `inputValue` | `{ "selector": "...", "value": "..." }` | Input field must have exactly this value |
| `attributeValue` | `{ "selector": "...", "attribute": "...", "value": "..." }` | Element attribute must equal this value |

**Named Selectors:** Use keys from `selectors.json` (e.g., `"usernameInput"`) instead of raw CSS selectors. The comparator resolves named keys across **all** selector groups in the project, so you can assert on elements from any page template.

> **`elementCount` note:** The value must be an object with `selector` and `count` fields. The legacy bare-integer form is no longer supported (it was ambiguous and buggy).

### 4.3 Example: Positive Login

```json
{
  "testCase": "TC_LOGIN_001",
  "page": "login",
  "userRef": "valid_user",
  "steps": ["login"],
  "expected": {
    "url": "/dashboard",
    "textVisible": "Welcome back",
    "elementVisible": "userAvatar"
  },
  "tags": ["smoke", "login", "positive"]
}
```

### 4.4 Example: Negative Login

```json
{
  "testCase": "TC_LOGIN_002",
  "page": "login",
  "userRef": "invalid_user",
  "steps": ["login"],
  "expected": {
    "textVisible": "Invalid username or password",
    "url": "/login"
  },
  "tags": ["regression", "login", "negative"]
}
```

### 4.5 Example: Logout (requires login first)

```json
{
  "testCase": "TC_LOGOUT_001",
  "page": "logout",
  "userRef": "valid_user",
  "steps": ["login", "logout"],
  "expected": {
    "url": "/login",
    "textVisible": "Sign in",
    "elementVisible": "usernameInput"
  },
  "tags": ["smoke", "logout", "positive"]
}
```

### 4.6 Example: Change Password

```json
{
  "testCase": "TC_CHANGE_PASSWORD_001",
  "page": "changePassword",
  "userRef": "password_change_user",
  "steps": ["changePassword"],
  "expected": {
    "textVisible": "Password changed successfully",
    "url": "/profile"
  },
  "tags": ["smoke", "change-password", "positive"]
}
```

### 4.7 File Organization

- Place test cases in `projects/<project>/testcases/`
- One file per feature (e.g., `login.json`, `change-password.json`)
- File can contain a single object or an array of test cases
- Naming convention: `kebab-case.json`

---

## 5. Configuring a New Project

### 5.1 Create Project Folder
```bash
mkdir -p projects/my-project/testcases
```

### 5.2 `selectors.json` — Map Template Keys to CSS Selectors

```json
{
  "login": {
    "usernameInput": "[data-testid='login-username']",
    "passwordInput": "[data-testid='login-password']",
    "submitBtn": "[data-testid='login-submit']",
    "errorMessage": "[data-testid='login-error']",
    "rememberMe": "[data-testid='login-remember-me']"
  },
  "changePassword": {
    "oldPasswordInput": "[data-testid='old-password']",
    "newPasswordInput": "[data-testid='new-password']",
    "confirmPasswordInput": "[data-testid='confirm-password']",
    "submitBtn": "[data-testid='change-password-submit']"
  },
  "logout": {
    "menuTrigger": "[data-testid='user-menu']",
    "logoutBtn": "[data-testid='logout-btn']"
  }
}
```

> **Best Practice:** Use `data-testid` attributes. Ask FE team to add them. This makes selectors stable across UI changes.

### 5.3 `users.json` — Credentials

```json
{
  "users": [
    { "id": "valid_user", "username": "qa_user1", "password": "secret123" },
    { "id": "invalid_user", "username": "qa_user1", "password": "wrongpass" },
    { "id": "prod_user", "username": "prod_user", "passwordRef": "PROD_QA_PASS" }
  ]
}
```

- **Plaintext password** — OK for staging/dev only
- **`passwordRef`** — References environment variable (required for production)

### 5.4 `environments.json` — Base URLs

```json
{
  "staging": { "baseUrl": "https://staging.example.com" },
  "dev": { "baseUrl": "https://dev.example.com" },
  "local": { "baseUrl": "http://localhost:3000" }
}
```

Select environment at runtime: `QA_ENV=dev npm test`

### 5.5 `config.json` — Project Settings

```json
{
  "projectName": "my-project",
  "defaultEnv": "staging",
  "screenshots": "on-failure",    // "always" | "on-failure" | "off"
  "trace": "on-failure",          // "always" | "on-failure" | "off"
  "video": "off",                 // "always" | "on-failure" | "off"
  "retries": 1,
  "timeout": 30000
}
```

---

## 6. Onboarding a Real Target (Quick Adaptation Guide)

This section answers the most common onboarding question: **"I have a real website under test — which files do I update, and in what order?"**

The framework engine is target-agnostic. Pointing it at a real application is a **data-only** change in the active project folder — no framework code edits are required as long as the target's flows already match a registered page template (`login`, `changePassword`, `logout`, `genericForm`).

### 6.1 Files to Update (and only these)

| # | File | Purpose | When you must change it |
|---|------|---------|-------------------------|
| 1 | `projects/<name>/environments.json` | Base URL of the application under test | **Always** — replace placeholder URLs with the real target |
| 2 | `projects/<name>/selectors.json` | CSS selectors per page template | **Always** — selectors must match the real DOM |
| 3 | `projects/<name>/users.json` | Credentials used by test cases | **Always** — supply real (staging) accounts |
| 4 | `projects/<name>/testcases/*.json` | Test scenarios and assertions | **Always** — author cases that match real target behavior |
| 5 | `projects/<name>/config.json` | Project-level settings (timeouts, retries, artifacts) | **Optional** — adjust only when defaults don't fit |
| 6 | `framework/page-templates/*.js` + `TemplateRegistry.js` + `schema/testcase.schema.json` + `Engine.js#executeSteps()` | New page interaction not covered by existing templates | **Only when a flow has no matching template** (see §6.4) |

> **The framework core (`Engine.js`, `Comparator.js`, `CredentialResolver.js`, `TestcaseValidator.js`, `schema/testcase.schema.json`) should not be edited to onboard a new target.** If you feel the need to edit them, you are likely adding a new page flow — follow §6.4 instead.

### 6.2 Recommended Update Order

Follow this order to get a green run in the shortest path. Each step assumes the previous one is done.

1. **Create a project folder** (if not reusing `sample`):
   ```bash
   mkdir -p projects/my-target/testcases
   cp projects/sample/{config,environments,selectors,users}.json projects/my-target/
   ```

2. **Set the real target URL** in `environments.json`:
   ```json
   {
     "staging": { "baseUrl": "https://staging.my-target.com" },
     "prod":    { "baseUrl": "https://my-target.com" }
   }
   ```

3. **Map selectors to the real DOM** in `selectors.json`. Open the target site in a browser, inspect each element the templates touch, and fill in the matching selector. Prefer `data-testid` attributes when the front-end team can add them; otherwise fall back to stable CSS (IDs, roles, names) — avoid brittle selectors like nth-child or auto-generated classes.
   ```json
   {
     "login": {
       "usernameInput": "input[name='email']",
       "passwordInput": "input[name='password']",
       "submitBtn":     "button[type='submit']",
       "errorMessage":  ".alert-danger"
     }
   }
   ```
   The keys (`usernameInput`, `passwordInput`, `submitBtn`, …) are **fixed by the templates** — do not rename them. Only the selector values change per target.

4. **Add real credentials** in `users.json`. For staging this can be plaintext; for production use `passwordRef` pointing to an environment variable (see §10).
   ```json
   {
     "users": [
       { "id": "valid_user",   "username": "qa@my-target.com", "password": "staging-pass" },
       { "id": "invalid_user", "username": "qa@my-target.com", "password": "wrong-pass" }
     ]
   }
   ```

5. **Author test cases** in `testcases/*.json` that reflect the real target's behavior. The assertions (`expected.*`) must describe what the target actually does after each step — not what a generic demo would do.
   ```json
   [
     {
       "testCase": "TC_LOGIN_001",
       "page": "login",
       "userRef": "valid_user",
       "steps": ["login"],
       "expected": {
         "url": "/dashboard",
         "textVisible": "Welcome, qa"
       },
       "tags": ["smoke", "login", "positive"]
     },
     {
       "testCase": "TC_LOGIN_002",
       "page": "login",
       "userRef": "invalid_user",
       "steps": ["login"],
       "expected": {
         "textVisible": "Invalid credentials",
         "url": "/login"
       },
       "tags": ["regression", "login", "negative"]
     }
   ]
   ```

6. **Validate without executing** to catch JSON/schema errors before burning a browser run:
   ```bash
   npm run validate
   ```
   Or point the validator at your project:
   ```javascript
   const { TestcaseValidator } = require('./framework/core/TestcaseValidator');
   const v = new TestcaseValidator();
   console.log(v.validateAll('./projects/my-target'));
   ```

7. **Run the suite against your target**:
   ```bash
   QA_PROJECT=./projects/my-target QA_ENV=staging npm test
   ```
   Headed mode is recommended for the first run, so you can watch selectors resolve against the real DOM:
   ```bash
   QA_PROJECT=./projects/my-target QA_ENV=staging npm run test:headed
   ```

### 6.3 Common Onboarding Pitfalls

| Symptom | Likely Cause | Fix |
|---------|--------------|-----|
| `TimeoutError: page.fill` on first step | `selectors.json` keys don't match real DOM (e.g. placeholder `data-testid` that doesn't exist on target) | Re-inspect the target and update selector values |
| `User not found: valid_user` | `users.json` missing the referenced id, or structure not `{ "users": [...] }` | Add the user object with matching `id` |
| `Unknown page template: …` | `page` value in testcase is not registered in `TemplateRegistry` | Use one of: `login`, `changePassword`, `logout`, `genericForm`, or register a new template (§6.4) |
| `invalid step "X" for page "Y"` | Step name not in `Engine#getValidSteps()` map for that template | Add the step to the map (and a handler in `executeSteps`) — this implies a new/extended template |
| All tests pass but assertions are trivial | `expected` block is too loose (e.g. only `textVisible: "a"`) | Tighten assertions — combine `url`, `textVisible`, `elementVisible` |
| Tests pass locally, fail in CI | Hardcoded URL/path, or secret not mapped to env var | Use `environments.json` + `passwordRef`; map secrets in CI (see §7.4) |

### 6.4 When the Real Target Needs a New Page Flow

If the target has a flow that none of the built-in templates cover (examples: SSO redirect, multi-step checkout, custom wizard), you need a new template. This is the **only** situation in which framework files are touched during onboarding. The changes are additive and isolated:

1. **Create the template** `framework/page-templates/MyTemplate.js` extending `BaseTemplate` (see §9.2 for the full pattern, including the required `static get validSteps()` property).
2. **Register it** in `framework/core/TemplateRegistry.js`:
   ```javascript
   const { MyTemplate } = require('../page-templates/MyTemplate');
   // in constructor:
   this.register('myPage', MyTemplate, 'myPage');
   ```
3. **Whitelist the new page and steps** in the JSON schema `framework/core/schema/testcase.schema.json` — add `'myPage'` to the `page.enum` array, and add any new step names (e.g. `'myAction'`) to the `steps.items.enum` array. Without this, `TestcaseValidator` will reject test cases that use the new page/steps.
4. **Add the step handler** in `framework/core/Engine.js` → `executeSteps()`:
   ```javascript
   case 'myAction': await mainTemplate.myAction(credentials.param); break;
   ```
5. **Add selectors** for the new page in `selectors.json` under a key matching the `selectorKey` you registered (e.g. `"myPage"`).
6. **Supply step data** via `formData` on the testcase, or via fields on the user object in `users.json` — depending on how your template reads it.

> After registering a new template, run `npm run validate` to confirm the schema accepts the new `page`/`steps` values before executing a browser run.

### 6.5 Onboarding Checklist

Use this as a verification gate before the first real run:

- [ ] `environments.json` points to a reachable real URL (curl it from the CI host)
- [ ] Every selector key referenced by the templates you'll use has a value matching the real DOM
- [ ] `users.json` contains every `userRef` referenced by your testcases; production secrets use `passwordRef` + env vars
- [ ] Every `expected.*` assertion reflects the real target's post-action state
- [ ] `npm run validate` reports all testcase files as `valid`
- [ ] First execution is in `--headed` mode to visually confirm selector resolution
- [ ] HTML report (`npm run test:report`) reviewed for any unexpected failures

---

## 7. Running Tests

### 7.1 Basic Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run all tests (headless, CI-friendly) |
| `npm run test:headed` | Run with visible browser |
| `npm run test:debug` | Debug mode with Playwright Inspector |
| `npm run test:ui` | Playwright UI mode |
| `npm run test:report` | Open last HTML report |

### 7.2 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `QA_ENV` | `staging` | Environment from `environments.json` |
| `QA_PROJECT` | `./projects/sample` | Path to project folder |
| `QA_WEBSERVER` | — | Command to start local dev server |

### 7.3 Filtering Tests

```bash
# Run only smoke tests
npx playwright test --grep "smoke"

# Run only login tests
npx playwright test --grep "login"

# Run specific test case
npx playwright test --grep "TC_LOGIN_001"

# Exclude negative tests
npx playwright test --grep-invert "negative"
```

### 7.4 CI/CD Example (GitHub Actions)

```yaml
name: E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run install-browsers
      - run: npm test
        env:
          QA_ENV: staging
          PROD_QA_PASS: ${{ secrets.PROD_QA_PASS }}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: reports/html
```

---

## 8. Reading Reports

### 8.1 HTML Report
```bash
npm run test:report
```
Opens Playwright's HTML reporter showing:
- Test list with pass/fail status
- Test case ID and tags in title
- Screenshots on failure (per config)
- Trace viewer for debugging failures
- Timeline of actions

### 8.2 Report Structure
```
reports/html/
├── index.html          # Main report
├── data/               # Test results JSON
└── traces/             # Trace files (on failure)
```

### 8.3 Interpreting Results

| Status | Meaning |
|--------|---------|
| ✅ Passed | All assertions matched |
| ❌ Failed | Assertion failed — check screenshot/trace |
| ⏭️ Skipped | Test filtered out or skipped |
| 🔄 Retried | Failed then passed on retry |

---

## 9. Adding New Page Templates (Developer Workflow)

### 9.1 When to Create a New Template
- Flow doesn't fit existing templates (SSO, OTP, multi-step wizard)
- Need custom interaction logic not covered by `GenericFormTemplate`

### 9.2 Template Creation Steps

1. **Create template class** in `framework/page-templates/MyTemplate.js`:
```javascript
const { BaseTemplate } = require('./BaseTemplate');

class MyTemplate extends BaseTemplate {
  static get validSteps() { return ['myCustomAction']; }

  async myCustomAction(param1, param2) {
    await this.fill('field1', param1);
    await this.click('button1');
    // Custom logic here
  }
}

module.exports = { MyTemplate };
```

> **`static get validSteps()`** is required. The Engine reads this property to validate that each step in a testcase is supported by the template. Without it, the Engine will reject all steps for this template.

2. **Register in `TemplateRegistry.js`**:
```javascript
const { MyTemplate } = require('../page-templates/MyTemplate');

// In constructor:
this.register('myPage', MyTemplate, 'myPage');
```

3. **Whitelist in the JSON schema** `framework/core/schema/testcase.schema.json`:
   - Add `'myPage'` to the `page.enum` array
   - Add `'myCustomAction'` to the `steps.items.enum` array
   - Without this, `TestcaseValidator` will reject test cases that use the new page/steps.

4. **Add step handler** in `framework/core/Engine.js` → `executeSteps()`:
```javascript
case 'myCustomAction':
  await mainTemplate.myCustomAction(credentials.param1, credentials.param2);
  break;
```

5. **Add selectors** to project's `selectors.json`:
```json
{
  "myPage": {
    "field1": "[data-testid='my-field']",
    "button1": "[data-testid='my-button']"
  }
}
```

6. **Use in test case**:
```json
{
  "testCase": "TC_MY_001",
  "page": "myPage",
  "path": "/my-page",
  "userRef": "valid_user",
  "steps": ["myCustomAction"],
  "formData": { "param1": "value1", "param2": "value2" },
  "expected": { "textVisible": "Success" }
}
```

### 9.3 BaseTemplate Helpers

The `BaseTemplate` class provides these reusable methods. All accept a **selector key** (resolved from `selectors.json`) or can be called with raw CSS via `this.page` directly.

```javascript
// Text input
await this.fill('selectorKey', 'value');

// Click
await this.click('selectorKey');

// Wait for element
await this.waitForSelector('selectorKey', { state: 'visible' });

// Dropdown (native <select>)
await this.selectOption('selectorKey', 'US');

// Checkboxes
await this.setCheckbox('selectorKey', true);   // set to desired state
await this.check('selectorKey');                // force checked
await this.uncheck('selectorKey');              // force unchecked

// File upload
await this.uploadFile('selectorKey', 'path/to/file.png');

// Date picker (native <input type="date">, format: YYYY-MM-DD)
await this.setDate('selectorKey', '1990-05-15');

// Keyboard
await this.pressKey('selectorKey', 'Enter');

// Hover
await this.hover('selectorKey');

// Read values (for custom assertions)
const text  = await this.getText('selectorKey');
const value = await this.getValue('selectorKey');
const attr  = await this.getAttribute('selectorKey', 'href');

// Access page directly for anything not covered above
await this.page.locator('.custom').click();
```

---

## 10. Credential Handling

### 10.1 Staging/Dev (Plaintext OK)
```json
{ "id": "qa_user", "username": "test", "password": "test123" }
```

### 10.2 Production (Must Use passwordRef)
```json
{ "id": "prod_user", "username": "prod", "passwordRef": "PROD_QA_PASSWORD" }
```

Set in CI secrets:
```bash
export PROD_QA_PASSWORD="actual_secret"
```

### 10.3 .env File (Local Development)
```bash
# .env (gitignored)
PROD_QA_PASSWORD=localdevpassword
```

---

## 11. Schema Validation

Run validation without executing tests:
```bash
npm run validate
```

Or programmatically:
```javascript
const { TestcaseValidator } = require('./framework/core/TestcaseValidator');
const validator = new TestcaseValidator();
const results = validator.validateAll('./projects/my-project');
```

### Common Validation Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `testCase: must match pattern` | Invalid ID format | Use `TC_FEATURE_###` format |
| `page: must be one of...` | Unknown template | Check `page` value |
| `userRef: unknown` | Not in users.json | Add user or fix reference |
| `steps: invalid step` | Step not supported by template | Check template's valid steps |
| `expected: minProperties` | No assertions | Add at least one expected key |

---

## 12. Troubleshooting

### 12.1 Selector Not Found / Timeout
- Verify `data-testid` exists on page
- Check `selectors.json` matches actual DOM
- Increase timeout in `config.json`
- Run headed: `npm run test:headed`

### 12.2 Credential Resolution Failed
- Check `users.json` has the `userRef`
- For `passwordRef`, verify env var is set
- In CI, ensure secret is mapped to env var

### 12.3 Test Not Running / Not Found
- File must be in `testcases/` folder
- File must end with `.json`
- Content must be valid JSON (object or array)
- Run `npm run validate` to check

### 12.4 Cross-Browser Issues
Tests run on Chromium, Firefox, WebKit by default. To run single browser:
```bash
npx playwright test --project=chromium
```

---

## 13. Extending the Framework

### 13.1 Custom Assertion Types
Add to `Comparator.js`:
```javascript
async _assertCustom(page, value) {
  // Custom logic
}
```

### 13.2 Per-Project Schema Extensions
Create `projects/my-project/schema/extension.json` and extend validator.

### 13.3 Packaging as npm Module
```bash
# In framework root
npm pack
# Then in other projects:
npm install /path/to/saptakoda-qa-framework-1.0.0.tgz
```

---

## 14. Advanced Element Interactions (Examples)

This section shows how to handle common complex UI elements using the existing `GenericFormTemplate` or by creating custom template methods. All interactions use selectors defined in `selectors.json`.

### 13.1 Dropdown / Select Elements

#### Option 1: Native `<select>` Element
```json
// selectors.json
{
  "userForm": {
    "countryDropdown": "[data-testid='country-select']",
    "submitBtn": "[data-testid='form-submit']"
  }
}
```

```json
// testcases/user-form.json
{
  "testCase": "TC_FORM_001",
  "page": "genericForm",
  "userRef": "valid_user",
  "steps": ["fillForm", "submitForm"],
  "formData": {
    "countryDropdown": "US"
  },
  "expected": {
    "textVisible": "United States"
  },
  "tags": ["form", "dropdown"]
}
```

**Template method (GenericFormTemplate.js):**
```javascript
async selectOption(selectorKey, value) {
  const selector = this.selectors[selectorKey];
  await this.page.selectOption(selector, value);
}
```

#### Option 2: Custom Dropdown (div-based, click to open)
```json
// selectors.json
{
  "userForm": {
    "customDropdownTrigger": "[data-testid='custom-dropdown-trigger']",
    "customDropdownOption": "[data-testid='dropdown-option-{{value}}']",
    "submitBtn": "[data-testid='form-submit']"
  }
}
```

```javascript
// In your custom template
async selectCustomDropdown(optionValue) {
  await this.click('customDropdownTrigger');
  await this.page.waitForTimeout(200); // wait for animation
  const optionSelector = this.selectors.customDropdownOption.replace('{{value}}', optionValue);
  await this.page.click(optionSelector);
}
```

```json
// testcases/user-form.json
{
  "testCase": "TC_FORM_002",
  "page": "userForm",
  "userRef": "valid_user",
  "steps": ["selectCustomDropdown", "submitForm"],
  "formData": {
    "selectCustomDropdown": "premium"
  },
  "expected": {
    "textVisible": "Premium Plan Selected"
  }
}
```

### 13.2 Radio Button Groups

#### Single Selection (Standard)
```json
// selectors.json
{
  "paymentForm": {
    "paymentMethodCredit": "[data-testid='payment-credit']",
    "paymentMethodDebit": "[data-testid='payment-debit']",
    "paymentMethodPaypal": "[data-testid='payment-paypal']",
    "submitBtn": "[data-testid='payment-submit']"
  }
}
```

```json
// testcases/payment.json
{
  "testCase": "TC_PAYMENT_001",
  "page": "paymentForm",
  "userRef": "valid_user",
  "steps": ["selectPaymentMethod", "submitForm"],
  "formData": {
    "selectPaymentMethod": "paymentMethodCredit"
  },
  "expected": {
    "elementVisible": "paymentMethodCredit",
    "textVisible": "Credit Card"
  },
  "tags": ["payment", "radio"]
}
```

**Template method:**
```javascript
async selectRadio(selectorKey) {
  const selector = this.selectors[selectorKey];
  await this.page.check(selector);
  await expect(this.page.locator(selector)).toBeChecked();
}
```

#### Radio Button with Labels (Click Label)
```json
// selectors.json
{
  "surveyForm": {
    "satisfactionVerySatisfied": "[data-testid='satisfaction-very-satisfied']",
    "satisfactionSatisfied": "[data-testid='satisfaction-satisfied']",
    "satisfactionNeutral": "[data-testid='satisfaction-neutral']",
    "satisfactionDissatisfied": "[data-testid='satisfaction-dissatisfied']",
    "submitBtn": "[data-testid='survey-submit']"
  }
}
```

```javascript
async selectSatisfaction(level) {
  const key = `satisfaction${level.charAt(0).toUpperCase() + level.slice(1)}`;
  await this.click(key);
}
```

### 13.3 Checkboxes (Multiple Selection)

```json
// selectors.json
{
  "preferencesForm": {
    "notifyEmail": "[data-testid='notify-email']",
    "notifySms": "[data-testid='notify-sms']",
    "notifyPush": "[data-testid='notify-push']",
    "marketingOptIn": "[data-testid='marketing-optin']",
    "submitBtn": "[data-testid='prefs-submit']"
  }
}
```

```json
// testcases/preferences.json
{
  "testCase": "TC_PREFS_001",
  "page": "preferencesForm",
  "userRef": "valid_user",
  "steps": ["setNotifications", "submitForm"],
  "formData": {
    "notifyEmail": true,
    "notifySms": false,
    "notifyPush": true,
    "marketingOptIn": false
  },
  "expected": {
    "elementVisible": "notifyEmail",
    "elementNotVisible": "notifySms"
  },
  "tags": ["preferences", "checkbox"]
}
```

**Template method:**
```javascript
async setCheckbox(selectorKey, checked) {
  const selector = this.selectors[selectorKey];
  const isChecked = await this.page.isChecked(selector).catch(() => false);
  if (isChecked !== checked) {
    await this.page.setChecked(selector, checked);
  }
}

async setMultipleCheckboxes(checkboxMap) {
  for (const [key, value] of Object.entries(checkboxMap)) {
    await this.setCheckbox(key, value);
  }
}
```

### 13.4 Modals / Popups / Dialogs

#### Standard Confirmation Dialog
```json
// selectors.json
{
  "deleteModal": {
    "deleteTriggerBtn": "[data-testid='delete-user-btn']",
    "modalOverlay": "[data-testid='modal-overlay']",
    "modalConfirmBtn": "[data-testid='modal-confirm']",
    "modalCancelBtn": "[data-testid='modal-cancel']",
    "modalMessage": "[data-testid='modal-message']"
  }
}
```

```json
// testcases/delete-user.json
{
  "testCase": "TC_DELETE_001",
  "page": "deleteModal",
  "userRef": "valid_user",
  "steps": ["confirmDelete"],
  "expected": {
    "textVisible": "User deleted successfully",
    "elementNotVisible": "modalOverlay"
  },
  "tags": ["delete", "modal"]
}
```

**Template method:**
```javascript
async confirmDelete() {
  await this.click('deleteTriggerBtn');
  await this.waitForSelector('modalOverlay', { state: 'visible' });
  
  // Verify modal content
  const message = await this.page.textContent(this.selectors.modalMessage);
  console.log('Modal message:', message);
  
  // Confirm
  await this.click('modalConfirmBtn');
  await this.waitForSelector('modalOverlay', { state: 'hidden' });
  await this.page.waitForLoadState('networkidle');
}

async cancelDelete() {
  await this.click('deleteTriggerBtn');
  await this.waitForSelector('modalOverlay', { state: 'visible' });
  await this.click('modalCancelBtn');
  await this.waitForSelector('modalOverlay', { state: 'hidden' });
}
```

#### Modal with Form Inside
```json
// selectors.json
{
  "editProfileModal": {
    "editTriggerBtn": "[data-testid='edit-profile-btn']",
    "modalOverlay": "[data-testid='edit-modal']",
    "modalFirstName": "[data-testid='modal-firstname']",
    "modalLastName": "[data-testid='modal-lastname']",
    "modalSaveBtn": "[data-testid='modal-save']",
    "modalCloseBtn": "[data-testid='modal-close']"
  }
}
```

```javascript
async editProfileInModal(firstName, lastName) {
  await this.click('editTriggerBtn');
  await this.waitForSelector('modalOverlay', { state: 'visible' });
  
  await this.fill('modalFirstName', firstName);
  await this.fill('modalLastName', lastName);
  
  await this.click('modalSaveBtn');
  await this.waitForSelector('modalOverlay', { state: 'hidden' });
  await this.page.waitForLoadState('networkidle');
}
```

#### Native Browser Alerts (alert/confirm/prompt)
```javascript
// In BaseTemplate or custom template
async handleAlert(accept = true, promptText = '') {
  this.page.on('dialog', async dialog => {
    console.log('Dialog message:', dialog.message());
    if (accept) {
      await dialog.accept(promptText);
    } else {
      await dialog.dismiss();
    }
  });
  
  // Trigger the action that opens the dialog
  await this.click('triggerBtn');
}
```

### 13.5 File Upload

```json
// selectors.json
{
  "uploadForm": {
    "fileInput": "[data-testid='file-upload']",
    "uploadBtn": "[data-testid='upload-submit']",
    "fileNameDisplay": "[data-testid='uploaded-filename']"
  }
}
```

```javascript
async uploadFile(selectorKey, filePath) {
  const selector = this.selectors[selectorKey];
  await this.page.setInputFiles(selector, filePath);
}

async uploadMultipleFiles(selectorKey, filePaths) {
  const selector = this.selectors[selectorKey];
  await this.page.setInputFiles(selector, filePaths);
}
```

```json
// testcases/file-upload.json
{
  "testCase": "TC_UPLOAD_001",
  "page": "uploadForm",
  "userRef": "valid_user",
  "steps": ["uploadAvatar", "submitForm"],
  "formData": {
    "uploadAvatar": "test-data/avatar.png"
  },
  "expected": {
    "textVisible": "avatar.png",
    "elementVisible": "fileNameDisplay"
  },
  "tags": ["upload", "file"]
}
```

### 13.6 Date Pickers

#### Native `<input type="date">`
```json
// selectors.json
{
  "bookingForm": {
    "checkInDate": "[data-testid='checkin-date']",
    "checkOutDate": "[data-testid='checkout-date']",
    "submitBtn": "[data-testid='booking-submit']"
  }
}
```

```javascript
async setDate(selectorKey, dateString) {
  // Format: YYYY-MM-DD
  const selector = this.selectors[selectorKey];
  await this.page.fill(selector, dateString);
}
```

#### Custom Calendar Widget
```json
// selectors.json
{
  "bookingForm": {
    "checkInTrigger": "[data-testid='checkin-picker']",
    "calendarPrevMonth": "[data-testid='cal-prev']",
    "calendarNextMonth": "[data-testid='cal-next']",
    "calendarDay": "[data-testid='cal-day-{{day}}']",
    "submitBtn": "[data-testid='booking-submit']"
  }
}
```

```javascript
async selectCalendarDate(targetDate) {
  // targetDate: { day: 15, month: 11, year: 2026 }
  await this.click('checkInTrigger');
  
  // Navigate to correct month/year
  while (true) {
    const currentMonth = await this.page.textContent('[data-testid="cal-current-month"]');
    const currentYear = await this.page.textContent('[data-testid="cal-current-year"]');
    
    if (parseInt(currentMonth) === targetDate.month && parseInt(currentYear) === targetDate.year) {
      break;
    }
    
    if (targetDate.year > parseInt(currentYear) || 
        (targetDate.year === parseInt(currentYear) && targetDate.month > parseInt(currentMonth))) {
      await this.click('calendarNextMonth');
    } else {
      await this.click('calendarPrevMonth');
    }
  }
  
  const daySelector = this.selectors.calendarDay.replace('{{day}}', targetDate.day.toString());
  await this.page.click(daySelector);
}
```

### 13.7 Auto-complete / Type-ahead

```json
// selectors.json
{
  "searchForm": {
    "searchInput": "[data-testid='search-input']",
    "suggestionList": "[data-testid='suggestions']",
    "suggestionItem": "[data-testid='suggestion-{{index}}']",
    "submitBtn": "[data-testid='search-submit']"
  }
}
```

```javascript
async searchWithAutocomplete(query, suggestionIndex = 0) {
  await this.fill('searchInput', query);
  await this.page.waitForTimeout(500); // wait for suggestions
  
  const suggestionSelector = this.selectors.suggestionItem.replace('{{index}}', suggestionIndex.toString());
  await this.page.waitForSelector(suggestionSelector, { state: 'visible' });
  await this.page.click(suggestionSelector);
  
  await this.click('submitBtn');
}
```

### 13.8 Drag and Drop

```json
// selectors.json
{
  "kanbanBoard": {
    "taskCard": "[data-testid='task-{{id}}']",
    "targetColumn": "[data-testid='column-{{name}}']"
  }
}
```

```javascript
async dragAndDrop(taskId, targetColumnName) {
  const taskSelector = this.selectors.taskCard.replace('{{id}}', taskId);
  const targetSelector = this.selectors.targetColumn.replace('{{name}}', targetColumnName);
  
  await this.page.dragAndDrop(taskSelector, targetSelector);
}
```

### 13.9 Hover / Tooltip / Context Menu

```javascript
async hoverAndVerifyTooltip(selectorKey, expectedTooltipText) {
  const selector = this.selectors[selectorKey];
  await this.page.hover(selector);
  await this.page.waitForTimeout(300);
  
  const tooltip = await this.page.locator('[data-testid="tooltip"]').textContent();
  if (!tooltip.includes(expectedTooltipText)) {
    throw new Error(`Tooltip mismatch. Expected: "${expectedTooltipText}", Got: "${tooltip}"`);
  }
}

async rightClickAndSelect(selectorKey, menuItemSelector) {
  const selector = this.selectors[selectorKey];
  await this.page.click(selector, { button: 'right' });
  await this.page.waitForSelector(menuItemSelector, { state: 'visible' });
  await this.page.click(menuItemSelector);
}
```

### 13.10 Keyboard Shortcuts / Special Keys

```javascript
async pressKey(selectorKey, key) {
  const selector = this.selectors[selectorKey];
  await this.page.focus(selector);
  await this.page.keyboard.press(key);
}

async typeWithShortcut(selectorKey, text, modifier = 'Control') {
  const selector = this.selectors[selectorKey];
  await this.page.focus(selector);
  await this.page.keyboard.down(modifier);
  await this.page.keyboard.type(text);
  await this.page.keyboard.up(modifier);
}

// Examples:
await this.pressKey('inputField', 'Enter');
await this.pressKey('inputField', 'Tab');
await this.typeWithShortcut('inputField', 'a'); // Select all
await this.typeWithShortcut('inputField', 'c'); // Copy
```

---

## 15. Complete Example: Complex Form with Multiple Element Types

> **Note:** As of v1.1.0, `RegistrationFormTemplate` ships as a **built-in template**. The code below is the actual implementation in `framework/page-templates/RegistrationFormTemplate.js` — you no longer need to create it yourself. Use `"page": "registrationForm"` directly in your test cases.

### 15.1 `selectors.json`
```json
{
  "registrationForm": {
    "firstName": "[data-testid='reg-firstname']",
    "lastName": "[data-testid='reg-lastname']",
    "email": "[data-testid='reg-email']",
    "password": "[data-testid='reg-password']",
    "confirmPassword": "[data-testid='reg-confirm-password']",
    "countryDropdown": "[data-testid='reg-country']",
    "subscriptionRadioMonthly": "[data-testid='sub-monthly']",
    "subscriptionRadioYearly": "[data-testid='sub-yearly']",
    "termsCheckbox": "[data-testid='reg-terms']",
    "marketingCheckbox": "[data-testid='reg-marketing']",
    "avatarUpload": "[data-testid='reg-avatar']",
    "birthDate": "[data-testid='reg-birthdate']",
    "bio": "[data-testid='reg-bio']",
    "submitBtn": "[data-testid='reg-submit']",
    "successMessage": "[data-testid='reg-success']"
  }
}
```

### 15.2 `testcases/registration.json`
```json
{
  "testCase": "TC_REG_001",
  "page": "registrationForm",
  "userRef": "valid_user",
  "steps": ["fillRegistration", "submitForm"],
  "formData": {
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "password": "SecurePass123!",
    "confirmPassword": "SecurePass123!",
    "countryDropdown": "US",
    "subscriptionRadioYearly": true,
    "termsCheckbox": true,
    "marketingCheckbox": false,
    "avatarUpload": "test-data/avatar.jpg",
    "birthDate": "1990-05-15",
    "bio": "Software tester with 5 years experience"
  },
  "expected": {
    "textVisible": "Registration successful",
    "elementVisible": "successMessage",
    "url": "/dashboard"
  },
  "tags": ["registration", "smoke", "complex-form"]
}
```

### 15.3 `RegistrationFormTemplate.js`
```javascript
const { BaseTemplate } = require('./BaseTemplate');

class RegistrationFormTemplate extends BaseTemplate {
  async fillRegistration(data) {
    // Text inputs
    await this.fill('firstName', data.firstName);
    await this.fill('lastName', data.lastName);
    await this.fill('email', data.email);
    await this.fill('password', data.password);
    await this.fill('confirmPassword', data.confirmPassword);
    await this.fill('bio', data.bio);
    
    // Dropdown
    await this.selectOption('countryDropdown', data.countryDropdown);
    
    // Radio buttons
    if (data.subscriptionRadioMonthly) {
      await this.click('subscriptionRadioMonthly');
    } else if (data.subscriptionRadioYearly) {
      await this.click('subscriptionRadioYearly');
    }
    
    // Checkboxes
    await this.setCheckbox('termsCheckbox', data.termsCheckbox);
    await this.setCheckbox('marketingCheckbox', data.marketingCheckbox);
    
    // File upload
    if (data.avatarUpload) {
      await this.uploadFile('avatarUpload', data.avatarUpload);
    }
    
    // Date picker (native)
    if (data.birthDate) {
      await this.setDate('birthDate', data.birthDate);
    }
  }
  
  // Reuse methods from BaseTemplate or add custom ones here
  async selectOption(selectorKey, value) {
    const selector = this.selectors[selectorKey];
    await this.page.selectOption(selector, value);
  }
  
  async setCheckbox(selectorKey, checked) {
    const selector = this.selectors[selectorKey];
    const isChecked = await this.page.isChecked(selector).catch(() => false);
    if (isChecked !== checked) {
      await this.page.setChecked(selector, checked);
    }
  }
  
  async uploadFile(selectorKey, filePath) {
    const selector = this.selectors[selectorKey];
    await this.page.setInputFiles(selector, filePath);
  }
  
  async setDate(selectorKey, dateString) {
    const selector = this.selectors[selectorKey];
    await this.page.fill(selector, dateString);
  }
}

module.exports = { RegistrationFormTemplate };
```

---

## 16. File Reference

| File | Purpose |
|------|---------|
| `generated.spec.js` | Entry point — loads Engine, generates tests |
| `playwright.config.js` | Playwright config (reporter, browsers, baseURL) |
| `framework/core/Engine.js` | Core test generation logic |
| `framework/core/TemplateRegistry.js` | Template registration & resolution |
| `framework/core/Comparator.js` | Assertion implementations |
| `framework/core/CredentialResolver.js` | User → credentials resolution |
| `framework/core/TestcaseValidator.js` | JSON schema validation |
| `framework/page-templates/*.js` | Reusable page interaction logic (Login, ChangePassword, Logout, GenericForm, OTP, RegistrationForm) |
| `projects/<name>/selectors.json` | CSS selectors per template |
| `projects/<name>/users.json` | Credentials |
| `projects/<name>/environments.json` | Base URLs per env |
| `projects/<name>/config.json` | Project settings |
| `projects/<name>/testcases/*.json` | Test cases |

---

## 17. Support & Contributing

- **Issues:** Report bugs / feature requests in project tracker
- **New Templates:** Follow Section 9 workflow
- **Questions:** Check troubleshooting (Section 12) first

---

*End of Manual*
