const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db = require('../db/database');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { success: false, message: 'Too many login attempts. Please try again later.' },
});

// POST /api/auth/login
router.post('/login', loginLimiter, (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Invalid User ID or password' });
  }

  const cleanUsername = String(username).trim();
  const user = db.prepare(`
    SELECT id, role, designation, name, username, password_hash, department, year, plf_number, is_active, is_available
    FROM users WHERE LOWER(username) = LOWER(?)
  `).get(cleanUsername);

  if (!user || !user.is_active) {
    return res.status(401).json({ success: false, message: 'Invalid User ID or password' });
  }

  let candidatePassword = String(password);
  if (user.role === 'student') {
    // Strip -, /, ., and spaces from student DOB password
    candidatePassword = candidatePassword.replace(/[-/.\s]/g, '');
  }

  const isMatch = bcrypt.compareSync(candidatePassword, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid User ID or password' });
  }

  const token = jwt.sign(
    { id: user.id, role: user.role, username: user.username },
    JWT_SECRET,
    { expiresIn: '12h' }
  );

  const { password_hash, ...safeUser } = user;
  res.json({ success: true, token, user: safeUser });
});

// GET /api/me
router.get('/me', authenticate, (req, res) => {
  res.json({ success: true, user: req.user });
});

// POST /api/auth/change-password
router.post('/change-password', authenticate, (req, res) => {
  const { oldPassword, newPassword, confirmPassword } = req.body;
  if (!oldPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ success: false, message: 'All password fields are required' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'New passwords do not match' });
  }

  const user = db.prepare('SELECT id, role, password_hash FROM users WHERE id = ?').get(req.user.id);
  let oldCandidate = String(oldPassword);
  if (user.role === 'student') {
    oldCandidate = oldCandidate.replace(/[-/.\s]/g, '');
  }

  if (!bcrypt.compareSync(oldCandidate, user.password_hash)) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }

  const newHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user.id);

  res.json({ success: true, message: 'Password updated successfully' });
});

module.exports = router;
