const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const fs = require('fs');
const path = require('path');

class TestcaseValidator {
  constructor(schemaPath = null) {
    this.ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(this.ajv);
    
    const schemaPathResolved = schemaPath || path.join(__dirname, 'schema', 'testcase.schema.json');
    const schema = JSON.parse(fs.readFileSync(schemaPathResolved, 'utf-8'));
    this.validate = this.ajv.compile(schema);
  }

  validateTestcase(testcase) {
    const valid = this.validate(testcase);
    if (!valid) {
      const errors = this.validate.errors.map(err => 
        `${err.instancePath || 'root'} ${err.message}`
      ).join('; ');
      throw new Error(`Testcase validation failed: ${errors}`);
    }
    return true;
  }

  validateAll(projectPath) {
    const testcasesDir = path.join(projectPath, 'testcases');
    if (!fs.existsSync(testcasesDir)) {
      throw new Error(`Testcases directory not found: ${testcasesDir}`);
    }

    const files = fs.readdirSync(testcasesDir).filter(f => f.endsWith('.json'));
    const results = [];

    for (const file of files) {
      const filePath = path.join(testcasesDir, file);
      try {
        const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const testcases = Array.isArray(content) ? content : [content];
        
        for (const tc of testcases) {
          this.validateTestcase(tc);
        }
        results.push({ file, status: 'valid', count: testcases.length });
      } catch (error) {
        results.push({ file, status: 'invalid', error: error.message });
      }
    }

    return results;
  }
}

module.exports = { TestcaseValidator };