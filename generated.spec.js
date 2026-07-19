const { test } = require('@playwright/test');
const { Engine } = require('./framework/core/Engine');
const path = require('path');

const projectPath = process.env.QA_PROJECT || path.join(__dirname, 'projects/sample');
const env = process.env.QA_ENV || 'staging';

const engine = new Engine({ projectPath, env });

engine.loadProjectConfig();
const testcases = engine.loadTestcases();
const validTestcases = engine.validateAndResolve(testcases);

for (const tc of validTestcases) {
  const testTitle = tc.tags && tc.tags.length > 0 
    ? `[${tc.tags.join(',')}] ${tc.testCase}` 
    : tc.testCase;

  test(testTitle, async ({ page }) => {
    await engine.runTestCase(page, tc);
  });
}

test.afterAll(async () => {
  console.log('All tests completed');
});