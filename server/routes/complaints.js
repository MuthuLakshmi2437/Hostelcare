const express = require('express');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Helper: notify all admins
function notifyAdmins(complaintId, message) {
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin' AND is_active = 1").all();
  const stmt = db.prepare('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)');
  for (const a of admins) {
    stmt.run(a.id, complaintId, message);
  }
}

function notifyUser(userId, complaintId, message) {
  if (!userId) return;
  db.prepare('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)').run(
    userId,
    complaintId,
    message
  );
}

function addHistory(complaintId, status, note, changedBy, isInternal = 0) {
  db.prepare(
    'INSERT INTO complaint_history (complaint_id, status, note, changed_by, is_internal) VALUES (?, ?, ?, ?, ?)'
  ).run(complaintId, status, note || null, changedBy, isInternal ? 1 : 0);
}

// Student status mapping: Forwarded to Vendor & Work Completed -> In Progress
function mapStudentStatus(status) {
  if (status === 'Forwarded to Vendor' || status === 'Work Completed') {
    return 'In Progress';
  }
  return status;
}

const STUDENT_TIMELINE_LABELS = {
  Pending: 'Complaint Registered',
  Assigned: 'Assigned to Maintenance',
  'In Progress': 'Work In Progress',
  'Under Review': 'Under Review',
  'Action Taken': 'Action Taken',
  Resolved: 'Resolved',
  Reopened: 'Reopened',
  Confirmed: 'Confirmed',
};

// Strip all internal/vendor/cost/proof fields for students
function sanitizeComplaintForStudent(c) {
  return {
    id: c.id,
    complaint_code: c.complaint_code,
    student_id: c.student_id,
    category_id: c.category_id,
    category_name: c.category_name,
    handled_by: c.handled_by,
    priority: c.priority,
    description: c.description,
    block: c.block,
    room_no: c.room_no,
    date_of_occurrence: c.date_of_occurrence,
    photo: c.photo,
    status: mapStudentStatus(c.status),
    reopen_reason: c.reopen_reason,
    reopen_count: c.reopen_count,
    student_confirmed: c.student_confirmed,
    escalation_level: c.escalation_level,
    created_at: c.created_at,
    updated_at: c.updated_at,
    resolved_at: c.resolved_at,
  };
}

function getComplaintByIdRaw(id) {
  return db.prepare(`
    SELECT c.*,
      cat.name as category_name, cat.handled_by as handled_by,
      s.name as student_name, s.username as student_username, s.department as student_department, s.plf_number as student_plf,
      st.name as assigned_staff_name, st.username as assigned_staff_username,
      ab.name as assigned_by_name,
      ca.name as claimed_by_admin_name,
      vb.name as verified_by_name
    FROM complaints c
    JOIN categories cat ON c.category_id = cat.id
    JOIN users s ON c.student_id = s.id
    LEFT JOIN users st ON c.assigned_staff_id = st.id
    LEFT JOIN users ab ON c.assigned_by = ab.id
    LEFT JOIN users ca ON c.claimed_by_admin_id = ca.id
    LEFT JOIN users vb ON c.verified_by = vb.id
    WHERE c.id = ?
  `).get(id);
}

