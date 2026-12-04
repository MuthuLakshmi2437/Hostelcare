const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const BUSY_THRESHOLD = parseInt(process.env.STAFF_BUSY_THRESHOLD || '3', 10);
const OVERLOADED_THRESHOLD = parseInt(process.env.STAFF_OVERLOADED_THRESHOLD || '6', 10);

function getAvailabilityBadge(openCount, isAvailable) {
  if (!isAvailable) return 'On Leave';
  if (openCount >= OVERLOADED_THRESHOLD) return 'Overloaded';
  if (openCount >= BUSY_THRESHOLD) return 'Busy';
  return 'Available';
}

function getStaffCategories(staffId) {
  return db.prepare(`
    SELECT c.id, c.name
    FROM staff_categories sc
    JOIN categories c ON sc.category_id = c.id
    WHERE sc.staff_id = ?
    ORDER BY c.id ASC
  `).all(staffId);
}

function syncStaffCategories(staffId, categoryIds) {
  if (!Array.isArray(categoryIds)) return;
  // Block Security (handled_by = 'admin')
  const validCats = categoryIds.length > 0
    ? db.prepare(`SELECT id FROM categories WHERE id IN (${categoryIds.map(() => '?').join(',')}) AND handled_by = 'staff'`).all(...categoryIds)
    : [];

  if (validCats.length !== categoryIds.length) {
    throw new Error('Security or invalid categories cannot be assigned to maintenance staff');
  }

  db.prepare('DELETE FROM staff_categories WHERE staff_id = ?').run(staffId);
  const ins = db.prepare('INSERT INTO staff_categories (staff_id, category_id) VALUES (?, ?)');
  for (const c of validCats) {
    ins.run(staffId, c.id);
  }
}

// GET /api/staff (admin) - list all staff with open complaint workload, availability, and categories
router.get('/', authenticate, requireRole('admin'), (req, res) => {
  const { category_id } = req.query;
  let staffList = db.prepare(`
    SELECT u.id, u.name, u.username, u.designation, u.is_active, u.is_available, u.created_at,
      (SELECT COUNT(*) FROM complaints c
       WHERE c.assigned_staff_id = u.id
         AND c.status IN ('Assigned', 'In Progress', 'Forwarded to Vendor', 'Work Completed')
      ) as open_count
    FROM users u
    WHERE u.role = 'staff'
    ORDER BY u.id ASC
  `).all();

  let enriched = staffList.map((s) => ({
    ...s,
    availability_status: getAvailabilityBadge(s.open_count, s.is_available === 1),
    categories: getStaffCategories(s.id),
  }));

  if (category_id) {
    const cid = Number(category_id);
    enriched = enriched.filter((s) => s.categories.some((c) => c.id === cid));
  }

  res.json({ success: true, staff: enriched });
});

// POST /api/staff (admin) - create staff with categories
router.post('/', authenticate, requireRole('admin'), (req, res) => {
  const { name, username, password, category_ids = [] } = req.body;
  if (!name || !username || !password) {
    return res.status(400).json({ success: false, message: 'Name, username, and password are required' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  try {
    const hash = bcrypt.hashSync(String(password), 10);
    const result = db.prepare(`
      INSERT INTO users (role, designation, name, username, password_hash, is_active, is_available)
      VALUES ('staff', 'Maintenance Staff', ?, ?, ?, 1, 1)
    `).run(String(name).trim(), String(username).trim(), hash);

    const staffId = result.lastInsertRowid;
    syncStaffCategories(staffId, category_ids.map(Number));

    const created = db.prepare(`
      SELECT id, role, designation, name, username, is_active, is_available, created_at
      FROM users WHERE id = ?
    `).get(staffId);
    res.status(201).json({
      success: true,
      staff: { ...created, open_count: 0, availability_status: 'Available', categories: getStaffCategories(staffId) },
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message.includes('UNIQUE') ? 'Username already exists' : err.message });
  }
});

// PUT /api/staff/:id (admin) - edit/deactivate/reactivate staff & categories
router.put('/:id', authenticate, requireRole('admin'), (req, res) => {
  const { name, is_active, is_available, password, category_ids } = req.body;
  const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'staff'").get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Staff member not found' });
  }

  if (is_active === false || is_active === 0) {
    const openCount = db.prepare(`
      SELECT COUNT(*) as count FROM complaints
      WHERE assigned_staff_id = ? AND status IN ('Assigned', 'In Progress', 'Forwarded to Vendor', 'Work Completed')
    `).get(req.params.id).count;
    if (openCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot deactivate ${existing.name} because they have ${openCount} open complaint(s). Please reassign them first.`,
      });
    }
  }

  try {
    if (Array.isArray(category_ids)) {
      syncStaffCategories(req.params.id, category_ids.map(Number));
    }

    const nextName = name !== undefined ? String(name).trim() : existing.name;
    const nextActive = is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active;
    const nextAvail = is_available !== undefined ? (is_available ? 1 : 0) : existing.is_available;

    db.prepare('UPDATE users SET name = ?, is_active = ?, is_available = ? WHERE id = ?').run(
      nextName,
      nextActive,
      nextAvail,
      req.params.id
    );

    if (password && String(password).length >= 6) {
      const hash = bcrypt.hashSync(String(password), 10);
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.params.id);
    }

    const updated = db.prepare(`
      SELECT id, role, designation, name, username, is_active, is_available, created_at
      FROM users WHERE id = ?
    `).get(req.params.id);
    res.json({ success: true, staff: { ...updated, categories: getStaffCategories(req.params.id) } });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/staff/:id/availability (admin)
router.patch('/:id/availability', authenticate, requireRole('admin'), (req, res) => {
  const { is_available } = req.body;
  const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'staff'").get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Staff member not found' });
  }

  const nextAvail = is_available ? 1 : 0;
  db.prepare('UPDATE users SET is_available = ? WHERE id = ?').run(nextAvail, req.params.id);
  res.json({ success: true, is_available: nextAvail });
});

module.exports = router;
