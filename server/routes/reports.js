const express = require('express');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/reports (admin)
router.get('/', authenticate, requireRole('admin'), (req, res) => {
  const { startDate, endDate, category_id, status } = req.query;
  let where = [];
  let params = [];

  if (startDate) {
    where.push("date(c.created_at) >= date(?)");
    params.push(startDate);
  }
  if (endDate) {
    where.push("date(c.created_at) <= date(?)");
    params.push(endDate);
  }
  if (category_id) {
    where.push('c.category_id = ?');
    params.push(category_id);
  }
  if (status) {
    where.push('c.status = ?');
    params.push(status);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) as count FROM complaints c ${whereClause}`).get(...params).count;
  const resolvedCount = db.prepare(
    `SELECT COUNT(*) as count FROM complaints c ${whereClause ? whereClause + ' AND' : 'WHERE'} c.status IN ('Resolved', 'Confirmed')`
  ).get(...params).count;

  const avgResRow = db.prepare(`
    SELECT AVG((julianday(c.resolved_at) - julianday(c.created_at)) * 24) as avg_hours
    FROM complaints c
    ${whereClause ? whereClause + ' AND' : 'WHERE'} c.resolved_at IS NOT NULL
  `).get(...params);

  const byCategory = db.prepare(`
    SELECT cat.name as name, COUNT(c.id) as count
    FROM categories cat
    LEFT JOIN complaints c ON c.category_id = cat.id ${where.length ? 'AND ' + where.join(' AND ') : ''}
    GROUP BY cat.id
    ORDER BY count DESC
  `).all(...params);

  const byStatus = db.prepare(`
    SELECT c.status as name, COUNT(*) as value
    FROM complaints c
    ${whereClause}
    GROUP BY c.status
  `).all(...params);

  const byPriority = db.prepare(`
    SELECT c.priority as name, COUNT(*) as value
    FROM complaints c
    ${whereClause}
    GROUP BY c.priority
  `).all(...params);

  const perDay = db.prepare(`
    SELECT date(c.created_at) as date, COUNT(*) as count
    FROM complaints c
    ${whereClause}
    GROUP BY date(c.created_at)
    ORDER BY date ASC
    LIMIT 30
  `).all(...params);

  const vendorExpenses = db.prepare(`
    SELECT c.complaint_code, cat.name as category_name, vd.vendor_name, vd.estimated_cost, vd.actual_cost, vd.approval_status, vd.completed_date
    FROM vendor_details vd
    JOIN complaints c ON vd.complaint_id = c.id
    JOIN categories cat ON c.category_id = cat.id
    ${whereClause}
    ORDER BY vd.created_at DESC
  `).all(...params);

  const totalVendorExpense = vendorExpenses.reduce((sum, v) => sum + (v.actual_cost || 0), 0);

  const staffPerformance = db.prepare(`
    SELECT u.id, u.name, u.username, u.is_available,
      COUNT(c.id) as total_assigned,
      SUM(CASE WHEN c.status IN ('Resolved', 'Confirmed') THEN 1 ELSE 0 END) as resolved_count,
      SUM(CASE WHEN c.status IN ('Assigned', 'In Progress', 'Forwarded to Vendor', 'Work Completed') THEN 1 ELSE 0 END) as open_count,
      AVG(CASE WHEN c.resolved_at IS NOT NULL THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24 END) as avg_hours,
      (SELECT AVG(f.rating) FROM feedback f JOIN complaints fc ON f.complaint_id = fc.id WHERE fc.assigned_staff_id = u.id) as avg_rating
    FROM users u
    LEFT JOIN complaints c ON c.assigned_staff_id = u.id
    WHERE u.role = 'staff'
    GROUP BY u.id
    ORDER BY u.id ASC
  `).all();

  res.json({
    success: true,
    summary: {
      total,
      resolvedCount,
      avgResolutionHours: avgResRow.avg_hours ? Number(avgResRow.avg_hours.toFixed(1)) : 0,
      totalVendorExpense,
    },
    byCategory,
    byStatus,
    byPriority,
    perDay,
    vendorExpenses,
    staffPerformance,
  });
});

// GET /api/reports/feedback (admin)
router.get('/feedback', authenticate, requireRole('admin'), (req, res) => {
  const { category_id, staff_id, rating } = req.query;
  let where = [];
  let params = [];

  if (category_id) {
    where.push('c.category_id = ?');
    params.push(category_id);
  }
  if (staff_id) {
    where.push('c.assigned_staff_id = ?');
    params.push(staff_id);
  }
  if (rating) {
    where.push('f.rating = ?');
    params.push(rating);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const items = db.prepare(`
    SELECT f.*, c.complaint_code, cat.name as category_name,
      s.name as student_name, s.username as student_username,
      st.name as staff_name
    FROM feedback f
    JOIN complaints c ON f.complaint_id = c.id
    JOIN categories cat ON c.category_id = cat.id
    JOIN users s ON f.student_id = s.id
    LEFT JOIN users st ON c.assigned_staff_id = st.id
    ${whereClause}
    ORDER BY f.created_at DESC
  `).all(...params);

  const avgByCategory = db.prepare(`
    SELECT cat.name, ROUND(AVG(f.rating), 2) as avg_rating, COUNT(f.id) as count
    FROM feedback f
    JOIN complaints c ON f.complaint_id = c.id
    JOIN categories cat ON c.category_id = cat.id
    GROUP BY cat.id
  `).all();

  const avgByStaff = db.prepare(`
    SELECT st.name, ROUND(AVG(f.rating), 2) as avg_rating, COUNT(f.id) as count
    FROM feedback f
    JOIN complaints c ON f.complaint_id = c.id
    JOIN users st ON c.assigned_staff_id = st.id
    GROUP BY st.id
  `).all();

  res.json({ success: true, feedback: items, avgByCategory, avgByStaff });
});

module.exports = router;
