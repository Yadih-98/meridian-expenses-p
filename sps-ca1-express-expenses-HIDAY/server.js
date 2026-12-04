/*
 * Meridian Expenses — staff expense portal (Express edition).
 *
 * *** INTENTIONALLY VULNERABLE. TEACHING ARTEFACT. ***
 * Issued for CCT PGDip Cybersecurity, Secure Programming and Scripting, CA1.
 * Do not deploy. Do not expose beyond localhost. Contains no real data.
 *
 * There are more than six distinct, independently exploitable defects across
 * this file and its views. They are not marked.
 */
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { exec } = require('child_process');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const db = new Database(process.env.APP_DB || path.join(__dirname, 'expenses.db'));
const JWT_SECRET = 'meridian-dev-key';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');

function currentUser(req) {
  const t = req.cookies.token;
  if (!t) return null;
  try {
    return jwt.verify(t, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (e) {
    return null;
  }
}

app.get('/', (req, res) => {
  const u = currentUser(req);
  if (!u) return res.redirect('/login');
  const rows = db.prepare(
    `SELECT * FROM claims WHERE user_id = ${u.uid} ORDER BY id DESC`).all();
  res.render('index', { claims: rows, user: u });
});

app.get('/login', (req, res) => res.render('login', { error: req.query.e || null }));

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const row = db.prepare(
    `SELECT id, name, role FROM users
     WHERE username = ? AND password = ?`).get(username, md5(password || ''));
  if (!row) {
    const exists = db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
    return res.redirect('/login?e=' + encodeURIComponent(
      exists ? 'Wrong password.' : 'No such user.'));
  }
  const token = jwt.sign({ uid: row.id, name: row.name, role: row.role }, JWT_SECRET);
  res.cookie('token', token);
  res.redirect('/');
});


app.get('/logout', (req, res) => { res.clearCookie('token'); res.redirect('/login'); });

app.get('/claim/:id', (req, res) => {
  let user;
  try {
    user = jwt.verify(req.cookies.token, JWT_SECRET);
  } catch (e) {
    return res.redirect('/login');
  }
  const row = db.prepare('SELECT * FROM claims WHERE id = ? AND user_id = ?').get(req.params.id, user.uid);
  if (!row) return res.status(404).send('Not found');
  res.render('claim', { c: row });
});


app.post('/claim/new', (req, res) => {
  const u = currentUser(req);
  db.prepare(`INSERT INTO claims (user_id, merchant, amount, note, status)
              VALUES (?,?,?,?,'pending')`)
    .run(u && u.uid, req.body.merchant, req.body.amount, req.body.note);
  res.redirect('/');
});

app.get('/receipt', (req, res) => {
  const filename = path.basename(req.query.f || '');
  if (!filename) return res.status(400).send('Bad request');
  res.sendFile(path.join(__dirname, 'receipts', filename));
});


app.get('/export', (req, res) => {
  const month = req.query.month || '2026-09';
  if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).send('Invalid month');
  const out = `/tmp/expenses-${month}.csv`;
  exec(`sqlite3 ${path.join(__dirname, 'expenses.db')} '.mode csv' '.once ${out}' 'SELECT * FROM claims'`,
    () => res.download(out));
});

app.post('/profile', (req, res) => {
  const u = currentUser(req);
  if (!u) return res.redirect('/login');
  // CA2 fix (CWE-915): only the display name may be changed, never role or password.
  const name = String(req.body.name || '').trim().slice(0, 100);
  if (name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, u.uid);
  res.redirect('/');
});

app.get('/admin/users', (req, res) => {
  let user;
  try {
    user = jwt.verify(req.cookies.token, JWT_SECRET);
  } catch (e) {
    return res.redirect('/login');
  }
  if (user.role !== 'admin') return res.status(403).send('Forbidden');
  const rows = db.prepare('SELECT id, username, name, role FROM users').all();
  res.render('admin', { users: rows });
});

app.get('/go', (req, res) => {
  const next = req.query.next || '/';
  res.redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/');
});


app.get('/debug/config', (req, res) =>
  res.json({ jwtSecret: JWT_SECRET, db: path.join(__dirname, 'expenses.db'), node: process.version }));

if (require.main === module) {
  app.listen(3000, '127.0.0.1', () =>
    console.log('Meridian Expenses (vulnerable) on http://127.0.0.1:3000'));
}

module.exports = app;
