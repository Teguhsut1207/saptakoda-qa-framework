# SaptaKoda QA Framework

Playwright-based **JSON-driven** web testing framework. Write E2E test cases in JSON — no Playwright code required for standard flows (login, logout, change password, forms, OTP, registration).

## 5-Minute Quick Start

```bash
# 1. Install
npm install
npm run install-browsers

# 2. Run the sample suite (uses the-internet.herokuapp.com — a public demo site)
npm test
```

You should see **9 passed** (3 test cases × 3 browsers: Chromium, Firefox, WebKit).

## Point at Your Own Target

```bash
# 1. Copy the sample project
cp -r projects/sample projects/my-app

# 2. Edit these 4 files in projects/my-app/:
#    - environments.json  → your target URL
#    - selectors.json     → CSS selectors matching your DOM
#    - users.json         → test credentials
#    - testcases/*.json   → your test scenarios

# 3. Run
QA_PROJECT=./projects/my-app QA_ENV=staging npm test
```

For the full file-by-file onboarding guide, see **§6. Onboarding a Real Target** in the manual.

## Documentation

Full technical manual: [`docs/manual/QA-TECHNICAL-MANUAL.md`](docs/manual/QA-TECHNICAL-MANUAL.md)

Key sections:
- **§4** — Writing test cases (JSON schema, assertion types, examples)
- **§6** — Onboarding a real target (which files to update, in what order)
- **§9** — Adding new page templates (when built-in templates aren't enough)
- **§10** — Credential handling (plaintext vs. env-var secrets)
- **§14** — Advanced element interactions (dropdowns, checkboxes, file upload, etc.)

## Built-in Page Templates

| `page` value | Template | Valid steps |
|---|---|---|
| `login` | LoginPageTemplate | `login` |
| `changePassword` | ChangePasswordPageTemplate | `changePassword` |
| `logout` | LogoutTemplate | `logout`, `login` |
| `genericForm` | GenericFormTemplate | `fillForm`, `submitForm` |
| `otp` | OtpPageTemplate | `enterOtp` |
| `registrationForm` | RegistrationFormTemplate | `fillRegistration`, `submitForm` |

## Assertion Types

| Key | Value | Description |
|---|---|---|
| `url` | `string` (regex) | URL must match |
| `textVisible` | `string` | Text must be present on page |
| `textNotVisible` | `string` | Text must NOT be present |
| `elementVisible` | `string` | Element (named key or CSS) must be visible |
| `elementNotVisible` | `string` | Element must be hidden |
| `elementCount` | `{ selector, count }` | Element count must equal N |
| `textValue` | `{ selector, text }` | Element must have exactly this text |
| `inputValue` | `{ selector, value }` | Input must have exactly this value |
| `attributeValue` | `{ selector, attribute, value }` | Element attribute must equal value |

## License

MIT