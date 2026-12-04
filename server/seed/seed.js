const bcrypt = require('bcryptjs');
const db = require('../db/database');

function seedDatabase(forceReset = false) {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount > 0 && !forceReset) {
    return;
  }

  console.log('Seeding HostelCare database...');

  // Clear existing data in reverse dependency order
  db.exec(`
    DELETE FROM staff_categories;
    DELETE FROM feedback;
    DELETE FROM notifications;
    DELETE FROM vendor_details;
    DELETE FROM complaint_history;
    DELETE FROM complaints;
    DELETE FROM categories;
    DELETE FROM users;
    DELETE FROM sqlite_sequence;
  `);

  const saltRounds = 10;
  const insertUser = db.prepare(`
    INSERT INTO users (role, designation, name, username, password_hash, department, year, plf_number, is_active, is_available)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  // Admins
  const wardenPass = bcrypt.hashSync('Warden@123', saltRounds);
  const deputyPass = bcrypt.hashSync('Deputy@123', saltRounds);
  const wardenId = insertUser.run('admin', 'Warden', 'Warden', 'warden01', wardenPass, null, null, null, 1).lastInsertRowid;
  const deputyId = insertUser.run('admin', 'Deputy Warden', 'Deputy Warden', 'deputy01', deputyPass, null, null, null, 1).lastInsertRowid;

  // Staff
  const staffPass = bcrypt.hashSync('Staff@123', saltRounds);
  const staff1Id = insertUser.run('staff', 'Maintenance Staff', 'Maintenance Staff 1', 'staff01', staffPass, null, null, null, 1).lastInsertRowid;
  const staff2Id = insertUser.run('staff', 'Maintenance Staff', 'Maintenance Staff 2', 'staff02', staffPass, null, null, null, 1).lastInsertRowid;
  const staff3Id = insertUser.run('staff', 'Maintenance Staff', 'Maintenance Staff 3', 'staff03', staffPass, null, null, null, 1).lastInsertRowid;

  // Students
  const studentsData = [
    ['Minka Fathima', '727624BCA120', '16072006', 'Computer Application', 'Year 3', '24CG174'],
    ['Aarthi', '727624BIT102', '09052004', 'B.Tech Information Technology', 'Year 3', '24CG114'],
    ['Harshinee', '727624BCS173', '25032007', 'B.E Computer Science', 'Year 3', '24CG162'],
    ['Muthu Lakshmi', '727624BIT106', '24032007', 'B.Tech Information Technology', 'Year 3', '24CG175'],
    ['Malini Priya', '727624BEC027', '07082006', 'B.E Electronics and Communication Engineering', 'Year 3', '24CG169'],
  ];

  const studentIds = [];
  for (const [name, username, dob, dept, year, plf] of studentsData) {
    const hash = bcrypt.hashSync(dob, saltRounds);
    const id = insertUser.run('student', 'Student', name, username, hash, dept, year, plf, 1).lastInsertRowid;
    studentIds.push(id);
  }

  // Categories
  const insertCat = db.prepare('INSERT INTO categories (name, handled_by, is_active) VALUES (?, ?, 1)');
  const catElectrical = insertCat.run('Electrical', 'staff').lastInsertRowid;
  const catFurniture = insertCat.run('Furniture', 'staff').lastInsertRowid;
  const catPlumbing = insertCat.run('Plumbing', 'staff').lastInsertRowid;
  const catCleanliness = insertCat.run('Cleanliness', 'staff').lastInsertRowid;
  const catFood = insertCat.run('Food / Mess', 'staff').lastInsertRowid;
  const catWifi = insertCat.run('Internet / Wi-Fi', 'staff').lastInsertRowid;
  const catOthers = insertCat.run('Others', 'staff').lastInsertRowid;
  const catSecurity = insertCat.run('Security', 'admin').lastInsertRowid;

  // Staff specializations
  const insertStaffCat = db.prepare('INSERT INTO staff_categories (staff_id, category_id) VALUES (?, ?)');
  insertStaffCat.run(staff1Id, catElectrical);
  insertStaffCat.run(staff1Id, catFurniture);
  insertStaffCat.run(staff2Id, catPlumbing);
  insertStaffCat.run(staff2Id, catCleanliness);
  insertStaffCat.run(staff3Id, catFood);
  insertStaffCat.run(staff3Id, catWifi);
  insertStaffCat.run(staff3Id, catOthers);

  // Helper for timestamps
  const hoursAgo = (h) => {
    const d = new Date(Date.now() - h * 3600 * 1000);
    return d.toISOString().replace('T', ' ').slice(0, 19);
  };
  const dateDaysAgo = (days) => {
    const d = new Date(Date.now() - days * 86400 * 1000);
    return d.toISOString().slice(0, 10);
  };

  const insertComplaint = db.prepare(`
    INSERT INTO complaints (
      complaint_code, student_id, category_id, priority, description, block, room_no,
      date_of_occurrence, status, assigned_staff_id, assigned_by, assigned_at, assign_remark,
      claimed_by_admin_id, work_completed_at, verified_by, verified_at, verify_remark,
      reopen_reason, reopen_count, student_confirmed, escalation_level, created_at, updated_at, resolved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertHistory = db.prepare(`
    INSERT INTO complaint_history (complaint_id, status, note, changed_by, is_internal, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertVendor = db.prepare(`
    INSERT INTO vendor_details (
      complaint_id, attempt_no, vendor_name, contact, visit_date, estimated_cost,
      actual_cost, approval_status, admin_remark, approved_by, approved_at, completed_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, complaint_id, message, is_read, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  // 1. Pending unassigned (Escalated - 30h old)
  const c1 = insertComplaint.run(
    'HCMS-0001', studentIds[0], catElectrical, 'High',
    'Ceiling fan not working in room and making a loud sparking sound when switched on.',
    'A', 'A-204', dateDaysAgo(2), 'Pending',
    null, null, null, null, null, null, null, null, null, null, 0, null, 1,
    hoursAgo(30), hoursAgo(30), null
  ).lastInsertRowid;
  insertHistory.run(c1, 'Pending', 'Complaint registered by student', studentIds[0], 0, hoursAgo(30));
  insertNotif.run(wardenId, c1, 'Escalation: Complaint HCMS-0001 has been pending assignment for over 24 hours.', 0, hoursAgo(6));

  // 2. Pending unassigned (Recent)
  const c2 = insertComplaint.run(
    'HCMS-0002', studentIds[1], catPlumbing, 'Medium',
    'Tap leaking continuously in the 2nd floor common bathroom near the washbasin.',
    'B', 'Bathroom - Floor 2', dateDaysAgo(1), 'Pending',
    null, null, null, null, null, null, null, null, null, null, 0, null, 0,
    hoursAgo(4), hoursAgo(4), null
  ).lastInsertRowid;
  insertHistory.run(c2, 'Pending', 'Complaint registered by student', studentIds[1], 0, hoursAgo(4));
  insertNotif.run(wardenId, c2, 'New complaint HCMS-0002: Plumbing, Medium', 0, hoursAgo(4));
  insertNotif.run(deputyId, c2, 'New complaint HCMS-0002: Plumbing, Medium', 0, hoursAgo(4));

  // 3. Assigned to staff01
  const c3 = insertComplaint.run(
    'HCMS-0003', studentIds[2], catFurniture, 'Low',
    'Study table drawer hinge is broken and will not close properly.',
    'A', 'A-108', dateDaysAgo(2), 'Assigned',
    staff1Id, wardenId, hoursAgo(12), 'Please check and tighten or replace hinge.',
    null, null, null, null, null, null, 0, null, 0,
    hoursAgo(15), hoursAgo(12), null
  ).lastInsertRowid;
  insertHistory.run(c3, 'Pending', 'Complaint registered by student', studentIds[2], 0, hoursAgo(15));
  insertHistory.run(c3, 'Assigned', 'Assigned to Maintenance Staff 1', wardenId, 0, hoursAgo(12));
  insertNotif.run(staff1Id, c3, 'New complaint HCMS-0003 assigned to you. Remark: Please check and tighten or replace hinge.', 0, hoursAgo(12));

  // 4. Assigned to staff03 (Wi-Fi)
  const c4 = insertComplaint.run(
    'HCMS-0004', studentIds[3], catWifi, 'High',
    'Wi-Fi router on 3rd floor corridor has no internet connectivity since yesterday evening.',
    'C', 'Corridor - Floor 3', dateDaysAgo(1), 'Assigned',
    staff3Id, deputyId, hoursAgo(8), 'Check router power and LAN cable.',
    null, null, null, null, null, null, 0, null, 0,
    hoursAgo(10), hoursAgo(8), null
  ).lastInsertRowid;
  insertHistory.run(c4, 'Pending', 'Complaint registered by student', studentIds[3], 0, hoursAgo(10));
  insertHistory.run(c4, 'Assigned', 'Assigned to Maintenance Staff 3', deputyId, 0, hoursAgo(8));

  // 5. In Progress (staff02 - Cleanliness)
  const c5 = insertComplaint.run(
    'HCMS-0005', studentIds[4], catCleanliness, 'Medium',
    'Corridor dustbin area needs deep cleaning and disinfectant spray.',
    'B', 'B-302 Corridor', dateDaysAgo(2), 'In Progress',
    staff2Id, wardenId, hoursAgo(20), 'Clean today morning.',
    null, null, null, null, null, null, 0, null, 0,
    hoursAgo(22), hoursAgo(10), null
  ).lastInsertRowid;
  insertHistory.run(c5, 'Pending', 'Complaint registered by student', studentIds[4], 0, hoursAgo(22));
  insertHistory.run(c5, 'Assigned', 'Assigned to Maintenance Staff 2', wardenId, 0, hoursAgo(20));
  insertHistory.run(c5, 'In Progress', 'Staff started work', staff2Id, 0, hoursAgo(10));

  // 6. Forwarded to Vendor with Pending Approval (staff02)
  const c6 = insertComplaint.run(
    'HCMS-0006', studentIds[0], catPlumbing, 'High',
    'Main water supply pipe joint near Block A terrace is leaking heavily.',
    'A', 'Terrace Tank Area', dateDaysAgo(3), 'Forwarded to Vendor',
    staff2Id, wardenId, hoursAgo(36), 'Inspect and call external plumber if needed.',
    null, null, null, null, null, null, 0, null, 0,
    hoursAgo(40), hoursAgo(5), null
  ).lastInsertRowid;
  insertHistory.run(c6, 'Pending', 'Complaint registered by student', studentIds[0], 0, hoursAgo(40));
  insertHistory.run(c6, 'Assigned', 'Assigned to Maintenance Staff 2', wardenId, 0, hoursAgo(36));
  insertHistory.run(c6, 'In Progress', 'Staff started work', staff2Id, 0, hoursAgo(20));
  insertHistory.run(c6, 'Forwarded to Vendor', 'Forwarded to Sri Murugan Plumbing Works (Est. Rs. 1800)', staff2Id, 1, hoursAgo(5));
  insertVendor.run(c6, 1, 'Sri Murugan Plumbing Works', '9840123456', dateDaysAgo(0), 1800, null, 'Pending', null, null, null, null, hoursAgo(5));
  insertNotif.run(wardenId, c6, 'Vendor cost approval requested for HCMS-0006 (Rs. 1800).', 0, hoursAgo(5));

  // 7. Work Completed awaiting Warden verification (staff01 - Electrical)
  const c7 = insertComplaint.run(
    'HCMS-0007', studentIds[1], catElectrical, 'Medium',
    'Tube light flickering in room B-112.',
    'B', 'B-112', dateDaysAgo(3), 'Work Completed',
    staff1Id, wardenId, hoursAgo(48), 'Replace starter and tube.',
    null, hoursAgo(3), null, null, null, null, 0, null, 0,
    hoursAgo(50), hoursAgo(3), null
  ).lastInsertRowid;
  insertHistory.run(c7, 'Pending', 'Complaint registered by student', studentIds[1], 0, hoursAgo(50));
  insertHistory.run(c7, 'Assigned', 'Assigned to Maintenance Staff 1', wardenId, 0, hoursAgo(48));
  insertHistory.run(c7, 'In Progress', 'Staff started work', staff1Id, 0, hoursAgo(24));
  insertHistory.run(c7, 'Work Completed', 'Work completed by Maintenance Staff 1. Actual cost: Rs. 350', staff1Id, 1, hoursAgo(3));
  insertVendor.run(c7, 1, 'In-house / Local Electricals', '9840987654', dateDaysAgo(1), 400, 350, 'Approved', 'Approved for replacement', wardenId, hoursAgo(18), dateDaysAgo(0), hoursAgo(20));
  insertNotif.run(wardenId, c7, 'Work completed for HCMS-0007. Awaiting your verification.', 0, hoursAgo(3));
  insertNotif.run(deputyId, c7, 'Work completed for HCMS-0007. Awaiting your verification.', 0, hoursAgo(3));

  // 8. Resolved awaiting student confirmation (staff03 - Food / Mess)
  const c8 = insertComplaint.run(
    'HCMS-0008', studentIds[2], catFood, 'Medium',
    'Dining hall water cooler dispensing warm water since morning.',
    'Mess', 'Dining Hall', dateDaysAgo(4), 'Resolved',
    staff3Id, deputyId, hoursAgo(60), 'Check compressor and thermostat.',
    null, hoursAgo(15), wardenId, hoursAgo(10), 'Verified cooling is working.',
    null, 0, null, 0,
    hoursAgo(64), hoursAgo(10), hoursAgo(10)
  ).lastInsertRowid;
  insertHistory.run(c8, 'Pending', 'Complaint registered by student', studentIds[2], 0, hoursAgo(64));
  insertHistory.run(c8, 'Assigned', 'Assigned to Maintenance Staff 3', deputyId, 0, hoursAgo(60));
  insertHistory.run(c8, 'In Progress', 'Staff started work', staff3Id, 0, hoursAgo(40));
  insertHistory.run(c8, 'Work Completed', 'Thermostat reset and cleaned', staff3Id, 1, hoursAgo(15));
  insertHistory.run(c8, 'Resolved', 'Verified and marked resolved by Warden', wardenId, 0, hoursAgo(10));
  insertNotif.run(studentIds[2], c8, 'Your complaint HCMS-0008 has been resolved. Please confirm and rate.', 0, hoursAgo(10));

  // 9. Confirmed with feedback (staff03 - Others)
  const c9 = insertComplaint.run(
    'HCMS-0009', studentIds[3], catOthers, 'Low',
    'Window mosquito mesh torn in room C-205.',
    'C', 'C-205', dateDaysAgo(6), 'Confirmed',
    staff3Id, wardenId, hoursAgo(110), 'Replace mesh.',
    null, hoursAgo(80), wardenId, hoursAgo(75), 'Mesh replaced cleanly.',
    null, 0, 1, 0,
    hoursAgo(120), hoursAgo(70), hoursAgo(75)
  ).lastInsertRowid;
  insertHistory.run(c9, 'Pending', 'Complaint registered by student', studentIds[3], 0, hoursAgo(120));
  insertHistory.run(c9, 'Assigned', 'Assigned to Maintenance Staff 3', wardenId, 0, hoursAgo(110));
  insertHistory.run(c9, 'In Progress', 'Staff started work', staff3Id, 0, hoursAgo(96));
  insertHistory.run(c9, 'Work Completed', 'Mesh replaced', staff2Id, 1, hoursAgo(80));
  insertHistory.run(c9, 'Resolved', 'Verified and marked resolved by Warden', wardenId, 0, hoursAgo(75));
  insertHistory.run(c9, 'Confirmed', 'Student confirmed issue is fixed', studentIds[3], 0, hoursAgo(70));
  db.prepare('INSERT INTO feedback (complaint_id, student_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?)').run(
    c9, studentIds[3], 5, 'Very quick and neat work! Thank you.', hoursAgo(70)
  );

  // 10. Reopened awaiting reassignment
  const c10 = insertComplaint.run(
    'HCMS-0010', studentIds[4], catPlumbing, 'High',
    'Bathroom drain is clogged and water is overflowing.',
    'D', 'D-104', dateDaysAgo(5), 'Reopened',
    null, wardenId, hoursAgo(90), 'Clear drain blockage.',
    null, hoursAgo(50), deputyId, hoursAgo(45), 'Checked drain.',
    'Water started backing up again after 2 hours of use.', 1, 0, 0,
    hoursAgo(95), hoursAgo(6), hoursAgo(45)
  ).lastInsertRowid;
  insertHistory.run(c10, 'Pending', 'Complaint registered by student', studentIds[4], 0, hoursAgo(95));
  insertHistory.run(c10, 'Assigned', 'Assigned to Maintenance Staff 1', wardenId, 0, hoursAgo(90));
  insertHistory.run(c10, 'In Progress', 'Staff started work', staff1Id, 0, hoursAgo(70));
  insertHistory.run(c10, 'Work Completed', 'Drain cleared', staff1Id, 1, hoursAgo(50));
  insertHistory.run(c10, 'Resolved', 'Verified by Deputy Warden', deputyId, 0, hoursAgo(45));
  insertHistory.run(c10, 'Reopened', 'Student reported not fixed: Water started backing up again after 2 hours of use.', studentIds[4], 0, hoursAgo(6));
  insertNotif.run(wardenId, c10, 'Complaint HCMS-0010 was reopened by student.', 0, hoursAgo(6));

  // 11. Security complaint (Pending)
  const c11 = insertComplaint.run(
    'HCMS-0011', studentIds[0], catSecurity, 'High',
    'Main gate side latch is loose and does not lock properly at night.',
    'A', 'Main Gate', dateDaysAgo(1), 'Pending',
    null, null, null, null, null, null, null, null, null, null, 0, null, 0,
    hoursAgo(7), hoursAgo(7), null
  ).lastInsertRowid;
  insertHistory.run(c11, 'Pending', 'Security complaint registered by student', studentIds[0], 0, hoursAgo(7));
  insertNotif.run(wardenId, c11, 'New Security complaint HCMS-0011: High priority', 0, hoursAgo(7));
  insertNotif.run(deputyId, c11, 'New Security complaint HCMS-0011: High priority', 0, hoursAgo(7));

  console.log('Database seeded successfully with 10 users, 8 categories, and 11 complaints.');
}

if (require.main === module) {
  seedDatabase(true);
}

module.exports = { seedDatabase };
