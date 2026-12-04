
const { freshApp, agentFor } = require('./helpers');

const app = freshApp('mass-assignment');

describe('Profile update cannot change role', () => {
  test('staff sending role=admin to /profile is still refused /admin/users', async () => {
    const staff = await agentFor(app, 'jdoe');
    await staff.post('/profile').type('form').send({ name: 'Jane Doe', role: 'admin' });

    // Log in again so the new session token is built from the database
    const again = await agentFor(app, 'jdoe');
    const res = await again.get('/admin/users');

    expect(res.status).toBe(403);
    expect(res.text).not.toContain('rsmith'); // no user list leaked
  });

  test('staff can still change their own display name (legitimate use)', async () => {
    const staff = await agentFor(app, 'jdoe');
    await staff.post('/profile').type('form').send({ name: 'Jane D' });
    const again = await agentFor(app, 'jdoe');
    const res = await again.get('/');
    expect(res.text).toContain('Jane D');
  });
});
