const cron = require('node-cron');
const db = require('../db/database');

function checkEscalations() {
  const unit = (process.env.ESCALATION_UNIT || 'hours').toLowerCase();
  const wardenAfter = parseInt(process.env.WARDEN_ESCALATION_AFTER || '24', 10);
  const deputyAfter = parseInt(process.env.DEPUTY_ESCALATION_AFTER || '48', 10);

  const multiplierMs = unit === 'minutes' ? 60 * 1000 : 3600 * 1000;
  const now = Date.now();

  const pending = db.prepare(`
    SELECT c.id, c.complaint_code, c.escalation_level, c.created_at
    FROM complaints c
    WHERE c.status = 'Pending' AND c.assigned_staff_id IS NULL AND c.claimed_by_admin_id IS NULL
  `).all();

  const warden = db.prepare("SELECT id FROM users WHERE role = 'admin' AND designation = 'Warden' AND is_active = 1").get();
  const deputy = db.prepare("SELECT id FROM users WHERE role = 'admin' AND designation = 'Deputy Warden' AND is_active = 1").get();

  for (const c of pending) {
    const createdMs = new Date(c.created_at.replace(' ', 'T') + 'Z').getTime();
    const ageUnits = (now - createdMs) / multiplierMs;

    if (ageUnits >= deputyAfter && c.escalation_level < 2) {
      db.prepare('UPDATE complaints SET escalation_level = 2 WHERE id = ?').run(c.id);
      if (deputy) {
        db.prepare('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)').run(
          deputy.id,
          c.id,
          `Escalation Level 2: Complaint ${c.complaint_code} has been pending assignment for over ${deputyAfter} ${unit}.`
        );
      }
    } else if (ageUnits >= wardenAfter && c.escalation_level < 1) {
      db.prepare('UPDATE complaints SET escalation_level = 1 WHERE id = ?').run(c.id);
      if (warden) {
        db.prepare('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)').run(
          warden.id,
          c.id,
          `Escalation Level 1: Complaint ${c.complaint_code} has been pending assignment for over ${wardenAfter} ${unit}.`
        );
      }
    }
  }
}

function startEscalationCron() {
  // Run every minute
  cron.schedule('* * * * *', () => {
    try {
      checkEscalations();
    } catch (err) {
      console.error('Escalation cron error:', err.message);
    }
  });
}

module.exports = { startEscalationCron, checkEscalations };
