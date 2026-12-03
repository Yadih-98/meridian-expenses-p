
// Shared test helpers. Each test file gets its own throwaway database.
const os = require('os');
const path = require('path');
const request = require('supertest');

// Seeded test accounts from seed.js (fictitious data, never real credentials)
const USERS = {
  jdoe:   { username: 'jdoe',   password: 'password1' },  // staff
  rsmith: { username: 'rsmith', password: 'letmein' },    // staff
  achen:  { username: 'achen',  password: 'Summer2026' }, // finance
  admin:  { username: 'admin',  password: 'admin' },      // admin
};

function freshApp(name) {
  process.env.APP_DB = path.join(os.tmpdir(), `meridian-test-${name}.db`);
  require('../../seed');            // recreates the database from scratch
  return require('../../server');   // the exported app, no port needed
}

async function agentFor(app, who) {
  const agent = request.agent(app); // keeps the session cookie between requests
  if (who !== 'anon') {
    await agent.post('/login').type('form').send(USERS[who]);
  }
  return agent;
}

module.exports = { freshApp, agentFor };
