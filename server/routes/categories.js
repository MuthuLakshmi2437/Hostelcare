const express = require('express');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories
router.get('/', authenticate, (req, res) => {
  const includeInactive = req.user.role === 'admin' && req.query.all === 'true';
  const rows = includeInactive
    ? db.prepare('SELECT * FROM categories ORDER BY id ASC').all()
    : db.prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY id ASC').all();
  res.json({ success: true, categories: rows });
});

// POST /api/categories (admin)
router.post('/', authenticate, requireRole('admin'), (req, res) => {
  const { name, handled_by = 'staff' } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: 'Category name is required' });
  }
  if (!['staff', 'admin'].includes(handled_by)) {
    return res.status(400).json({ success: false, message: 'Invalid handled_by value' });
  }

  try {
    const result = db.prepare('INSERT INTO categories (name, handled_by, is_active) VALUES (?, ?, 1)').run(
      String(name).trim(),
      handled_by
    );
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, category });
  } catch (err) {
    return res.status(400).json({ success: false, message: 'Category name already exists' });
  }
});

// PUT /api/categories/:id (admin)
router.put('/:id', authenticate, requireRole('admin'), (req, res) => {
  const { name, handled_by, is_active } = req.body;
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Category not found' });
  }

  const nextName = name !== undefined ? String(name).trim() : existing.name;
  const nextHandled = handled_by !== undefined ? handled_by : existing.handled_by;
  const nextActive = is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active;

  try {
    db.prepare('UPDATE categories SET name = ?, handled_by = ?, is_active = ? WHERE id = ?').run(
      nextName,
      nextHandled,
      nextActive,
      req.params.id
    );
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    res.json({ success: true, category });
  } catch (err) {
    return res.status(400).json({ success: false, message: 'Category name already exists' });
  }
});

// DELETE /api/categories/:id (admin) - cannot delete if has complaints, disable instead
router.delete('/:id', authenticate, requireRole('admin'), (req, res) => {
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Category not found' });
  }

  const count = db.prepare('SELECT COUNT(*) as count FROM complaints WHERE category_id = ?').get(req.params.id).count;
  if (count > 0) {
    db.prepare('UPDATE categories SET is_active = 0 WHERE id = ?').run(req.params.id);
    return res.json({
      success: true,
      disabled: true,
      message: 'Category has existing complaints so it was disabled instead of deleted.',
    });
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Category deleted' });
});

module.exports = router;
