// TEST 1 - Access-control matrix (horizontal and vertical authorisation)
// One test per row of policy.json. CWE-639 / CWE-862 / CWE-863, WSTG-ATHZ-02 / -04.
const { rules } = require('./policy.json');
const { freshApp, agentFor } = require('./helpers');

const app = freshApp('access-policy');

describe('Access-control policy (policy.json)', () => {
  test.each(rules)('$who GET $path -> $expect ($cwe)', async (rule) => {
    const agent = await agentFor(app, rule.who);
    const res = await agent.get(rule.path);

    expect(res.status).toBe(rule.expect);
    // Assert on data, not only the status code
    if (rule.mustNotContain) expect(res.text).not.toContain(rule.mustNotContain);
    if (rule.mustContain) expect(res.text).toContain(rule.mustContain);
  });
});