// GET /api/complaints
router.get('/', authenticate, (req, res) => {
  const { status, category_id, priority, staff_id, search, queue } = req.query;
  let where = [];
  let params = [];

  if (req.user.role === 'student') {
    where.push('c.student_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'staff') {
    where.push('c.assigned_staff_id = ?');
    params.push(req.user.id);
  }

  if (status) {
    if (req.user.role === 'student' && status === 'In Progress') {
      where.push("c.status IN ('In Progress', 'Forwarded to Vendor', 'Work Completed')");
    } else {
      where.push('c.status = ?');
      params.push(status);
    }
  }
  if (category_id) {
    where.push('c.category_id = ?');
    params.push(category_id);
  }
  if (priority) {
    where.push('c.priority = ?');
    params.push(priority);
  }
  if (staff_id && req.user.role === 'admin') {
    where.push('c.assigned_staff_id = ?');
    params.push(staff_id);
  }
  if (queue === 'pending' && req.user.role === 'admin') {
    where.push("c.status = 'Pending' AND cat.handled_by = 'staff'");
  } else if (queue === 'security' && req.user.role === 'admin') {
    where.push("cat.handled_by = 'admin'");
  } else if (queue === 'verification' && req.user.role === 'admin') {
    where.push("c.status = 'Work Completed'");
  } else if (queue === 'reopened' && req.user.role === 'admin') {
    where.push("c.status = 'Reopened'");
  } else if (queue === 'vendor-approvals' && req.user.role === 'admin') {
    where.push("c.status = 'Forwarded to Vendor' AND EXISTS (SELECT 1 FROM vendor_details vd WHERE vd.complaint_id = c.id AND vd.approval_status = 'Pending')");
  }

  if (search) {
    const q = `%${String(search).trim()}%`;
    where.push('(c.complaint_code LIKE ? OR c.description LIKE ? OR c.room_no LIKE ? OR s.name LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const orderBy = req.user.role === 'staff'
    ? "ORDER BY CASE c.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, c.created_at DESC"
    : 'ORDER BY c.created_at DESC';

  const rows = db.prepare(`
    SELECT c.*,
      cat.name as category_name, cat.handled_by as handled_by,
      s.name as student_name, s.username as student_username, s.department as student_department, s.plf_number as student_plf,
      st.name as assigned_staff_name,
      ca.name as claimed_by_admin_name
    FROM complaints c
    JOIN categories cat ON c.category_id = cat.id
    JOIN users s ON c.student_id = s.id
    LEFT JOIN users st ON c.assigned_staff_id = st.id
    LEFT JOIN users ca ON c.claimed_by_admin_id = ca.id
    ${whereClause}
    ${orderBy}
  `).all(...params);

  if (req.user.role === 'student') {
    return res.json({ success: true, complaints: rows.map(sanitizeComplaintForStudent) });
  }

  res.json({ success: true, complaints: rows });
});

// GET /api/complaints/:id
router.get('/:id', authenticate, (req, res) => {
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) {
    return res.status(404).json({ success: false, message: 'Complaint not found' });
  }

  if (req.user.role === 'student' && c.student_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  if (req.user.role === 'staff' && c.assigned_staff_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  const fb = db.prepare(`
    SELECT f.*, u.name as student_name
    FROM feedback f JOIN users u ON f.student_id = u.id
    WHERE f.complaint_id = ?
  `).get(c.id);

  if (req.user.role === 'student') {
    const rawHistory = db.prepare(`
      SELECT id, status, created_at FROM complaint_history
      WHERE complaint_id = ? AND is_internal = 0
      ORDER BY created_at ASC, id ASC
    `).all(c.id);

    const timeline = rawHistory.map((h) => {
      const mappedStatus = mapStudentStatus(h.status);
      return {
        id: h.id,
        status: mappedStatus,
        label: STUDENT_TIMELINE_LABELS[mappedStatus] || mappedStatus,
        created_at: h.created_at,
      };
    });

    return res.json({
      success: true,
      complaint: sanitizeComplaintForStudent(c),
      timeline,
      feedback: fb || null,
    });
  }

  // Admin & Staff get full history & vendor details
  const history = db.prepare(`
    SELECT h.*, u.name as changed_by_name, u.role as changed_by_role, u.designation as changed_by_designation
    FROM complaint_history h
    JOIN users u ON h.changed_by = u.id
    WHERE h.complaint_id = ?
    ORDER BY h.created_at ASC, h.id ASC
  `).all(c.id);

  const vendors = db.prepare(`
    SELECT vd.*, ab.name as approved_by_name
    FROM vendor_details vd
    LEFT JOIN users ab ON vd.approved_by = ab.id
    WHERE vd.complaint_id = ?
    ORDER BY vd.attempt_no DESC, vd.id DESC
  `).all(c.id);

  res.json({
    success: true,
    complaint: c,
    timeline: history,
    vendors,
    feedback: fb || null,
  });
});

// POST /api/complaints (student raises complaint)
router.post('/', authenticate, requireRole('student'), upload.single('photo'), (req, res) => {
  const { category_id, priority, description, block, room_no, date_of_occurrence } = req.body;

  if (!category_id || !priority || !description || !block || !room_no || !date_of_occurrence) {
    return res.status(400).json({ success: false, message: 'All required fields must be filled' });
  }
  if (String(description).trim().length < 10) {
    return res.status(400).json({ success: false, message: 'Description must be at least 10 characters' });
  }
  if (!['High', 'Medium', 'Low'].includes(priority)) {
    return res.status(400).json({ success: false, message: 'Invalid priority' });
  }

  // No future dates
  const today = new Date().toISOString().slice(0, 10);
  if (date_of_occurrence > today) {
    return res.status(400).json({ success: false, message: 'Date of occurrence cannot be in the future' });
  }

  const cat = db.prepare('SELECT * FROM categories WHERE id = ? AND is_active = 1').get(category_id);
  if (!cat) {
    return res.status(400).json({ success: false, message: 'Invalid or disabled category' });
  }

  const lastRow = db.prepare('SELECT MAX(id) as maxId FROM complaints').get();
  const nextNum = (lastRow.maxId || 0) + 1;
  const code = `HCMS-${String(nextNum).padStart(4, '0')}`;
  const photoPath = req.file ? `/uploads/${req.file.filename}` : null;

  const result = db.prepare(`
    INSERT INTO complaints (
      complaint_code, student_id, category_id, priority, description, block, room_no,
      date_of_occurrence, photo, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
  `).run(
    code,
    req.user.id,
    cat.id,
    priority,
    String(description).trim(),
    String(block).trim(),
    String(room_no).trim(),
    date_of_occurrence,
    photoPath
  );

  const complaintId = result.lastInsertRowid;
  addHistory(complaintId, 'Pending', 'Complaint registered by student', req.user.id, 0);

  notifyUser(req.user.id, complaintId, `Complaint ${code} registered`);
  notifyAdmins(complaintId, `New complaint ${code}: ${cat.name}, ${priority}`);

  const created = getComplaintByIdRaw(complaintId);
  res.status(201).json({ success: true, complaint: sanitizeComplaintForStudent(created) });
});

// POST /api/complaints/:id/assign (admin manual assign or reassign)
router.post('/:id/assign', authenticate, requireRole('admin'), (req, res) => {
  const { staff_id, remark } = req.body;
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });

  if (c.handled_by === 'admin') {
    return res.status(400).json({ success: false, message: 'Security complaints are handled by admins, not staff' });
  }
  if (!['Pending', 'Assigned', 'Reopened'].includes(c.status)) {
    return res.status(400).json({ success: false, message: `Cannot assign complaint in ${c.status} status` });
  }

  const staff = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'staff' AND is_active = 1").get(staff_id);
  if (!staff) {
    return res.status(404).json({ success: false, message: 'Selected staff member not found or inactive' });
  }
  if (!staff.is_available) {
    return res.status(400).json({ success: false, message: 'Selected staff member is currently On Leave' });
  }

  const handlesCategory = db.prepare(
    'SELECT 1 FROM staff_categories WHERE staff_id = ? AND category_id = ?'
  ).get(staff.id, c.category_id);
  if (!handlesCategory) {
    return res.status(400).json({
      success: false,
      message: `${staff.name} does not handle ${c.category_name} complaints`,
    });
  }

  const isReassign = c.status === 'Reopened' || c.assigned_staff_id !== null;
  db.prepare(`
    UPDATE complaints
    SET status = 'Assigned',
        assigned_staff_id = ?,
        assigned_by = ?,
        assigned_at = datetime('now'),
        assign_remark = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(staff.id, req.user.id, remark ? String(remark).trim() : null, c.id);

  addHistory(
    c.id,
    'Assigned',
    `${isReassign ? 'Reassigned' : 'Assigned'} to ${staff.name}${remark ? `: ${remark}` : ''}`,
    req.user.id,
    0
  );

  notifyUser(
    staff.id,
    c.id,
    `${isReassign ? 'Reassigned' : 'New'} complaint ${c.complaint_code} assigned to you.${remark ? ` Remark: ${remark}` : ''}`
  );
  notifyUser(c.student_id, c.id, `Your complaint ${c.complaint_code} has been ${isReassign ? 'reassigned' : 'assigned'}.`);

  res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
});

// POST /api/complaints/:id/claim (admin claims Security complaint)
router.post('/:id/claim', authenticate, requireRole('admin'), (req, res) => {
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.handled_by !== 'admin') {
    return res.status(400).json({ success: false, message: 'Only Security complaints can be claimed' });
  }
  if (c.claimed_by_admin_id) {
    return res.status(400).json({ success: false, message: `Already claimed by ${c.claimed_by_admin_name}` });
  }

  db.prepare(`
    UPDATE complaints
    SET claimed_by_admin_id = ?, status = 'Under Review', updated_at = datetime('now')
    WHERE id = ?
  `).run(req.user.id, c.id);

  addHistory(c.id, 'Under Review', `Claimed by ${req.user.name} (${req.user.designation})`, req.user.id, 0);
  res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
});

// POST /api/complaints/:id/security-action (admin updates Security complaint)
router.post('/:id/security-action', authenticate, requireRole('admin'), (req, res) => {
  const { status, remark } = req.body;
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.handled_by !== 'admin') {
    return res.status(400).json({ success: false, message: 'Not a Security complaint' });
  }
  if (!['Action Taken', 'Resolved'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid security status' });
  }

  if (status === 'Resolved') {
    db.prepare(`
      UPDATE complaints
      SET status = 'Resolved', verified_by = ?, verified_at = datetime('now'), verify_remark = ?, resolved_at = datetime('now'), updated_at = datetime('now')
      WHERE id = ?
    `).run(req.user.id, remark ? String(remark).trim() : null, c.id);
    addHistory(c.id, 'Resolved', remark || 'Security issue resolved by admin', req.user.id, 0);
    notifyUser(c.student_id, c.id, `Your complaint ${c.complaint_code} has been resolved. Please confirm and rate.`);
  } else {
    db.prepare(`
      UPDATE complaints SET status = 'Action Taken', updated_at = datetime('now') WHERE id = ?
    `).run(c.id);
    addHistory(c.id, 'Action Taken', remark || 'Action taken by admin', req.user.id, 0);
  }

  res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
});

// POST /api/complaints/:id/start (assigned staff starts work)
router.post('/:id/start', authenticate, requireRole('staff'), (req, res) => {
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.assigned_staff_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  if (c.status !== 'Assigned') {
    return res.status(400).json({ success: false, message: `Cannot start work from ${c.status} status` });
  }

  db.prepare("UPDATE complaints SET status = 'In Progress', updated_at = datetime('now') WHERE id = ?").run(c.id);
  addHistory(c.id, 'In Progress', `Work started by ${req.user.name}`, req.user.id, 0);
  res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
});

// POST /api/complaints/:id/vendor (assigned staff forwards to vendor)
router.post('/:id/vendor', authenticate, requireRole('staff'), (req, res) => {
  const { vendor_name, contact, visit_date, estimated_cost } = req.body;
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.assigned_staff_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  if (!['In Progress', 'Forwarded to Vendor'].includes(c.status)) {
    return res.status(400).json({ success: false, message: `Cannot forward to vendor from ${c.status} status` });
  }

  if (!vendor_name || !contact || !visit_date || estimated_cost === undefined) {
    return res.status(400).json({ success: false, message: 'All vendor fields are required' });
  }
  if (!/^\d{10}$/.test(String(contact).trim())) {
    return res.status(400).json({ success: false, message: 'Vendor contact must be a valid 10-digit number' });
  }

  const prev = db.prepare('SELECT MAX(attempt_no) as maxAttempt FROM vendor_details WHERE complaint_id = ?').get(c.id);
  const attemptNo = (prev.maxAttempt || 0) + 1;

  db.prepare(`
    INSERT INTO vendor_details (complaint_id, attempt_no, vendor_name, contact, visit_date, estimated_cost, approval_status)
    VALUES (?, ?, ?, ?, ?, ?, 'Pending')
  `).run(c.id, attemptNo, String(vendor_name).trim(), String(contact).trim(), visit_date, Number(estimated_cost));

  db.prepare("UPDATE complaints SET status = 'Forwarded to Vendor', updated_at = datetime('now') WHERE id = ?").run(c.id);
  addHistory(
    c.id,
    'Forwarded to Vendor',
    `Forwarded to ${String(vendor_name).trim()} (Est. Rs. ${estimated_cost})`,
    req.user.id,
    1
  );

  notifyAdmins(c.id, `Vendor cost approval requested for ${c.complaint_code} (Rs. ${estimated_cost}).`);
  res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
});

// POST /api/complaints/:id/vendor-approval (admin approves or rejects vendor cost)
router.post('/:id/vendor-approval', authenticate, requireRole('admin'), (req, res) => {
  const { decision, remark } = req.body;
  if (!['Approved', 'Rejected'].includes(decision)) {
    return res.status(400).json({ success: false, message: 'Decision must be Approved or Rejected' });
  }

  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });

  const latestVendor = db.prepare(
    'SELECT * FROM vendor_details WHERE complaint_id = ? ORDER BY attempt_no DESC, id DESC LIMIT 1'
  ).get(c.id);

  if (!latestVendor || latestVendor.approval_status !== 'Pending') {
    return res.status(400).json({ success: false, message: 'No pending vendor request found' });
  }

  db.prepare(`
    UPDATE vendor_details
    SET approval_status = ?, admin_remark = ?, approved_by = ?, approved_at = datetime('now')
    WHERE id = ?
  `).run(decision, remark ? String(remark).trim() : null, req.user.id, latestVendor.id);

  addHistory(
    c.id,
    'Forwarded to Vendor',
    `Vendor request ${decision} by ${req.user.name}${remark ? `: ${remark}` : ''}`,
    req.user.id,
    1
  );

  notifyUser(
    c.assigned_staff_id,
    c.id,
    `Vendor cost for ${c.complaint_code} was ${decision}.${remark ? ` Remark: ${remark}` : ''}`
  );

  res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
});

// POST /api/complaints/:id/complete (assigned staff marks Work Completed with proof photo REQUIRED)
router.post('/:id/complete', authenticate, requireRole('staff'), upload.single('proof_photo'), (req, res) => {
  const { actual_cost, completed_date, note } = req.body;
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.assigned_staff_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  if (!['In Progress', 'Forwarded to Vendor'].includes(c.status)) {
    return res.status(400).json({ success: false, message: `Cannot mark completed from ${c.status} status` });
  }
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Proof photo is required to mark work completed' });
  }

  const proofPath = `/uploads/${req.file.filename}`;
  const costVal = actual_cost !== undefined && actual_cost !== '' ? Number(actual_cost) : null;

  if (costVal !== null) {
    const latestVendor = db.prepare(
      'SELECT * FROM vendor_details WHERE complaint_id = ? ORDER BY attempt_no DESC, id DESC LIMIT 1'
    ).get(c.id);
    if (latestVendor) {
      db.prepare('UPDATE vendor_details SET actual_cost = ?, completed_date = ? WHERE id = ?').run(
        costVal,
        completed_date || new Date().toISOString().slice(0, 10),
        latestVendor.id
      );
    }
  }

  db.prepare(`
    UPDATE complaints
    SET status = 'Work Completed',
        proof_photo = ?,
        work_completed_at = datetime('now'),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(proofPath, c.id);

  addHistory(
    c.id,
    'Work Completed',
    `Work completed by ${req.user.name}${costVal !== null ? ` (Actual cost: Rs. ${costVal})` : ''}${note ? `. ${note}` : ''}`,
    req.user.id,
    1
  );

  // ONLY admins notified; student is NOT notified
  notifyAdmins(c.id, `Work completed for ${c.complaint_code}. Awaiting your verification.`);

  res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
});

// POST /api/complaints/:id/verify (admin Verify & Mark Resolved OR Send back to staff)
router.post('/:id/verify', authenticate, requireRole('admin'), (req, res) => {
  const { action, remark } = req.body;
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.status !== 'Work Completed') {
    return res.status(400).json({ success: false, message: 'Complaint is not awaiting verification' });
  }

  if (action === 'resolve') {
    db.prepare(`
      UPDATE complaints
      SET status = 'Resolved',
          verified_by = ?,
          verified_at = datetime('now'),
          verify_remark = ?,
          resolved_at = datetime('now'),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(req.user.id, remark ? String(remark).trim() : null, c.id);

    addHistory(c.id, 'Resolved', `Verified and marked resolved by ${req.user.name}`, req.user.id, 0);
    notifyUser(c.student_id, c.id, `Your complaint ${c.complaint_code} has been resolved. Please confirm and rate.`);
    return res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
  }

  if (action === 'send_back') {
    if (!remark || !String(remark).trim()) {
      return res.status(400).json({ success: false, message: 'Reason is required when sending back to staff' });
    }
    db.prepare("UPDATE complaints SET status = 'In Progress', updated_at = datetime('now') WHERE id = ?").run(c.id);
    addHistory(c.id, 'In Progress', `Sent back to staff by ${req.user.name}: ${String(remark).trim()}`, req.user.id, 1);
    notifyUser(c.assigned_staff_id, c.id, `Complaint ${c.complaint_code} sent back for rework: ${String(remark).trim()}`);
    return res.json({ success: true, complaint: getComplaintByIdRaw(c.id) });
  }

  res.status(400).json({ success: false, message: 'Invalid verification action' });
});

// POST /api/complaints/:id/confirm (student Confirms or Reopens)
router.post('/:id/confirm', authenticate, requireRole('student'), (req, res) => {
  const { confirmed, reason } = req.body;
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.student_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  if (c.status !== 'Resolved') {
    return res.status(400).json({ success: false, message: 'Only Resolved complaints can be confirmed or reopened' });
  }

  if (confirmed) {
    db.prepare(`
      UPDATE complaints SET status = 'Confirmed', student_confirmed = 1, updated_at = datetime('now') WHERE id = ?
    `).run(c.id);
    addHistory(c.id, 'Confirmed', 'Student confirmed issue is fixed', req.user.id, 0);
    return res.json({ success: true, complaint: sanitizeComplaintForStudent(getComplaintByIdRaw(c.id)) });
  }

  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ success: false, message: 'Reason is required when reopening a complaint' });
  }

  db.prepare(`
    UPDATE complaints
    SET status = 'Reopened',
        student_confirmed = 0,
        reopen_reason = ?,
        reopen_count = reopen_count + 1,
        assigned_staff_id = NULL,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(String(reason).trim(), c.id);

  addHistory(c.id, 'Reopened', `Student reported not fixed: ${String(reason).trim()}`, req.user.id, 0);
  // Goes ONLY to admins (NOT directly to staff)
  notifyAdmins(c.id, `Complaint ${c.complaint_code} was reopened by student: ${String(reason).trim()}`);

  res.json({ success: true, complaint: sanitizeComplaintForStudent(getComplaintByIdRaw(c.id)) });
});

// POST /api/complaints/:id/feedback (student submits 1-5 stars + comment after Confirmed)
router.post('/:id/feedback', authenticate, requireRole('student'), (req, res) => {
  const { rating, comment } = req.body;
  const c = getComplaintByIdRaw(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Complaint not found' });
  if (c.student_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  if (c.status !== 'Confirmed') {
    return res.status(400).json({ success: false, message: 'Feedback can only be submitted after confirming resolution' });
  }
  const numRating = Number(rating);
  if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
  }

  try {
    db.prepare('INSERT INTO feedback (complaint_id, student_id, rating, comment) VALUES (?, ?, ?, ?)').run(
      c.id,
      req.user.id,
      numRating,
      comment ? String(comment).trim() : null
    );
    notifyAdmins(c.id, `Feedback received: ${numRating} stars for ${c.complaint_code}`);
    res.status(201).json({ success: true, message: 'Feedback submitted' });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Feedback already submitted for this complaint' });
  }
});

module.exports = router;
