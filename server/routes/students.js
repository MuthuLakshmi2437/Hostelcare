const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const PLF_REGEX = /^\d{2}[A-Z]{2}\d{3}$/;

// GET /api/students (admin)
router.get('/', authenticate, requireRole('admin'), (req, res) => {
  const { search, status } = req.query;
  let where = ["role = 'student'"];
  let params = [];

  if (status === 'active') {
    where.push('is_active = 1');
  } else if (status === 'inactive') {
    where.push('is_active = 0');
  }

  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
    where.push('(name LIKE ? OR username LIKE ? OR plf_number LIKE ? OR department LIKE ?)');
    params.push(q, q, q, q);
  }

  const students = db.prepare(`
    SELECT id, role, designation, name, username, department, year, plf_number, is_active, created_at
    FROM users
    WHERE ${where.join(' AND ')}
    ORDER BY id DESC
  `).all(...params);

  res.json({ success: true, students });
});

// POST /api/students (admin)
router.post('/', authenticate, requireRole('admin'), (req, res) => {
  const { name, username, dob, department, year, plf_number } = req.body;
  if (!name || !username || !dob || !department || !year || !plf_number) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }

  const cleanUsername = String(username).trim().toUpperCase();
  const cleanDob = String(dob).replace(/[-/.\s]/g, '');
  if (!/^\d{8}$/.test(cleanDob)) {
    return res.status(400).json({ success: false, message: 'Date of Birth must be 8 digits in DDMMYYYY format' });
  }

  const cleanPlf = String(plf_number).replace(/\s+/g, '').toUpperCase();
  if (!PLF_REGEX.test(cleanPlf)) {
    return res.status(400).json({ success: false, message: 'PLF number must match format 24CG174 (2 digits + 2 letters + 3 digits)' });
  }

  try {
    const hash = bcrypt.hashSync(cleanDob, 10);
    const result = db.prepare(`
      INSERT INTO users (role, designation, name, username, password_hash, department, year, plf_number, is_active, is_available)
      VALUES ('student', 'Student', ?, ?, ?, ?, ?, ?, 1, 1)
    `).run(String(name).trim(), cleanUsername, hash, String(department).trim(), String(year).trim(), cleanPlf);

    const student = db.prepare(`
      SELECT id, role, designation, name, username, department, year, plf_number, is_active, created_at
      FROM users WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, student });
  } catch (err) {
    if (err.message.includes('username')) {
      return res.status(400).json({ success: false, message: 'Roll number already exists' });
    }
    if (err.message.includes('plf_number')) {
      return res.status(400).json({ success: false, message: 'PLF number already exists' });
    }
    return res.status(400).json({ success: false, message: 'Failed to add student' });
  }
});

// PUT /api/students/:id (admin)
router.put('/:id', authenticate, requireRole('admin'), (req, res) => {
  const { name, department, year, plf_number } = req.body;
  const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'student'").get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  const cleanPlf = plf_number !== undefined
    ? String(plf_number).replace(/\s+/g, '').toUpperCase()
    : existing.plf_number;

  if (!PLF_REGEX.test(cleanPlf)) {
    return res.status(400).json({ success: false, message: 'PLF number must match format 24CG174' });
  }

  try {
    db.prepare(`
      UPDATE users SET name = ?, department = ?, year = ?, plf_number = ? WHERE id = ?
    `).run(
      name !== undefined ? String(name).trim() : existing.name,
      department !== undefined ? String(department).trim() : existing.department,
      year !== undefined ? String(year).trim() : existing.year,
      cleanPlf,
      req.params.id
    );

    const updated = db.prepare(`
      SELECT id, role, designation, name, username, department, year, plf_number, is_active, created_at
      FROM users WHERE id = ?
    `).get(req.params.id);
    res.json({ success: true, student: updated });
  } catch (err) {
    return res.status(400).json({ success: false, message: 'PLF number already exists' });
  }
});

// PATCH /api/students/:id/status (admin) - deactivate / reactivate
router.patch('/:id/status', authenticate, requireRole('admin'), (req, res) => {
  const { is_active } = req.body;
  const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'student'").get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  const nextActive = is_active ? 1 : 0;
  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(nextActive, req.params.id);
  res.json({ success: true, is_active: nextActive });
});

module.exports = router;
