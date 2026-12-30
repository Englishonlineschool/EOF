/**
 * EOF student-portal EMAIL notifications (Google Apps Script on englishonlineforum@gmail.com).
 *
 * Every 10 minutes this script reads the portal's Firestore database (as the project owner) and emails:
 *   • a STUDENT when her teacher or the school sent her something she hasn't read yet
 *     (chat message, badge, stamp, result, comment, answer to her reply);
 *   • a TEACHER when one of her students wrote to her (chat) or replied to a badge/comment/result
 *     (Mr. Mashel's students → mashelauma@gmail.com);
 *   • the SCHOOL (admin) when a student wrote to "The school".
 * Only things that are still UNREAD 5 minutes after they were sent are emailed, so people who are
 * on the website at that moment don't get an email as well. One email per person per run (a short digest).
 * Students whose record has emailNotify == false (admin: student form) get no emails.
 *
 * LESSON REMINDERS (added 27 Nov 2026) — every 5 minutes `sendReminders` emails:
 *   • each STUDENT with a login email: on the morning of a lesson day (from 09:00 in her city) and about
 *     10 minutes before the lesson starts (time in her city);
 *   • each TEACHER (email on her teacher profile; Mr. Mashel's go to mashelauma@gmail.com): one morning list of the
 *     day's lessons with a signed PDF (from 07:00 in her city) — one email a day, nothing per lesson;
 *   • the student and the teacher when a lesson is RESCHEDULED (a make-up lesson is created in the portal).
 * Cancelled and rescheduled lessons get no reminders; make-up lessons do. Students whose record has
 * remindEmail == false get no reminders (admin: student form → “Lesson reminders”).
 *
 * SETUP (once): script.google.com → New project “EOF portal notifications” → paste this file as Code.gs and
 * appsscript.json from the same folder (Project Settings → “Show appsscript.json manifest file”) →
 * choose the function “setup” → Run → allow access. It creates the timers (digests every 10 minutes,
 * reminders every 5 minutes) and emails a test message to the school. To stop: run “stop”.
 * After pasting a NEW version of this file, run “setup” once more so the reminder timer is created.
 * Gmail limit on a free account: 100 emails a day.
 */
const PROJECT = 'eof-student-portal';
const SCHOOL_EMAIL = 'englishonlineforum@gmail.com';   // school matters: messages to "The school", setup and summary emails
const MASHEL_EMAIL = 'mashelauma@gmail.com';           // Mr. Mashel's own lessons and students (reminders, his students' chats and replies)
const isMashel_ = function (name) { return norm_(name) === 'mashel auma'; };
const SITE = 'https://www.englishonlineforum.com';
const DELAY_MIN = 5;           // wait this long before emailing (the person may read it on the website)
const MAX_PER_RUN = 40;        // safety limit on emails per run
const BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';

function setup() {
  stop();
  ScriptApp.newTrigger('sendDigests').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('sendReminders').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('hourlyJobs').timeBased().everyHours(1).create();                                   // package alerts + parents' monthly reports
  ScriptApp.newTrigger('backupNow').timeBased().onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(3).create();  // weekly backup, emailed to the school
  const props = PropertiesService.getScriptProperties();
  props.setProperty('cutoff', new Date(Date.now() - DELAY_MIN * 60000).toISOString());
  if (!props.getProperty('mkSince')) props.setProperty('mkSince', new Date().toISOString());
  CacheService.getScriptCache().remove('students');
  const n = listStudents_().length;   // checks that the database can be read
  MailApp.sendEmail(SCHOOL_EMAIL, 'EOF portal notifications are on',
    'Email notifications for the student portal are now running every 10 minutes, and lesson reminders every 5 minutes ' +
    '(morning of the lesson day and about 10 minutes before each lesson, to students, parents and teachers). ' +
    'Lesson-package alerts are checked every hour, parents get a monthly progress report on the 1st, and the portal is backed up ' +
    'by email to the school every Saturday at 03:00. ' + n + ' student records found.',
    { name: 'English Online Forum' });
}
function stop() { ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); }); }

// ---------- Main job (every 10 minutes) ----------
function sendDigests() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    try { feedbackMail_(); } catch (e) { console.warn('feedback mail: ' + e); }   // questionnaire answers and placement feedback
    try { blogAlert_(); } catch (e) { console.warn('blog alert: ' + e); }      // new posts, comments and reports on the blog → the school
    try { blogConfirm_(); } catch (e) { console.warn('blog confirm: ' + e); }  // people who asked for the blog emails → a link to confirm
    const props = PropertiesService.getScriptProperties();
    const until = new Date(Date.now() - DELAY_MIN * 60000);
    const since = new Date(props.getProperty('cutoff') || (until.getTime() - 15 * 60000));
    if (until <= since) return;
    const out = collect_(since, until);
    let sent = 0;
    Object.keys(out).forEach(function (to) {
      if (sent >= MAX_PER_RUN) return;
      const m = out[to];
      try { send_(to, m.subject, m.text, m.html); sent++; }
      catch (e) { console.warn('mail to ' + to + ' failed: ' + e); }
    });
    props.setProperty('cutoff', until.toISOString());
    if (sent) console.log('Sent ' + sent + ' notification email(s).');
  } finally { lock.releaseLock(); }
}

// ---------- Placement questionnaire and feedback (25 Dec 2026), run with the digests every 10 minutes ----------
// 1) questionnaires with mailed == false → EOF (Mr. Mashel's own students → mashelauma@gmail.com, everyone else → the school).
// 2) feedbacks with mail == 'queued' (only the admin can queue them) → the student, with the PDF attached; the stored PDF is then removed.
function find_(collection, field, value) {
  const res = fetch_(BASE + ':runQuery', { structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: value } }, limit: 15 } });
  return (res || []).filter(function (r) { return r.document; }).map(function (r) { return doc_(r.document); });
}
function feedbackMail_() {
  const byId = {}; let students = null;
  find_('questionnaires', 'mailed', { booleanValue: false }).forEach(function (q) {
    if (q.studentId && !students) { students = listStudents_(); students.forEach(function (s) { byId[s.id] = s; }); }
    if (MailApp.getRemainingDailyQuota() < 40) return;   // keep the day's emails for lessons and messages — this one waits (it is already in the admin panel)
    const s = byId[q.studentId], to = s && isMashel_(s.teacher) ? MASHEL_EMAIL : SCHOOL_EMAIL, rows = [['Contact', q.contact], ['Student number', q.studentNumber], ['Test', q.test], ['Grade', q.grade], ['Estimated level', q.level && q.level + (q.pct != null ? ' (' + q.pct + '/100)' : '')], ['Form language', q.language]]
      .concat((q.answers || []).map(function (a) { return [a.question, a.answer]; })).filter(function (r) { return r[1]; });
    patch_('questionnaires/' + q.id, { mailed: true });   // first, so a mail problem can never send it twice
    const inner = '<p style="margin:0 0 12px"><b>' + esc_(q.name) + '</b> answered the questionnaire after the placement test.</p>' + rows.map(function (r) { return '<div style="border-top:1px solid #E6EBF5;padding:9px 0"><div style="font-size:12px;color:#6B7385">' + esc_(r[0]) + '</div>' + esc_(r[1]) + '</div>'; }).join('');
    send_(to, 'New questionnaire: ' + clip_(q.name, 80) + (q.level ? ' — ' + q.level : ''), q.name + ' answered the questionnaire.\n\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n'),
      shell_(to === MASHEL_EMAIL ? 'Mr. Mashel' : 'EOF team', inner, SITE + '/eof-admin.html', 'Open the admin panel', 'Admin → Feedback: see the answers and write the feedback.'));
  });
  find_('feedbacks', 'mail', { stringValue: 'queued' }).forEach(function (f) {
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(f.email || '')) || !f.pdf) { patch_('feedbacks/' + f.id, { mail: 'failed' }); return; }
    patch_('feedbacks/' + f.id, { mail: 'sent' });
    try {
      const pdf = Utilities.newBlob(Utilities.base64Decode(f.pdf), 'application/pdf', String(f.fileName || 'EOF-Feedback.pdf').replace(/[^\w.\- ]/g, '_'));
      const inner = '<p style="margin:0 0 10px">Your placement test feedback is ready' + (f.level ? '. Your estimated level is <b>' + esc_(f.level) + '</b>' : '') + '.</p><p style="margin:0">The attached PDF shows your strengths, what to work on and your next steps.</p>';
      send_(f.email, 'Your placement test feedback — English Online Forum', 'Your placement test feedback is ready. Please see the attached PDF.',
        shell_(String(f.name || 'there').split(' ')[0], inner, f.studentId ? SITE + '/eof-account.html#messages' : SITE, f.studentId ? 'Open my account' : 'Visit our website', 'Questions? Write to ' + SCHOOL_EMAIL + ' or WhatsApp +996 995-648-111.'), [pdf]);
      patch_('feedbacks/' + f.id, { pdf: '' });
    } catch (e) { console.warn('feedback to ' + f.id + ' failed: ' + e); patch_('feedbacks/' + f.id, { mail: 'failed' }); }
  });
}

// Works out who gets what for everything that happened between `since` and `until`.
function collect_(since, until) {
  const students = listStudents_(), byId = {};
  students.forEach(function (s) { byId[s.id] = s; });
  const teachers = list_('teachers');
  const teacherEmail = function (name) {
    const k = norm_(name), t = teachers.filter(function (x) { return norm_(x.name) === k && x.email && x.active !== false; })[0];
    return t ? t.email : null;
  };
  const teacherTitle = function (name) {
    const k = norm_(name), t = teachers.filter(function (x) { return norm_(x.name) === k; })[0];
    return t && t.title ? String(t.title).replace(/\.?$/, '.') + ' ' + t.name : (name || 'your teacher');
  };
  const inTime = function (ts) { const d = ts ? new Date(ts) : null; return d && d > since && d <= until; };
  const box = {};   // email → {to, role, name, items[]}
  const add = function (email, role, name, item) {
    if (!email) return;
    email = String(email).trim().toLowerCase();
    (box[email] = box[email] || { role: role, name: name, items: [] }).items.push(item);
  };

  // 1) Chat conversations (inbox/{sid}_{teacher|school})
  query_(null, 'inbox', 'lastAt', since).forEach(function (c) {
    if (!inTime(c.lastAt)) return;
    const s = byId[c.sid]; if (!s) return;
    if (c.lastByRole === 'staff' && c.unreadStudent && wantsEmail_(s)) {
      add(s.email, 'student', s.name, { kind: 'chat', who: c.tid === 'school' ? 'English Online Forum (the school)' : teacherTitle(s.teacher), text: c.lastText, link: SITE + '/eof-account.html#chatCard' });
    }
    if (c.lastByRole === 'student' && c.unreadStaff) {
      const item = { kind: 'chat', who: s.name, text: c.lastText, link: SITE + '/eof-admin.html?chat=' + encodeURIComponent(c.sid) + '&t=' + (c.tid === 'school' ? 'school' : 'teacher') };   // opens that conversation
      if (c.tid === 'school') add(SCHOOL_EMAIL, 'school', 'English Online Forum', item);
      else add(isMashel_(s.teacher) ? MASHEL_EMAIL : (teacherEmail(s.teacher) || SCHOOL_EMAIL), 'teacher', s.teacher, item);   // no teacher email → the school
    }
  });

  // 2) Badges, stamps, results, comments (students/{sid}/feed) — only students who can log in
  students.filter(function (s) { return s.authUid && s.portalBlocked !== true && s.status !== 'left'; }).forEach(function (s) {
    query_('students/' + s.id, 'feed', 'at', since).forEach(function (f) {
      if (!inTime(f.at)) return;
      if (f.byRole !== 'student' && f.readByStudent === false && !f.feedback && wantsEmail_(s)) {   // placement feedback has its own email with the PDF
        add(s.email, 'student', s.name, { kind: f.type, who: f.byName || teacherTitle(s.teacher), title: f.title, text: f.body, points: f.points, link: SITE + '/eof-account.html#messages' });
      }
      if (f.type === 'reply' && f.readByTeacher === false) {
        add(isMashel_(s.teacher) ? MASHEL_EMAIL : (teacherEmail(s.teacher) || SCHOOL_EMAIL), 'teacher', s.teacher, { kind: 'reply', who: s.name, title: f.title, text: f.body, link: SITE + '/eof-admin.html?student=' + encodeURIComponent(s.id) + '&mt=' + (/^Re: Homework:/.test(String(f.title || '')) ? 'homework' : 'progress') });
      }
    });
  });

  const out = {};
  Object.keys(box).forEach(function (to) { out[to] = render_(box[to]); });
  return out;
}

const wantsEmail_ = function (s) { return s.email && s.emailNotify !== false && s.portalBlocked !== true && s.status !== 'left'; };
const norm_ = function (n) { return String(n || '').toLowerCase().replace(/^\s*(mr|mrs|ms|miss|dr)\.?\s+/, '').replace(/\s+/g, ' ').trim(); };

// ---------- Email ----------
const LABEL = { chat: 'New message', award: 'New badge', stamp: 'New stamp', result: 'New result', comment: 'Feedback', milestone: 'Well done', reply: 'Reply' };
function render_(b) {
  const n = b.items.length, first = String(b.name || '').split(' ')[0] || 'there';
  const chats = b.items.filter(function (i) { return i.kind === 'chat'; });
  let subject;
  if (b.role === 'student') subject = n === 1 && chats.length ? 'New message from ' + chats[0].who : n === 1 ? (LABEL[b.items[0].kind] || 'Update') + ' from ' + b.items[0].who : 'You have ' + n + ' new updates from English Online Forum';
  else subject = n === 1 ? (chats.length ? 'New message from ' : 'New reply from ') + b.items[0].who : n + ' new messages from your students';
  const link = b.items.length === 1 && b.items[0].link ? b.items[0].link : (b.role === 'student' ? SITE + '/eof-account.html' : SITE + '/eof-admin.html');
  const rows = b.items.map(function (i) {
    return '<tr><td style="padding:12px 16px;border-top:1px solid #E6EBF5">' +
      '<div style="font-size:12px;color:#E0392C;font-weight:bold;letter-spacing:.5px;text-transform:uppercase">' + esc_(LABEL[i.kind] || 'Update') + (i.points ? ' &middot; +' + i.points + ' points' : '') + '</div>' +
      '<div style="font-weight:bold;color:#16264D;margin-top:2px">' + esc_(i.title || ('From ' + i.who)) + '</div>' +
      (i.title ? '<div style="font-size:13px;color:#6B7385">From ' + esc_(i.who) + '</div>' : '') +
      (i.text ? '<div style="margin-top:6px;color:#232B3D;white-space:pre-wrap">' + esc_(clip_(i.text, 300)) + '</div>' : '') +
      (i.link && b.items.length > 1 ? '<div style="margin-top:6px"><a href="' + i.link + '" style="color:#E0392C;font-weight:bold;text-decoration:none">Open →</a></div>' : '') +
      '</td></tr>';
  }).join('');
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;color:#232B3D">' +
    brandHead_(first) +
    '<table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #E6EBF5;border-top:0">' + rows + '</table>' +
    '<p style="margin:18px 0"><a href="' + link + '" style="background:#E0392C;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;display:inline-block">' +
    (b.role === 'student' ? 'Open my student portal' : 'Open the staff area') + '</a></p>' +
    '<p style="font-size:12px;color:#6B7385">Please reply in the portal, not to this email. ' +
    (b.role === 'student' ? 'Don’t want these emails? Tell your teacher or the school and we’ll switch them off.' : '') + '</p>' + brandFoot_() + '</div>';
  const text = 'Hello ' + first + '!\n\n' + b.items.map(function (i) {
    return '• ' + (LABEL[i.kind] || 'Update') + ' — ' + (i.title || 'from ' + i.who) + (i.text ? '\n  ' + clip_(i.text, 300) : '');
  }).join('\n') + '\n\nOpen: ' + link + '\nPlease reply in the portal, not to this email.';
  return { subject: subject, html: html, text: text };
}
function esc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function clip_(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

// ---------- Firestore REST (runs as the project owner, so the security rules don't apply) ----------
function fetch_(url, payload) {
  const opt = { method: payload ? 'post' : 'get', muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT } };
  if (payload) opt.payload = JSON.stringify(payload);
  const r = UrlFetchApp.fetch(url, opt), code = r.getResponseCode(), body = r.getContentText();
  if (code !== 200) throw new Error('Firestore ' + code + ': ' + body.slice(0, 300));
  return JSON.parse(body || '{}');
}
function list_(collection) {
  let out = [], token = '';
  do {
    const j = fetch_(BASE + '/' + collection + '?pageSize=300' + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
    (j.documents || []).forEach(function (d) { out.push(doc_(d)); });
    token = j.nextPageToken || '';
  } while (token);
  return out;
}
function listStudents_() {
  const c = CacheService.getScriptCache(), hit = c.get('students');
  if (hit) return JSON.parse(hit);
  const s = list_('students').map(function (x) { return { id: x.id, name: x.name, email: x.email, authUid: x.authUid, teacher: x.teacher, status: x.status, portalBlocked: x.portalBlocked, emailNotify: x.emailNotify,
    remindEmail: x.remindEmail, level: x.level, lessonDays: x.lessonDays, lessonSlots: x.lessonSlots, lessonTime: x.lessonTime, tz: x.tz, city: x.city, country: x.country, studentNumber: x.studentNumber, package: x.package || null, parentName: x.parentName || '', course: x.course || '' }; });
  try { c.put('students', JSON.stringify(s), 900); } catch (e) { }
  return s;
}
// Documents in `parent/collection` whose `field` (a timestamp) is after `since`.
function query_(parent, collection, field, since) {
  const url = BASE + (parent ? '/' + parent : '') + ':runQuery';
  const res = fetch_(url, { structuredQuery: { from: [{ collectionId: collection }],
    where: { fieldFilter: { field: { fieldPath: field }, op: 'GREATER_THAN', value: { timestampValue: since.toISOString() } } } } });
  return (res || []).filter(function (r) { return r.document; }).map(function (r) { return doc_(r.document); });
}
function doc_(d) { const o = val_({ mapValue: { fields: d.fields || {} } }); o.id = String(d.name).split('/').pop(); return o; }
function val_(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val_);
  if ('mapValue' in v) { const o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = val_(f[k]); }); return o; }
  return null;
}


// =====================================================================================================
// LESSON REMINDERS (every 5 minutes)
// =====================================================================================================
const LESSON_MIN = 45;           // one lesson = 45 minutes; a double lesson = 90 (Latifa 27 Nov: 16:30 double → ends 18:00)
const MORNING_HOUR = 9;          // students: morning reminder from 09:00 in the city where she lives
const TEACHER_MORNING_HOUR = 7;  // teachers: the day's lesson list from 07:00 in her city
const SOON_MIN = 3, SOON_MAX = 14;   // "about 10 minutes before": sent when the lesson starts in 3–14 minutes
const MAX_REMIND_PER_RUN = 30;
const DAY_KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

// School holidays: no lesson reminders (students, parents, teachers) for lessons on these dates, both included (owner, 25 Dec 2026).
// 30 Dec 2026 (owner): no lesson emails at all from 30 Dec 21:30 Bishkek until the end of 10 Jan — also no "lesson moved"
// emails and the parents' monthly report waits until lessons resume. Keep in step with HOLIDAYS in eof-lessons.js.
const HOLIDAYS = [{ from: '2026-12-30', to: '2027-01-10' }];
const QUIET_FROM = new Date('2026-12-30T21:30:00+06:00');
const quietNow_ = function (now) { return now >= QUIET_FROM && onHoliday_(localParts_(now, 'Asia/Bishkek').date); };
const onHoliday_ = function (iso) { return HOLIDAYS.some(function (h) { return iso >= h.from && iso <= h.to; }); };
function sendReminders() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const now = new Date();
    const plan = planReminders_(now, props);
    let sent = 0;
    plan.forEach(function (m) {
      if (sent >= MAX_REMIND_PER_RUN) return;
      try { send_(m.to, m.subject, m.text, m.html, m.attachments); props.setProperty(m.key, todayUtc_()); sent++; }
      catch (e) { console.warn('reminder to ' + m.to + ' failed: ' + e); }
    });
    props.setProperty('mkSince', now.toISOString());
    pruneKeys_(props);
    if (sent) console.log('Sent ' + sent + ' reminder email(s).');
  } finally { lock.releaseLock(); }
}

// Works out which reminder emails are due now. Returns [{key, to, subject, text, html}] — keys already sent are skipped.
function planReminders_(now, props, opt) {
  opt = opt || {};
  if (quietNow_(now)) return [];   // school holidays: nothing about lessons
  const students = listStudents_().filter(function (s) { return (s.status || 'active') === 'active' && s.portalBlocked !== true; });
  const teachers = list_('teachers');
  const tOf = function (name) { const k = norm_(name); return teachers.filter(function (x) { return norm_(x.name) === k; })[0] || (k === 'mashel auma' ? { name: 'Mashel Auma', title: 'Mr', tz: 'Asia/Bishkek', city: 'Bishkek', role: 'admin' } : null); };
  const tEmail = function (t) { return t && isMashel_(t.name) ? MASHEL_EMAIL : t && t.email && t.active !== false && t.role !== 'admin' ? t.email : SCHOOL_EMAIL; };
  const tTitle = function (t, name) { return t && t.title ? String(t.title).replace(/\.?$/, '.') + ' ' + t.name : (name || 'your teacher'); };
  const done = function (k) { return !!props.getProperty(k); };
  const out = [], teacherDay = {}, studentDay = {};
  const sinceMk = new Date(props.getProperty('mkSince') || (now.getTime() - 10 * 60000));

  const pe = parentEmails_(students);
  students.forEach(function (s) { s.parentEmail = pe[s.id] || ''; });
  students.forEach(function (s) {
    const lessons = lessonsAround_(s, now);
    const t = tOf(s.teacher), ttz = teacherTz_(t), tcity = teacherCity_(t);
    lessons.forEach(function (L) {
      if (L.far || L.status === 'cancelled' || L.status === 'rescheduled' || onHoliday_(L.date)) return;
      const startMs = L.start.getTime(), mins = (startMs - now.getTime()) / 60000;
      const sLocal = localParts_(now, L.tz), sToday = sLocal.date;
      const info = lessonInfo_(L, s, t, ttz, tcity);
      // Student — morning of the lesson day (her own date), only if the lesson is still at least 30 minutes away
      // Student — one morning email per day, with the day's lesson schedule as a signed PDF
      if ((wantsReminders_(s) || wantsParent_(s)) && L.date === sToday) {
        const sd = studentDay[s.id] || (studentDay[s.id] = { s: s, t: t, teacher: tTitle(t, s.teacher), date: sToday, hour: sLocal.hour, items: [], due: false });
        sd.items.push(info);
        if (opt.all || (opt.force ? mins > 15 : sLocal.hour >= MORNING_HOUR && mins > 30)) sd.due = true;
      }
      // Student — about 10 minutes before
      if (!opt.force && wantsReminders_(s) && mins >= SOON_MIN && mins <= SOON_MAX) {
        const k = 'r:s:' + s.id + ':' + L.id;
        if (!done(k)) out.push(mailStudent_(k, s, info, 'soon', tTitle(t, s.teacher)));
      }
      // Teacher — collect today's lessons (teacher's date) for one morning list
      const tLocal = localParts_(now, ttz), lt = localParts_(L.start, ttz);
      if (lt.date === tLocal.date) {
        const to = tEmail(t), d = teacherDay[to] || (teacherDay[to] = { to: to, t: t, name: s.teacher, tz: ttz, city: tcity, hour: tLocal.hour, date: tLocal.date, items: [] });
        d.items.push(info);
      }
      // Teachers get ONE email a day with all their lessons (owner, 27 Nov) — no per-lesson 10-minute emails
    });
    // Rescheduled lessons created since the last run → tell the student and the teacher right away
    if (!opt.force) lessons.filter(function (L) { return L.makeup && L.at && new Date(L.at) > sinceMk && L.start > now; }).forEach(function (L) {
      const info = lessonInfo_(L, s, t, ttz, tcity);
      const k1 = 'r:mv:' + s.id + ':' + L.id;
      if (wantsReminders_(s) && !done(k1)) out.push(mailMoved_(k1, s.email, 'student', s, t, info, tTitle(t, s.teacher)));
      const k2 = 'r:tmv:' + s.id + ':' + L.id;
      const byMe = L.by && (String(L.by).toLowerCase() === String(tEmail(t)).toLowerCase() || (t && isMashel_(t.name) && String(L.by).toLowerCase() === SCHOOL_EMAIL));
      if (!done(k2) && !byMe) out.push(mailMoved_(k2, tEmail(t), 'teacher', s, t, info, tTitle(t, s.teacher)));
    });
  });

  Object.keys(studentDay).forEach(function (id) {
    const d = studentDay[id], k = 'r:md:' + id + ':' + d.date, kp = 'r:mdp:' + id + ':' + d.date;
    if (!d.due) return;
    d.items.sort(function (a, b) { return a.start - b.start; });
    if (wantsReminders_(d.s) && !done(k)) out.push(mailStudentDay_(k, d, {}));
    if (wantsParent_(d.s) && !done(kp) && !opt.force) out.push(mailStudentDay_(kp, d, { parent: true }));   // a copy for the parent / guardian
  });
  Object.keys(teacherDay).forEach(function (to) {
    const d = teacherDay[to];
    if (!opt.force && d.hour < TEACHER_MORNING_HOUR) return;
    const left = d.items.filter(function (i) { return i.start.getTime() - now.getTime() > (opt.force ? 15 : 30) * 60000; });
    if (!left.length && !opt.all) return;
    const k = 'r:tm:' + to + ':' + d.date;
    if (done(k)) return;
    d.items.sort(function (a, b) { return a.start - b.start; });
    out.push(mailTeacherDay_(k, d));
  });
  return out;
}
// ONE-OFF (run by hand): send today's morning reminders RIGHT NOW to every student and teacher who still has a
// lesson later today (15+ minutes away), whatever the time, and email the school a copy of each one.
// The normal 09:00 / 07:00 run then skips them (no duplicates); the 10-minute reminders still go out as usual.
function sendTodayNow() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    CacheService.getScriptCache().remove('students');
    const plan = planReminders_(new Date(), props, { force: true });
    const done = [];
    plan.forEach(function (m) {
      try {
        send_(m.to, m.subject, m.text, m.html, m.attachments);
        props.setProperty(m.key, todayUtc_()); done.push(m.to + ' — ' + m.subject);
        if (m.to !== SCHOOL_EMAIL && m.to !== MASHEL_EMAIL) send_(MASHEL_EMAIL, '[Copy] To ' + m.to + ': ' + m.subject, m.text,
          '<p style="font-family:Arial;color:#6B7385;font-size:13px">Copy of the reminder sent to <b>' + esc_(m.to) + '</b>:</p>' + m.html, m.attachments);
      } catch (e) { console.warn('reminder to ' + m.to + ' failed: ' + e); }
    });
    MailApp.sendEmail(SCHOOL_EMAIL, 'Today\'s lesson reminders: ' + done.length + ' sent', done.length ? 'Sent now:\n' + done.join('\n') : 'No students or teachers have a lesson later today (or they have no email on their record).', { name: 'English Online Forum' });
    console.log('Sent ' + done.length + ' reminder(s) now:\n' + done.join('\n'));
  } finally { lock.releaseLock(); }
}

const wantsReminders_ = function (s) { return s.email && s.remindEmail !== false; };

// A student's lessons from yesterday to tomorrow (her dates): regular lesson days + make-ups, with their marks.
// → [{id, date, time, tz, city, lessons, start (Date), status, makeup, fromDate, note, at, by}]
function lessonsAround_(s, now) {
  const tz0 = s.tz || null, out = [];
  if (!tz0 && !(s.lessonSlots || s.lessonTime)) return out;
  const today = localParts_(now, tz0 || 'Asia/Bishkek').date;
  const dates = [addDays_(today, -1), today, addDays_(today, 1)];
  const regular = [];
  dates.forEach(function (d) {
    const dk = dayKeyOf_(d); if ((s.lessonDays || []).indexOf(dk) < 0) return;
    const x = (s.lessonSlots || {})[dk] || {};
    let time = x.time, tz = x.tz || tz0, city = x.city || s.city || '';
    if (!time && s.lessonTime) { const m = String(s.lessonTime).match(/(\d{1,2})[:.](\d{2})/); if (m) time = ('0' + m[1]).slice(-2) + ':' + m[2]; if (/bishkek/i.test(s.lessonTime)) { tz = 'Asia/Bishkek'; city = 'Bishkek'; } }
    if (!time || !tz) return;
    regular.push({ id: d, date: d, time: time, tz: tz, city: city, lessons: x.lessons || 1 });
  });
  // Marks for those days (one small read each) and make-up lessons (only make-ups have a `date` field)
  const marks = {};
  if (regular.length) batchGet_(regular.map(function (L) { return 'students/' + s.id + '/attendance/' + L.id; })).forEach(function (d) { marks[d.id] = d; });
  regular.forEach(function (L) { const m = marks[L.id]; L.status = m ? m.status : null; if (m && m.lessons) L.lessons = m.lessons; if (m) { L.movedDate = m.movedDate; L.movedTime = m.movedTime; } out.push(L); });
  query2_('students/' + s.id, 'attendance', 'date', 'GREATER_THAN_OR_EQUAL', { stringValue: dates[0] }).forEach(function (m) {
    if (!m.makeup || !m.time) return;   // later make-ups are kept too (far: true), for the "lesson moved" email
    out.push({ id: m.id, date: m.date, time: m.time, tz: m.tz || tz0, city: m.city || s.city || '', lessons: m.lessons || 1, status: m.status || null, makeup: true, fromDate: m.fromDate, note: m.note, at: m.at, by: m.by, far: m.date > dates[2] });
  });
  out.forEach(function (L) { L.start = new Date(wallToMs_(L.date, L.time, L.tz)); });
  return out.filter(function (L) { return L.tz; });
}

function lessonInfo_(L, s, t, ttz, tcity) {
  const sp = localParts_(L.start, L.tz), tp = localParts_(L.start, ttz), end = new Date(L.start.getTime() + (L.lessons == 2 ? 2 : 1) * LESSON_MIN * 60000);
  return { sEnd: localParts_(end, L.tz).time, tEnd: localParts_(end, ttz).time, note: L.note, start: L.start, id: L.id, level: s.level || '', makeup: !!L.makeup, fromDate: L.fromDate, lessons: L.lessons, student: s.name,
    sTime: sp.time, sDate: sp.date, sCity: L.city || cityOf_(L.tz), tTime: tp.time, tDate: tp.date, tCity: tcity, sameZone: L.tz === ttz };
}

// ---------- Reminder emails ----------
function mailStudent_(key, s, i, kind, teacher) {
  const first = String(s.name || '').split(' ')[0] || 'there';
  const when = i.sTime + ' (' + i.sCity + ' time)';
  const what = (i.lessons == 2 ? 'double English lesson' : 'English lesson') + ' with ' + teacher;
  const subject = (kind === 'soon' ? 'Your lesson starts in about 10 minutes — ' + i.sTime : 'Reminder: English lesson today at ' + i.sTime) + ' · ' + prettyShort_(i.sDate);
  const lead = kind === 'soon' ? 'Your ' + what + ' starts in about 10 minutes, at <b>' + esc_(when) + '</b>. Get ready — see you soon!'
    : 'You have an ' + what + ' <b>today at ' + esc_(when) + '</b>.';
  const extra = i.makeup ? 'This is a make-up lesson' + (i.fromDate ? ' for ' + prettyShort_(i.fromDate) : '') + '.' + (i.note ? ' ' + i.note : '') : '';
  return { key: key, to: s.email, subject: subject, html: shell_(first, '<p style="margin:0 0 10px;font-size:15px">' + lead + '</p>' + (extra ? '<p style="margin:0;color:#3A57AB">' + esc_(extra) + '</p>' : ''), SITE + '/eof-account.html', 'Open my student portal',
    'Can’t make it? Tell ' + esc_(teacher) + ' or the school in the portal chat as early as possible.'),
    text: 'Hello ' + first + '!\n\n' + (kind === 'soon' ? 'Your ' + what + ' starts in about 10 minutes, at ' + when + '.' : 'You have an ' + what + ' today at ' + when + '.') + (extra ? '\n' + extra : '') + '\n\nStudent portal: ' + SITE + '/eof-account.html' };
}
function mailTeacherSoon_(key, to, t, s, i) {
  const first = t ? String(t.name || '').split(' ')[0] : 'there';
  const both = i.tTime + ' ' + i.tCity + (i.sameZone ? '' : ' · ' + i.sTime + ' ' + i.sCity);
  return { key: key, to: to, subject: 'Lesson with ' + s.name + ' in about 10 minutes (' + i.tTime + ' ' + i.tCity + ') · ' + prettyShort_(i.tDate),
    html: shell_(first, '<p style="margin:0 0 10px;font-size:15px">Your ' + (i.lessons == 2 ? 'double ' : '') + 'lesson with <b>' + esc_(s.name) + '</b> starts in about 10 minutes: <b>' + esc_(both) + '</b>.</p>' +
      (i.makeup ? '<p style="margin:0;color:#3A57AB">Make-up lesson' + (i.fromDate ? ' for ' + esc_(prettyShort_(i.fromDate)) : '') + '.</p>' : ''), SITE + '/eof-admin.html', 'Open attendance', 'Mark attendance in the staff area after the lesson.'),
    text: 'Your lesson with ' + s.name + ' starts in about 10 minutes: ' + both + '.' + (i.makeup ? ' (make-up lesson)' : '') + '\n\nStaff area: ' + SITE + '/eof-admin.html' };
}
// ONE template for the day's lessons (teachers and students). The email body IS this card, and the attached PDF
// is the same card (+ director's signature and stamp, penguin footer). Owner, 27 Nov 2026.
function dayCard_(first, intro, rows, logoSrc) {
  const list = rows.map(function (r) {
    return '<tr><td width="150" style="width:150px;padding:14px 18px;border-top:1px solid #E6EBF5;font-weight:bold;color:#16264D;white-space:nowrap;vertical-align:top;font-size:15px">' + r.time + '</td>' +
      '<td style="padding:14px 18px;border-top:1px solid #E6EBF5;vertical-align:top;font-size:15px;color:#232B3D">' + r.main + (r.sub ? '<div style="font-size:13px;color:#6B7385;margin-top:3px">' + r.sub + '</div>' : '') + '</td></tr>';
  }).join('');
  return '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;max-width:600px"><tr>' +
    '<td bgcolor="#16264D" style="border:0;background-color:#16264D;width:96px;padding:20px 0 20px 26px;border-radius:14px 0 0 0"><img src="' + logoSrc + '" width="70" height="70" alt="English Online Forum" style="display:block;border-radius:50%"></td>' +
    '<td bgcolor="#16264D" style="border:0;background-color:#16264D;padding:20px 26px 20px 14px;border-radius:0 14px 0 0">' +
    '<div style="font-size:13px;letter-spacing:3px;color:#E3A94C;font-weight:bold;font-family:Arial,Helvetica,sans-serif">ENGLISH ONLINE FORUM</div>' +
    '<div style="font-size:26px;font-weight:bold;color:#FFFFFF;margin-top:6px;font-family:Arial,Helvetica,sans-serif">Hello ' + esc_(first) + '!</div></td></tr>' +
    '<tr><td colspan="2" bgcolor="#E0392C" style="background-color:#E0392C;height:5px;font-size:1px;line-height:5px">&nbsp;</td></tr>' +
    '<tr><td colspan="2" style="border:1px solid #E6EBF5;border-top:0;padding:22px 26px 26px;font-family:Arial,Helvetica,sans-serif">' +
    '<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#232B3D">' + intro + '</p>' +
    (rows.length ? '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #E6EBF5;border-top:0">' + list + '</table>' : '') +
    '</td></tr></table>';
}
function teacherRows_(d) {
  return d.items.map(function (i) {
    return { time: esc_(i.tTime), main: '<b>' + esc_(i.student) + '</b>' + (i.level ? ' · ' + esc_(i.level) : '') + (i.lessons == 2 ? ' · double' : '') + (i.makeup ? ' · <span style="color:#3A57AB">make-up</span>' : ''),
      sub: i.sameZone ? '' : esc_(i.sTime) + ' in ' + esc_(i.sCity) + (i.sDate !== i.tDate ? ' (' + esc_(prettyShort_(i.sDate)) + ')' : '') };
  });
}
function studentRows_(d) {
  const s = d.s;
  return d.items.map(function (i) {
    return { time: esc_(i.sTime), main: '<b>English lesson</b> with ' + esc_(d.teacher) + (i.level || s.level ? ' · ' + esc_(i.level || s.level) : '') + (i.lessons == 2 ? ' · double' : '') + (i.makeup ? ' · <span style="color:#3A57AB">make-up</span>' : ''), sub: '' };
  });
}
function mailTeacherDay_(key, d) {
  const first = d.t ? String(d.t.name || '').split(' ')[0] : 'there', n = d.items.length, pdf = teacherDayPdf_(d);
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px">' + dayCard_(first, 'Here are your lessons for today (' + esc_(d.city) + ' time). Your signed lesson schedule is attached as a PDF.', teacherRows_(d), LOGO_URL) + brandFoot_() + '</div>';
  return { key: key, to: d.to, attachments: pdf ? [pdf] : [], subject: 'EOF Teaching Schedule — ' + longDate_(d.date) + ' · ' + n + ' lesson' + (n === 1 ? '' : 's') + ', first at ' + d.items[0].tTime, html: html,
    text: 'Your lessons today (' + d.city + ' time):\n' + d.items.map(function (i) { return '• ' + i.tTime + ' ' + i.student + (i.level ? ' (' + i.level + ')' : '') + (i.lessons == 2 ? ' (double)' : '') + (i.makeup ? ' (make-up)' : '') + (i.sameZone ? '' : ' — ' + i.sTime + ' in ' + i.sCity); }).join('\n') + '\n\nYour signed lesson schedule is attached (PDF).' };
}
// Student: one morning email per lesson day — the same card, with the same card as a signed PDF.
// opt.updated = a correction that replaces an earlier email the same day.
function mailStudentDay_(key, d, opt) {
  opt = opt || {};
  const s = d.s, first = String(s.name || '').split(' ')[0] || 'there', live = d.items, n = live.length;
  if (opt.parent) return mailParentDay_(key, d);
  const city = (live[0] && live[0].sCity) || s.city || '';
  const times = live.map(function (i) { return i.sTime + '–' + i.sEnd; }).join(' & ');
  const pdf = studentDayPdf_(d, opt);
  const intro = (opt.updated ? '<b>Please ignore our earlier email</b> — your lessons for today have changed. ' : '') +
    (n ? 'Here ' + (n === 1 ? 'is your English lesson' : 'are your English lessons') + ' for today (' + esc_(city) + ' time). Your signed lesson schedule is attached as a PDF.' : 'You have <b>no English lesson today</b>.');
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px">' + dayCard_(first, intro, studentRows_(d), LOGO_URL) + brandFoot_() + '</div>';
  const subject = (opt.updated ? 'Updated EOF Lesson Schedule — ' : 'EOF Lesson Schedule — ') + longDate_(d.date) + ' · ' + (n ? times : 'no lesson today');
  return { key: key, to: s.email, teacher: d.teacher, student: s.name, attachments: pdf ? [pdf] : [], subject: subject, html: html,
    text: 'Hello ' + first + '!\n\n' + (opt.updated ? 'Please ignore our earlier email — your lessons for today have changed.\n' : '') +
      (n ? 'Today: ' + live.map(function (i) { return i.sTime + (i.lessons == 2 ? ' (double)' : ''); }).join(', ') + ' (' + city + ' time) with ' + d.teacher + '.\nYour signed lesson schedule is attached (PDF).' : 'You have no lesson today.') };
}
function mailMoved_(key, to, role, s, t, i, teacher) {
  const student = role === 'student';
  const first = student ? String(s.name || '').split(' ')[0] : (t ? String(t.name || '').split(' ')[0] : 'there');
  const when = student ? prettyShort_(i.sDate) + ', ' + i.sTime + ' (' + i.sCity + ' time)' : prettyShort_(i.tDate) + ', ' + i.tTime + ' ' + i.tCity + (i.sameZone ? '' : ' · ' + i.sTime + ' ' + i.sCity);
  const from = i.fromDate ? prettyShort_(i.fromDate) : '';
  const line = student ? 'Your lesson' + (from ? ' on ' + from : '') + ' has been moved to <b>' + esc_(when) + '</b>.'
    : 'The lesson with <b>' + esc_(s.name) + '</b>' + (from ? ' on ' + esc_(from) : '') + ' has been moved to <b>' + esc_(when) + '</b>.';
  return { key: key, to: to, subject: (student ? 'Lesson rescheduled: ' : 'Rescheduled: ' + s.name + ' — ') + prettyShort_(student ? i.sDate : i.tDate) + ' ' + (student ? i.sTime : i.tTime),
    html: shell_(first, '<p style="margin:0 0 10px;font-size:15px">' + line + '</p>' + (i.note ? '<p style="margin:0;color:#3A57AB">' + esc_(i.note) + '</p>' : ''), SITE + (student ? '/eof-account.html' : '/eof-admin.html'), student ? 'Open my student portal' : 'Open the staff area',
      student ? 'We’ll remind you on the morning of the lesson and about 10 minutes before it starts.' : ''),
    text: (student ? 'Your lesson' : 'The lesson with ' + s.name) + (from ? ' on ' + from : '') + ' has been moved to ' + when + '.' + (i.note ? '\n' + i.note : '') + '\n\n' + SITE + (student ? '/eof-account.html' : '/eof-admin.html') };
}
function shell_(first, inner, link, button, foot) {
  return '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;color:#232B3D">' +
    brandHead_(first) +
    '<div style="background:#fff;border:1px solid #E6EBF5;border-top:0;padding:16px 18px">' + inner + '</div>' +
    '<p style="margin:18px 0"><a href="' + link + '" style="background:#E0392C;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;display:inline-block">' + button + '</a></p>' +
    (foot ? '<p style="font-size:12px;color:#6B7385">' + foot + '</p>' : '') + brandFoot_() + '</div>';
}

// ---------- Time zones (IANA names, e.g. Asia/Bishkek, Europe/Istanbul) ----------
function offsetMin_(tz, ms) {
  const z = Utilities.formatDate(new Date(ms), tz, 'Z');   // "+0600"
  const sign = z.charAt(0) === '-' ? -1 : 1;
  return sign * (Number(z.substr(1, 2)) * 60 + Number(z.substr(3, 2)));
}
function wallToMs_(date, time, tz) {
  const p = date.split('-').map(Number), q = String(time).split(':').map(Number);
  const wall = Date.UTC(p[0], p[1] - 1, p[2], q[0], q[1] || 0);
  let ms = wall - offsetMin_(tz, wall) * 60000; ms = wall - offsetMin_(tz, ms) * 60000;
  return ms;
}
function localParts_(d, tz) {
  const s = Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm');
  return { date: s.slice(0, 10), time: s.slice(11, 16), hour: Number(s.slice(11, 13)) };
}
function addDays_(iso, n) { const p = iso.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)); return d.toISOString().slice(0, 10); }
function dayKeyOf_(iso) { const p = iso.split('-').map(Number); return DAY_KEYS[(new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() + 6) % 7]; }
function prettyShort_(iso) { const p = iso.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1, p[2])); return DAY_LONG[DAY_KEYS[(d.getUTCDay() + 6) % 7]] + ' ' + p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][p[1] - 1]; }
const CITY_OF_TZ = { 'Asia/Bishkek': 'Bishkek', 'Europe/Istanbul': 'İstanbul', 'Africa/Nairobi': 'Nairobi', 'Asia/Almaty': 'Almaty', 'Asia/Tashkent': 'Tashkent', 'Europe/Moscow': 'Moscow', 'Europe/London': 'London' };
function cityOf_(tz) { return CITY_OF_TZ[tz] || String(tz || '').split('/').pop().replace(/_/g, ' '); }
function teacherTz_(t) { return (t && t.tz) || 'Asia/Bishkek'; }   // all EOF teachers live in Bishkek unless their profile says otherwise (owner, 27 Nov)
function teacherCity_(t) { return (t && t.city) || cityOf_(teacherTz_(t)); }
function todayUtc_() { return new Date().toISOString().slice(0, 10); }
// Sent-reminder markers are kept 4 days, then removed
function pruneKeys_(props) {
  const all = props.getProperties(), cut = addDays_(todayUtc_(), -4);
  Object.keys(all).forEach(function (k) { if (k.indexOf('r:') === 0 && all[k] < cut) props.deleteProperty(k); });
}

// ---------- Firestore helpers for reminders ----------
function batchGet_(paths) {
  const root = 'projects/' + PROJECT + '/databases/(default)/documents/';
  const res = fetch_(BASE + ':batchGet', { documents: paths.map(function (p) { return root + p; }) });
  return (res || []).filter(function (r) { return r.found; }).map(function (r) { return doc_(r.found); });
}
function query2_(parent, collection, field, op, value) {
  const res = fetch_(BASE + '/' + parent + ':runQuery', { structuredQuery: { from: [{ collectionId: collection }],
    where: { fieldFilter: { field: { fieldPath: field }, op: op, value: value } } } });
  return (res || []).filter(function (r) { return r.document; }).map(function (r) { return doc_(r.document); });
}

// DIAGNOSTIC (run by hand): lists every active student's lessons today and whether a reminder can reach them.
function todayReport() {
  CacheService.getScriptCache().remove('students');
  const now = new Date(), rows = [];
  listStudents_().filter(function (s) { return (s.status || 'active') === 'active'; }).forEach(function (s) {
    const tz = s.tz || 'Asia/Bishkek', today = localParts_(now, tz).date;
    lessonsAround_(s, now).filter(function (L) { return L.date === today && !L.far; }).forEach(function (L) {
      const mins = Math.round((L.start - now) / 60000);
      rows.push([s.name, s.teacher || '-', L.time + ' ' + (L.city || ''), L.status || '', s.email || 'NO EMAIL', s.remindEmail === false ? 'reminders OFF' : '', s.portalBlocked ? 'blocked' : '', mins > 0 ? 'in ' + mins + ' min' : 'already started/past'].join(' | '));
    });
    if (!(s.lessonDays || []).length) rows.push([s.name, s.teacher || '-', 'NO LESSON DAYS', '', s.email || 'NO EMAIL'].join(' | '));
    const slotsTxt = (s.lessonDays || []).map(function (d) { const x = (s.lessonSlots || {})[d] || {}; return d + ' ' + (x.time || '?') + (x.lessons == 2 ? 'x2' : ''); }).join(', ');
    if (/latif/i.test(s.name)) {
      rows.push('   ' + s.name + ' timetable: ' + slotsTxt + ' | tz ' + (s.tz || '?'));
      list_('students/' + s.id + '/attendance').filter(function (a) { return (a.date || a.id.slice(0, 10)) >= addDays_(today, -1); }).forEach(function (a) {
        rows.push('   attendance ' + a.id + ': ' + JSON.stringify({ status: a.status, makeup: a.makeup, date: a.date, time: a.time, lessons: a.lessons, fromDate: a.fromDate, movedDate: a.movedDate, movedTime: a.movedTime, at: a.at, markedAt: a.markedAt }));
      });
    }
  });
  console.log(rows.join('\n'));
}


// ---------- Brand: logo in the header, the EOF penguin in the footer (inline images, so they show without "load images") ----------
const LOGO_URL = 'https://www.englishonlineforum.com/logo-192.png';
const ASSETS = 'https://raw.githubusercontent.com/Englishonlineschool/eof/277b3be687fde85efb36951099291ffa7a73b95e/_tools/portal-notify/assets/';
const MASCOT_URL = ASSETS + 'mascot.png';
const MASCOT_WEB = 'https://www.englishonlineforum.com/eof-mascot-email.png';   // emails link to the images on the website, so nothing shows up as an attachment
let IMGS_ = null;
function brandImages_() {
  if (IMGS_) return IMGS_;
  IMGS_ = {};
  [['eoflogo', LOGO_URL], ['eofmascot', MASCOT_URL], ['pdflogo', ASSETS + 'logo-disc.png'], ['pdfsig', ASSETS + 'signature.png'], ['pdfstamp', ASSETS + 'stamp.png']].forEach(function (x) {
    try { const r = UrlFetchApp.fetch(x[1], { muteHttpExceptions: true }); if (r.getResponseCode() === 200) IMGS_[x[0]] = r.getBlob().setName(x[0] + '.png'); }
    catch (e) { console.warn('image ' + x[0] + ': ' + e); }
  });
  return IMGS_;
}
function brandHead_(first) {
  const logo = true;   // hosted image (not attached)
  return '<table role="presentation" style="width:100%;border-collapse:collapse;background:#16264D;border-radius:12px 12px 0 0;border-bottom:4px solid #E0392C"><tr>' +
    (logo ? '<td style="width:68px;padding:14px 0 14px 18px;vertical-align:middle"><img src="' + LOGO_URL + '" width="56" height="56" alt="English Online Forum" style="display:block;border-radius:50%"></td>' : '') +
    '<td style="padding:14px 20px 14px ' + (logo ? '12px' : '20px') + ';vertical-align:middle;color:#fff">' +
    '<div style="font-size:12px;letter-spacing:2px;color:#E3A94C;font-weight:bold">ENGLISH ONLINE FORUM</div>' +
    '<div style="font-size:20px;font-weight:bold;margin-top:4px;color:#fff">Hello ' + esc_(first) + '!</div></td></tr></table>';
}
function brandFoot_() {
  const pen = true;   // hosted image (not attached)
  return '<table role="presentation" style="width:100%;border-collapse:collapse;border-top:1px solid #E6EBF5;margin-top:8px"><tr>' +
    (pen ? '<td style="width:52px;padding:10px 8px 4px 0;vertical-align:bottom"><img src="' + MASCOT_WEB + '" width="44" height="58" alt="" style="display:block"></td>' : '') +
    '<td style="padding:10px 0 4px;vertical-align:middle;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="font-size:13px;font-weight:bold;color:#16264D">Language is Freedom</div>' +
    '<div style="font-size:11px;color:#9AA0AC">English Online Forum · <a href="https://www.englishonlineforum.com" style="color:#9AA0AC">www.englishonlineforum.com</a></div></td></tr></table>';
}
function send_(to, subject, text, html, attachments) {
  const o = { name: 'English Online Forum', htmlBody: html };   // only the PDF schedule is attached — logo and mascot are linked, not attached
  if (attachments && attachments.length) o.attachments = attachments;
  MailApp.sendEmail(to, subject, text, o);
}

// ---------- Christmas and New Year 2026 email from the school (run by hand, owner's request of 25 Dec 2026) ----------
// holidayTest → one copy to the school. holidayList → only shows who would get it. holidaySend → every student (not left, not blocked,
// email notifications on, not the demo account) and active teacher with an email, plus a copy to Mr. Mashel. Nobody can get it twice.
function holidayPeople_() {
  CacheService.getScriptCache().remove('students');
  const seen = {}, out = [], add = function (first, to, role) { to = String(to || '').trim(); const k = to.toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(to) || seen[k]) return; seen[k] = 1; out.push({ first: first, to: to, role: role }); };
  listStudents_().forEach(function (s) { if (wantsEmail_(s) && !/^EOF-DEMO/i.test(String(s.studentNumber || ''))) add(String(s.name || 'there').trim().split(/\s+/)[0], s.email, 'student'); });
  list_('teachers').forEach(function (t) { if (t.active !== false && t.role !== 'admin') add((t.title ? String(t.title).replace(/\.?$/, '.') + ' ' : '') + String(t.name || '').trim().split(/\s+/)[0], t.email, 'teacher'); });
  add('Mr. Mashel', MASHEL_EMAIL, 'copy');
  return out;
}
function holidayMail_(p) {
  const url = SITE + '/eof-blog-merry-christmas-2026.html', P = function (t) { return '<p style="margin:0 0 13px;line-height:1.55">' + t + '</p>'; };
  const box = function (a, b, c, dark) { return '<td style="width:50%;padding:13px 15px;background:' + (dark ? '#16264D;color:#fff' : '#F4F6FA;color:#16264D') + ';border:3px solid #fff;vertical-align:top"><div style="font-size:12px">' + a + '</div><div style="font-size:18px;font-weight:bold;margin:3px 0">' + b + '</div><div style="font-size:12px">' + c + '</div></td>'; };
  const lead = p.role === 'teacher' ? P('This is the holiday announcement we are sending to all our students today.') : '';
  const paras = ['As the year draws to a close, all of us at English Online Forum would like to thank you. You joined lessons from different cities and time zones, asked thoughtful questions, and kept speaking even when the right word was hard to find. Your commitment and enthusiasm have made this a wonderful year, and your progress is something to be proud of.',
    'There will be no regular lessons from 31 December 2026 to 10 January 2027, inclusive. Lessons up to and including 30 December go ahead as usual, and all classes start again on 11 January 2027.',
    'We look forward to welcoming you back in January, ready for new goals, new conversations and new achievements.'];
  const inner = '<img src="' + SITE + '/assets/img/eof-christmas-2026.jpg" width="522" alt="Merry Christmas and Happy New Year from English Online Forum. Last lesson: 30 December 2026. Lessons resume: 11 January 2027." style="display:block;width:100%;height:auto;margin:0 0 18px;border-radius:8px">' +
    lead + P('<b style="font-size:18px;color:#16264D">Merry Christmas, and a joyful, prosperous New Year!</b>') + P(paras[0]) +
    '<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 13px"><tr>' + box('Last lesson before the holidays', '30 December 2026', 'Wednesday', false) + box('Lessons resume', '11 January 2027', 'Monday', true) + '</tr></table>' +
    P('<b>' + paras[1].replace('inclusive. ', 'inclusive.</b> ')) + P(paras[2]) + '<p style="margin:0;line-height:1.55">Warmest wishes,<br><b>The English Online Forum team</b></p>';
  const text = 'Hello ' + p.first + '!\n\n' + (lead ? 'This is the holiday announcement we are sending to all our students today.\n\n' : '') + 'Merry Christmas, and a joyful, prosperous New Year!\n\n' + paras[0] + '\n\nLast lesson before the holidays: 30 December 2026 (Wednesday)\nLessons resume: 11 January 2027 (Monday)\n\n' + paras[1] + '\n\n' + paras[2] + '\n\nWarmest wishes,\nThe English Online Forum team\n\n' + url;
  send_(p.to, 'Merry Christmas and a Happy New Year from English Online Forum: holiday schedule', text, shell_(p.first, inner, url, 'Read it on our blog', ''));
}
function holidayTest() { holidayMail_({ first: 'EOF team', to: SCHOOL_EMAIL, role: 'copy' }); console.log('Test sent to the school. Emails left today: ' + MailApp.getRemainingDailyQuota()); }
function holidayList() { const l = holidayPeople_(); console.log(l.length + ' people: ' + l.map(function (p) { return p.role + ' ' + p.first; }).join(', ') + '. Emails left today: ' + MailApp.getRemainingDailyQuota()); }
function holidaySend() {
  const props = PropertiesService.getScriptProperties(), done = [], bad = [];
  holidayPeople_().forEach(function (p) {
    const k = 'hol26:' + p.to.toLowerCase(); if (props.getProperty(k)) return;
    props.setProperty(k, new Date().toISOString());
    try { holidayMail_(p); done.push(p.role + ' ' + p.first); } catch (e) { props.deleteProperty(k); bad.push(p.role + ' ' + p.first + ' (' + e + ')'); }
  });
  console.log('Sent ' + done.length + ': ' + done.join(', ') + '. Failed ' + bad.length + (bad.length ? ': ' + bad.join(', ') : ''));
}

// SAMPLE (run by hand): emails Mr. Mashel (mashelauma@gmail.com) one example of each lesson email, made from
// his next real lesson today (or a made-up one if there is none). Nothing is sent to students or teachers.
function sendSamplesToMe() {
  CacheService.getScriptCache().remove('students');
  const now = new Date(), students = listStudents_().filter(function (s) { return (s.status || 'active') === 'active'; });
  let pick = null;
  students.forEach(function (s) { if (pick) return; lessonsAround_(s, now).filter(function (L) { return !L.far && L.start > now && !L.status; }).forEach(function (L) { if (!pick) pick = { s: s, L: L }; }); });
  if (!pick) pick = { s: { name: 'Sample Student', teacher: 'Mashel Auma', email: MASHEL_EMAIL }, L: { id: 'x', date: localParts_(now, 'Asia/Bishkek').date, time: '18:00', tz: 'Asia/Bishkek', city: 'Bishkek', lessons: 1, start: new Date(now.getTime() + 6 * 3600000) } };
  const teachers = list_('teachers'), k = norm_(pick.s.teacher);
  const t = teachers.filter(function (x) { return norm_(x.name) === k; })[0] || { name: 'Mashel Auma', title: 'Mr', tz: 'Asia/Bishkek', city: 'Bishkek' };
  const title = t.title ? String(t.title).replace(/\.?$/, '.') + ' ' + t.name : t.name;
  const info = lessonInfo_(pick.L, pick.s, t, teacherTz_(t), teacherCity_(t));
  const mk = Object.assign({}, info, { makeup: true, fromDate: addDays_(info.sDate, -1), note: 'Make-up for the lesson we missed yesterday.' });
  const mails = [
    mailStudentDay_('x', { s: pick.s, t: t, teacher: title, date: info.sDate, items: [info] }, {}),
    mailStudent_('x', pick.s, info, 'soon', title),
    mailTeacherDay_('x', { to: MASHEL_EMAIL, t: t, city: teacherCity_(t), date: info.tDate, items: [info] }),
    mailTeacherSoon_('x', MASHEL_EMAIL, t, pick.s, info),
    mailMoved_('x', MASHEL_EMAIL, 'student', pick.s, t, mk, title)
  ];
  const labels = ['Student — morning email + PDF', 'Student — 10 minutes before', 'Teacher — morning list + PDF', 'Teacher — 10 minutes before', 'Student — lesson rescheduled'];
  mails.forEach(function (m, i) { send_(MASHEL_EMAIL, '[Sample ' + (i + 1) + '/5: ' + labels[i] + '] ' + m.subject, m.text, m.html, m.attachments); });
  console.log('Sent 5 samples to ' + MASHEL_EMAIL + ' (based on ' + pick.s.name + ', ' + info.sTime + ' ' + info.sCity + ')');
}

// CORRECTION (run by hand): emails a student today's lessons AS THEY ARE NOW in the portal, saying it replaces
// the earlier reminder; copies the teacher. resendLatifaToday() is the one-click version for Latifa (27 Nov 2026).
function resendLatifaToday() { resendToday_(/latif/i); }
function resendToday_(re) {
  CacheService.getScriptCache().remove('students');
  const now = new Date(), s = listStudents_().filter(function (x) { return re.test(x.name) && (x.status || 'active') === 'active'; })[0];
  if (!s || !s.email) { console.log('No active student with an email matches ' + re); return; }
  const teachers = list_('teachers'), k = norm_(s.teacher);
  const t = teachers.filter(function (x) { return norm_(x.name) === k; })[0] || (k === 'mashel auma' ? { name: 'Mashel Auma', title: 'Mr', tz: 'Asia/Bishkek', city: 'Bishkek' } : null);
  const title = t && t.title ? String(t.title).replace(/\.?$/, '.') + ' ' + t.name : (s.teacher || 'your teacher');
  const tz = s.tz || 'Asia/Bishkek', today = localParts_(now, tz).date;
  const all = lessonsAround_(s, now).filter(function (L) { return !L.far && L.date === today; }).sort(function (a, b) { return a.start - b.start; });
  const live = all.filter(function (L) { return L.status !== 'cancelled' && L.status !== 'rescheduled'; });
  const d = { s: s, t: t, teacher: title, date: today, items: live.map(function (L) { return lessonInfo_(L, s, t, teacherTz_(t), teacherCity_(t)); }),
    changed: all.filter(function (L) { return L.status === 'cancelled' || L.status === 'rescheduled'; }) };
  const m = mailStudentDay_('r:md:' + s.id + ':' + today, d, { updated: true });
  send_(m.to, m.subject, m.text, m.html, m.attachments);
  PropertiesService.getScriptProperties().setProperty(m.key, todayUtc_());
  const to = t && isMashel_(t.name) ? MASHEL_EMAIL : (t && t.email) || SCHOOL_EMAIL;
  send_(to, '[Copy] To ' + s.email + ': ' + m.subject, m.text, '<p style="font-family:Arial;color:#6B7385;font-size:13px">Copy of the correction sent to <b>' + esc_(s.email) + '</b>:</p>' + m.html, m.attachments);
  console.log('Correction sent to ' + s.name + ' <' + s.email + '>: ' + m.subject + '\nNow: ' + all.map(function (L) { return L.id + ' ' + L.time + ' ' + (L.status || 'scheduled'); }).join('; '));
}


// ---------- Signed lesson-schedule PDFs (EOF branding, director's signature and the school's stamp) ----------
function img64_(k) { const b = brandImages_()[k]; return b ? 'data:image/png;base64,' + Utilities.base64Encode(b.getBytes()) : ''; }
function longDate_(iso) { const p = iso.split('-').map(Number); return prettyShort_(iso).split(' ')[0] + ', ' + p[2] + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][p[1] - 1] + ' ' + p[0]; }
// The PDF is the same card as the email, plus the director's signature with the school stamp, and the penguin footer.
function pdfDoc_(cardHtml) {
  const sig = img64_('pdfsig'), stamp = img64_('pdfstamp'), pen = img64_('eofmascot');
  return '<html><head><meta charset="utf-8"></head><body style="font-family:Arial,Helvetica,sans-serif;color:#232B3D;margin:0">' + cardHtml +
    '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:22px 0 0 4px"><tr><td style="vertical-align:bottom;width:240px">' +
    (sig ? '<img src="' + sig + '" width="150">' : '') +
    '<div style="border-top:1px solid #9AA0AC;width:210px;padding-top:4px;font-weight:bold;color:#16264D;font-size:14px">Mashel Auma</div>' +
    '<div style="font-size:12px;color:#B92C21;font-style:italic">Director, English Online Forum</div></td>' +
    '<td style="vertical-align:bottom;padding:0 0 2px 0">' + (stamp ? '<img src="' + stamp + '" width="100" height="100">' : '') + '</td></tr></table>' +
    '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:16px;border-top:1px solid #E6EBF5;width:100%;max-width:600px"><tr>' +
    (pen ? '<td style="width:52px;padding-top:8px;vertical-align:bottom"><img src="' + pen + '" width="44" height="58"></td>' : '') +
    '<td style="padding-top:10px;vertical-align:middle"><div style="font-size:13px;font-weight:bold;color:#16264D">Language is Freedom</div>' +
    '<div style="font-size:11px;color:#9AA0AC">English Online Forum · www.englishonlineforum.com</div></td></tr></table></body></html>';
}
function pdfBlob_(html, name) { return Utilities.newBlob(html, 'text/html', name + '.html').getAs('application/pdf').setName(name + '.pdf'); }
function studentDayPdf_(d, opt) {
  try {
    const s = d.s, first = String(s.name || '').split(' ')[0], n = d.items.length, city = (d.items[0] && d.items[0].sCity) || s.city || '';
    const intro = (opt.updated ? '<b>Updated schedule</b> — this replaces the one we sent earlier today. ' : '') +
      (n ? 'Here ' + (n === 1 ? 'is your English lesson' : 'are your English lessons') + ' for ' + esc_(longDate_(d.date)) + ' (' + esc_(city) + ' time).' : 'You have <b>no English lesson</b> on ' + esc_(longDate_(d.date)) + '.');
    return pdfBlob_(pdfDoc_(dayCard_(first, intro, studentRows_(d), img64_('pdflogo'))), 'EOF lesson schedule ' + d.date + ' - ' + s.name);
  } catch (e) { console.warn('student PDF failed: ' + e); return null; }
}
function teacherDayPdf_(d) {
  try {
    const t = d.t || {}, first = String(t.name || 'Teacher').split(' ')[0];
    const intro = 'Here are your lessons for ' + esc_(longDate_(d.date)) + ' (' + esc_(d.city) + ' time).';
    return pdfBlob_(pdfDoc_(dayCard_(first, intro, teacherRows_(d), img64_('pdflogo'))), 'EOF teaching schedule ' + d.date + ' - ' + (t.name || 'teacher'));
  } catch (e) { console.warn('teacher PDF failed: ' + e); return null; }
}

// SAMPLE (run by hand): today's REAL teaching-schedule email for Mr. Mashel, plus one student's email for today,
// both to mashelauma@gmail.com only.
function sendPdfSamplesToMe() {
  CacheService.getScriptCache().remove('students');
  const fake = { getProperty: function () { return null; } }, out = [];
  let student = null;
  planReminders_(new Date(), fake, { force: true, all: true }).forEach(function (m) {
    if (/^r:tm:/.test(m.key) && m.to === MASHEL_EMAIL) { send_(MASHEL_EMAIL, m.subject, m.text, m.html, m.attachments); out.push(m.subject); }
    if (/^r:md:/.test(m.key) && (!student || /latika/.test(m.to))) student = m;
  });
  if (student) { send_(MASHEL_EMAIL, '[Sample — what ' + student.to + ' receives] ' + student.subject, student.text, student.html, student.attachments); out.push('student sample: ' + student.subject); }
  console.log('Sent to ' + MASHEL_EMAIL + ':\n' + out.join('\n'));
}

// ---------- Firestore writes (one-off fixes, run by hand) ----------
function enc_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'object') { const f = {}; Object.keys(v).forEach(function (k) { f[k] = enc_(v[k]); }); return { mapValue: { fields: f } }; }
  return { stringValue: String(v) };
}
function patch_(path, data) {
  const mask = Object.keys(data).map(function (k) { return 'updateMask.fieldPaths=' + encodeURIComponent(k); }).join('&');
  const f = {}; Object.keys(data).forEach(function (k) { f[k] = enc_(data[k]); });
  const r = UrlFetchApp.fetch(BASE + '/' + path + '?' + mask, { method: 'patch', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT }, payload: JSON.stringify({ fields: f }) });
  if (r.getResponseCode() !== 200) throw new Error('Firestore patch ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
}

// 27 Nov 2026 (owner): Latifa's Thursday lesson (26 Nov) is done today together with today's lesson — one block
// 16:30–18:00 Bishkek. → today's make-up becomes a DOUBLE lesson "for Thu 26 Nov + today"; the 26 Nov and 27 Nov
// regular lessons are marked Rescheduled → that make-up (so the monthly count shows 2 lessons taught, no absences).
function fixLatifa27Nov() {
  CacheService.getScriptCache().remove('students');
  const s = listStudents_().filter(function (x) { return /latif/i.test(x.name); })[0];
  if (!s) { console.log('Latifa not found'); return; }
  const att = list_('students/' + s.id + '/attendance');
  const mk = att.filter(function (a) { return a.makeup && a.date === '2026-11-27'; })[0];
  console.log('Before: ' + att.filter(function (a) { return (a.date || a.id.slice(0, 10)) >= '2026-11-25'; }).map(function (a) { return a.id + ' ' + JSON.stringify({ status: a.status, makeup: a.makeup, date: a.date, time: a.time, lessons: a.lessons, fromDate: a.fromDate, movedTo: a.movedTo }); }).join('\n'));
  if (!mk) { console.log('No make-up lesson on 27 Nov found — nothing changed.'); return; }
  const base = 'students/' + s.id + '/attendance/';
  patch_(base + mk.id, { time: '16:30', lessons: 2, fromDate: '2026-11-26', note: 'Thursday’s lesson (26 Nov) and today’s lesson together', updatedAt: new Date(), updatedBy: 'claude (owner request 27 Nov)' });
  [['2026-11-26'], ['2026-11-27']].forEach(function (d) {
    patch_(base + d[0], { status: 'rescheduled', lessons: 1, movedTo: mk.id, movedDate: '2026-11-27', movedTime: '16:30', markedAt: new Date(), markedBy: 'claude (owner request 27 Nov)' });
  });
  const after = list_('students/' + s.id + '/attendance').filter(function (a) { return (a.date || a.id.slice(0, 10)) >= '2026-11-25'; });
  console.log('After: ' + after.map(function (a) { return a.id + ' ' + JSON.stringify({ status: a.status, makeup: a.makeup, date: a.date, time: a.time, lessons: a.lessons, fromDate: a.fromDate, movedTo: a.movedTo }); }).join('\n'));
}

// PREVIEW (run by hand): the REAL emails for today, without sending anything to students or teachers.
//  • Mr. Mashel's teaching-schedule email (with PDF) for today → mashelauma@gmail.com
//  • every student who has a lesson today and an email → a copy of HER email (with PDF) → englishonlineforum@gmail.com
function previewTodayEmails() {
  CacheService.getScriptCache().remove('students');
  const props = PropertiesService.getScriptProperties(), fake = { getProperty: function () { return null; } };
  const plan = planReminders_(new Date(), fake, { force: true, all: true });
  const out = [];
  plan.forEach(function (m) {
    if (/^r:tm:/.test(m.key) && m.to === MASHEL_EMAIL) { send_(MASHEL_EMAIL, '[Preview — your email today] ' + m.subject, m.text, m.html, m.attachments); out.push('Mashel: ' + m.subject); }
    if (/^r:md:/.test(m.key)) { send_(SCHOOL_EMAIL, '[Preview for ' + m.to + '] ' + m.subject, m.text, '<p style="font-family:Arial;color:#6B7385;font-size:13px">Preview of the email for <b>' + esc_(m.to) + '</b> (not sent to the student):</p>' + m.html, m.attachments); out.push('Student ' + m.to + ': ' + m.subject); }
  });
  console.log('Previews sent (' + out.length + '):\n' + out.join('\n'));
}

// ONE-OFF (run by hand): send every TEACHER who has lessons today her signed teaching-schedule email (with PDF) now,
// even if an earlier version went out today. Mr. Mashel's goes to mashelauma@gmail.com. Students get nothing.
function sendTeachersTodayNow() {
  CacheService.getScriptCache().remove('students');
  const props = PropertiesService.getScriptProperties(), fake = { getProperty: function () { return null; } };
  const out = [];
  planReminders_(new Date(), fake, { force: true, all: true }).forEach(function (m) {
    if (!/^r:tm:/.test(m.key)) return;
    send_(m.to, m.subject, m.text, m.html, m.attachments); props.setProperty(m.key, todayUtc_()); out.push(m.to + ' — ' + m.subject);
  });
  console.log('Teacher schedules sent (' + out.length + '):\n' + out.join('\n'));
}

// ONE-OFF: Mr. Mashel's teaching schedule for today again, as a new email (not in a thread).
function resendMyScheduleNow() {
  CacheService.getScriptCache().remove('students');
  const fake = { getProperty: function () { return null; } }, out = [];
  planReminders_(new Date(), fake, { force: true, all: true }).forEach(function (m) {
    if (/^r:tm:/.test(m.key) && m.to === MASHEL_EMAIL) { send_(m.to, m.subject, m.text, m.html, m.attachments); out.push(m.subject); }
  });
  console.log('Sent to ' + MASHEL_EMAIL + ': ' + (out.join(' | ') || 'nothing — no lessons today'));
}

// SAMPLE (run by hand): everything that goes out for Mr. Mashel's lessons today — his teaching schedule and the email
// each of his students receives — all sent ONLY to mashelauma@gmail.com.
function sendMyLessonSamples() {
  CacheService.getScriptCache().remove('students');
  const fake = { getProperty: function () { return null; } }, out = [];
  planReminders_(new Date(), fake, { force: true, all: true }).forEach(function (m) {
    if (/^r:tm:/.test(m.key) && m.to === MASHEL_EMAIL) { send_(MASHEL_EMAIL, m.subject, m.text, m.html, m.attachments); out.push('you: ' + m.subject); }
    if (/^r:md:/.test(m.key) && /mashel/i.test(m.teacher || '')) { send_(MASHEL_EMAIL, '[Sample — what ' + m.student + ' receives] ' + m.subject, m.text, m.html, m.attachments); out.push(m.student + ': ' + m.subject); }
  });
  console.log('Sent to ' + MASHEL_EMAIL + ' (' + out.length + '):\n' + out.join('\n'));
}

// PREVIEW (run by hand): each student's email for today (with PDF) → englishonlineforum@gmail.com only.
function previewStudentsToday() {
  CacheService.getScriptCache().remove('students');
  const fake = { getProperty: function () { return null; } }, out = [];
  planReminders_(new Date(), fake, { force: true, all: true }).forEach(function (m) {
    if (!/^r:md:/.test(m.key)) return;
    send_(SCHOOL_EMAIL, '[Preview for ' + (m.student || m.to) + '] ' + m.subject, m.text, m.html, m.attachments); out.push(m.student + ' <' + m.to + '>: ' + m.subject);
  });
  console.log('Student previews sent to ' + SCHOOL_EMAIL + ' (' + out.length + '):\n' + out.join('\n'));
}

// DIAGNOSTIC (run by hand, read-only): every student's lesson package as saved in the database.
function packageReport() {
  const rows = list_('students').filter(function (s) { return s.package || (s.packageHistory && s.packageHistory.length); }).map(function (s) {
    const p = s.package || {};
    return s.name + ' | ' + (s.status || 'active') + ' | bought ' + (p.lessons || '—') + ' | already used ' + (p.usedBefore == null ? '—' : p.usedBefore) + ' | from ' + (p.start || '—') + ' | history ' + ((s.packageHistory || []).length);
  });
  console.log('Students with a package (' + rows.length + '):\n' + rows.join('\n'));
}


// =====================================================================================================
// PARENTS, LESSON-PACKAGE ALERTS, MONTHLY REPORTS, WEEKLY BACKUP (added 2 Dec 2026)
// =====================================================================================================
// • Parent / guardian email (admin → student form, stored with the phone numbers in students/{id}/private/contact
//   as `parentEmail`): the parent gets a copy of the student's morning lesson email (same signed PDF), and on the 1st
//   of every month a short progress report for the month before (also as a signed PDF). Students with
//   remindEmail == false: no lesson emails to the parent either.
// • Lesson packages (every hour): the school gets ONE email when a student uses the last lesson of her package,
//   and one when she first goes over it. Counting = the portal's: "lessons already used" + every lesson marked
//   Present since the package start (double = 2), + absences when "Absences also use up a lesson" is on.
// • Backup (every Saturday 03:00 Bishkek): every Firestore document (students and all their records, chats, files,
//   teachers, placement tests …) is saved as one gzipped JSON file and EMAILED to the school as an attachment
//   (no Drive permission needed). If a backup fails, the school gets an email saying so.
const wantsParent_ = function (s) { return !!s.parentEmail && s.remindEmail !== false; };
const MONTHS_ = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Parent emails for the given students (from the admin-only contact records), cached for 15 minutes.
function parentEmails_(students) {
  const c = CacheService.getScriptCache(), hit = c.get('parentEmails');
  if (hit) return JSON.parse(hit);
  const out = {};
  for (let i = 0; i < students.length; i += 100) {
    const part = students.slice(i, i + 100);
    try {
      const root = 'projects/' + PROJECT + '/databases/(default)/documents/';
      const res = fetch_(BASE + ':batchGet', { documents: part.map(function (s) { return root + 'students/' + s.id + '/private/contact'; }) });
      (res || []).forEach(function (r) {
        if (!r.found) return;
        const d = doc_(r.found), sid = String(r.found.name).split('/').slice(-3)[0], e = String(d.parentEmail || '').trim();
        if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e)) out[sid] = e;
      });
    } catch (e) { console.warn('parent emails: ' + e); }
  }
  try { c.put('parentEmails', JSON.stringify(out), 900); } catch (e) { }
  return out;
}

// The parent's copy of the morning lesson email
function mailParentDay_(key, d) {
  const s = d.s, child = String(s.name || '').split(' ')[0] || 'your child', live = d.items, n = live.length;
  const city = (live[0] && live[0].sCity) || s.city || '';
  const parentFirst = String(s.parentName || '').trim().split(' ')[0] || 'there';
  const times = live.map(function (i) { return i.sTime + '–' + i.sEnd; }).join(' & ');
  const intro = 'Here ' + (n === 1 ? 'is ' + esc_(child) + '\'s English lesson' : 'are ' + esc_(child) + '\'s English lessons') + ' for today (' + esc_(city) + ' time) with ' + esc_(d.teacher) + '. The signed lesson schedule is attached as a PDF.';
  let pdf = null;
  try { pdf = pdfBlob_(pdfDoc_(dayCard_(parentFirst, intro.replace(' The signed lesson schedule is attached as a PDF.', ''), studentRows_(d), img64_('pdflogo'))), 'EOF lesson schedule ' + d.date + ' - ' + s.name); } catch (e) { console.warn('parent PDF: ' + e); }
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px">' + dayCard_(parentFirst, intro, studentRows_(d), LOGO_URL) + brandFoot_() + '</div>';
  return { key: key, to: s.parentEmail, attachments: pdf ? [pdf] : [], html: html,
    subject: 'EOF Lesson Schedule for ' + s.name + ' — ' + longDate_(d.date) + ' · ' + times,
    text: 'Hello ' + parentFirst + '!\n\nToday ' + child + ' has English at ' + live.map(function (i) { return i.sTime + (i.lessons == 2 ? ' (double)' : ''); }).join(', ') + ' (' + city + ' time) with ' + d.teacher + '.\nThe signed lesson schedule is attached (PDF).' };
}

// ---------- Every hour ----------
function hourlyJobs() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try {
    try { packageAlerts_(); } catch (e) { console.warn('package alerts: ' + e); }
    try { monthlyReports_(new Date()); } catch (e) { console.warn('monthly reports: ' + e); }
    try { profileReminders_(new Date()); } catch (e) { console.warn('profile reminders: ' + e); }
    try { blogNews_(); } catch (e) { console.warn('blog news: ' + e); }
  } finally { lock.releaseLock(); }
}

// "Please complete your profile" emails to new teachers (22 Dec 2026): one when the account is new and one reminder a week
// later, only while something is still missing. Teachers added before 22 Dec 2026 are not emailed (they see it in the portal).
const PROFILE_FROM = '2026-12-22T00:00:00+06:00';
const PROFILE_NEED = [['photo', 'your photo'], ['teaches', 'what you teach'], ['phone', 'phone / WhatsApp'], ['tz', 'your city'], ['bio', 'a short introduction'],
  ['education', 'education'], ['experience', 'teaching experience'], ['languages', 'languages you speak']];
function profileReminders_(now) {
  const props = PropertiesService.getScriptProperties();
  list_('teachers').forEach(function (t) {
    if (!t.email || t.active !== true || t.role === 'admin' || !t.createdAt || new Date(t.createdAt) < new Date(PROFILE_FROM)) return;
    const missing = PROFILE_NEED.filter(function (f) { const v = t[f[0]]; return v == null || (Array.isArray(v) ? !v.length : !String(v).trim()); }).map(function (f) { return f[1]; });
    if (!missing.length) return;
    const key = 'profile:' + t.id, sent = JSON.parse(props.getProperty(key) || '[]');
    if (sent.length >= 2 || (sent.length === 1 && now - new Date(sent[0]) < 7 * 86400000)) return;
    const first = String(t.name || '').split(' ')[0] || 'there', link = SITE + '/eof-admin.html?profile=1';
    const lead = sent.length ? 'A small reminder: your teacher profile isn’t complete yet.' : 'Welcome to the English Online Forum teacher portal! Please take a few minutes to complete your teacher profile.';
    const foot = t.lastLogin ? '' : 'First time here? Set your password with the link in our separate password email (check your spam folder too), then log in with <b>Log in → Teacher Login</b>.';
    const html = shell_(first, '<p style="margin:0 0 10px;font-size:15px">' + lead + '</p><p style="margin:0 0 6px">Still missing:</p><ul style="margin:0;padding-left:20px">' +
      missing.map(function (m) { return '<li>' + esc_(m) + '</li>'; }).join('') + '</ul>', link, 'Complete my profile', foot);
    const text = 'Hello ' + first + '!\n\n' + lead + '\n\nStill missing:\n' + missing.map(function (m) { return '• ' + m; }).join('\n') + '\n\nComplete your profile: ' + link + (foot ? '\n\n' + foot.replace(/<[^>]+>/g, '') : '');
    send_(t.email, sent.length ? 'Reminder: please complete your teacher profile' : 'Please complete your teacher profile', text, html);
    sent.push(now.toISOString()); props.setProperty(key, JSON.stringify(sent));
  });
}

// Lesson package of one student, counted exactly like the portal (eof-lessons.js → packageUsage)
function packageOf_(s, att) {
  const pkg = s.package || null, total = +(pkg && pkg.lessons) || 0;
  if (!total) return null;
  let used = Math.max(0, Math.round(+(pkg.usedBefore || 0)));
  const slots = s.lessonSlots || {};
  att.forEach(function (x) {
    const d = x.date || String(x.id).slice(0, 10);
    if (pkg.start && d < pkg.start) return;
    if (x.status === 'present' || (pkg.countAbsent && x.status === 'absent')) used += +(x.lessons || (slots[dayKeyOf_(d)] || {}).lessons || 1);
  });
  return { used: used, total: total, over: Math.max(0, used - total), left: Math.max(0, total - used), start: pkg.start || '', state: used > total ? 'over' : used === total ? 'done' : 'progress' };
}
function packageAlerts_() {
  const props = PropertiesService.getScriptProperties(), news = [];
  listStudents_().filter(function (s) { return (s.status || 'active') === 'active' && s.package && +s.package.lessons; }).forEach(function (s) {
    const u = packageOf_(s, list_('students/' + s.id + '/attendance'));
    if (!u || u.state === 'progress') return;
    const k = 'pk:' + s.id + ':' + (u.start || '-') + ':' + u.total + ':' + u.state;
    if (props.getProperty(k)) return;
    props.setProperty(k, todayUtc_());
    news.push({ s: s, u: u });
  });
  if (!news.length) return 0;
  const rows = news.map(function (x) {
    return { time: '<span style="color:' + (x.u.state === 'over' ? '#B92C21' : '#1E6B3A') + '">' + x.u.used + ' / ' + x.u.total + '</span>',
      main: '<b>' + esc_(x.s.name) + '</b>' + (x.s.teacher ? ' · ' + esc_(x.s.teacher) : ''),
      sub: x.u.state === 'over' ? x.u.over + ' lesson' + (x.u.over === 1 ? '' : 's') + ' over the package' : 'Every lesson in the package is used' };
  });
  const intro = (news.length === 1 ? 'This student\'s lesson package needs renewing:' : 'These students\' lesson packages need renewing:') +
    ' (lessons used / lessons bought). Start a new package in the portal: Students → the student → Lesson package.';
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px">' + dayCard_('Mashel', intro, rows, LOGO_URL) +
    '<p style="font-size:14px"><a href="' + SITE + '/eof-admin.html" style="color:#E0392C;font-weight:bold">Open the admin area →</a></p>' + brandFoot_() + '</div>';
  send_(SCHOOL_EMAIL, 'Lesson packages to renew: ' + news.map(function (x) { return x.s.name + ' ' + x.u.used + '/' + x.u.total; }).join(', '),
    news.map(function (x) { return '• ' + x.s.name + ': ' + x.u.used + ' of ' + x.u.total + ' lessons used' + (x.u.over ? ' (' + x.u.over + ' over)' : ''); }).join('\n'), html);
  return news.length;
}

// ---------- Monthly progress report for parents (1st of the month, from 10:00 Bishkek) ----------
function monthlyReports_(now, opt) {
  opt = opt || {};
  const loc = localParts_(now, 'Asia/Bishkek');
  // Sent on the 1st from 10:00 — or, when the 1st is in the school holidays, on the first day after them
  let due = loc.date.slice(0, 8) + '01'; while (onHoliday_(due)) due = addDays_(due, 1);
  if (!opt.force && (loc.date !== due || loc.hour < 10)) return 0;
  const props = PropertiesService.getScriptProperties();
  const first = addDays_(loc.date.slice(0, 8) + '01', -1).slice(0, 8) + '01';     // first day of last month
  const last = addDays_(loc.date.slice(0, 8) + '01', -1);                          // last day of last month
  const ym = first.slice(0, 7), label = MONTHS_[Number(first.slice(5, 7)) - 1] + ' ' + first.slice(0, 4);
  const students = listStudents_().filter(function (s) { return (s.status || 'active') === 'active' && s.portalBlocked !== true; });
  const pe = parentEmails_(students), teachers = list_('teachers');
  let sent = 0;
  students.forEach(function (s) {
    const to = opt.to || pe[s.id]; if (!to || (!opt.to && s.remindEmail === false)) return;
    if (opt.only && !opt.only.test(s.name)) return;
    const k = 'mr:' + s.id + ':' + ym + (opt.to ? ':test' : '');
    if (!opt.force && props.getProperty(k)) return;
    const r = report_(s, first, last, teachers);
    const parentFirst = String(s.parentName || '').trim().split(' ')[0] || 'there', child = String(s.name || '').split(' ')[0];
    const intro = 'Here is ' + esc_(child) + '\'s English report for <b>' + esc_(label) + '</b>' + (r.teacher ? ', from ' + esc_(r.teacher) : '') + '.';
    let pdf = null;
    try { pdf = pdfBlob_(pdfDoc_(dayCard_(parentFirst, intro, r.rows, img64_('pdflogo'))), 'EOF monthly report ' + ym + ' - ' + s.name); } catch (e) { console.warn('report PDF: ' + e); }
    const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px">' + dayCard_(parentFirst, intro + ' The signed report is attached as a PDF.', r.rows, LOGO_URL) + brandFoot_() + '</div>';
    try {
      send_(to, 'EOF Monthly Report — ' + s.name + ' — ' + label, 'Hello ' + parentFirst + '!\n\n' + child + '\'s English report for ' + label + ':\n' + r.text + '\n\nThe signed report is attached (PDF).', html, pdf ? [pdf] : []);
      props.setProperty(k, todayUtc_()); sent++;
    } catch (e) { console.warn('report to ' + to + ': ' + e); }
  });
  if (sent && !opt.to) console.log('Sent ' + sent + ' monthly report(s) for ' + label);
  return sent;
}
// What happened in one student's month: attendance, package, badges, results, homework, teacher's comments
function report_(s, first, last, teachers) {
  const inMonth = function (d) { return d && d >= first && d <= last; };
  const tsDay = function (t) { return t ? String(t).slice(0, 10) : ''; };
  const att = list_('students/' + s.id + '/attendance');
  let present = 0, absent = 0, cancelled = 0;
  att.forEach(function (x) {
    const d = x.date || String(x.id).slice(0, 10); if (!inMonth(d)) return;
    const n = +(x.lessons || ((s.lessonSlots || {})[dayKeyOf_(d)] || {}).lessons || 1);
    if (x.status === 'present') present += n; else if (x.status === 'absent') absent += 1; else if (x.status === 'cancelled') cancelled += 1;
  });
  const feed = list_('students/' + s.id + '/feed').filter(function (f) { return f.byRole !== 'student' && inMonth(f.date || tsDay(f.at)); });
  const badges = feed.filter(function (f) { return f.type === 'award'; }).map(function (f) { return String(f.title || '').replace(/^New badge:\s*/i, ''); });
  const results = feed.filter(function (f) { return f.type === 'result'; }).map(function (f) { return f.title; });
  const certs = feed.filter(function (f) { return f.cert; }).map(function (f) { return f.title; });
  let hw = [];
  try { hw = list_('students/' + s.id + '/homework').filter(function (h) { return inMonth(h.due) || inMonth(tsDay(h.setAt)); }); } catch (e) { }
  const hwDone = hw.filter(function (h) { return h.status !== 'set'; }).length;
  const marks = hw.filter(function (h) { return h.mark && h.mark.score !== '' && h.mark.score != null; }).map(function (h) { return h.title + ': ' + h.mark.score + (h.mark.outOf ? '/' + h.mark.outOf : ''); });
  const lastComment = feed.filter(function (f) { return f.type === 'comment' && !/^(New homework|Homework marked)/.test(String(f.title || '')); }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); })[0];
  const u = packageOf_(s, att);
  const t = teachers.filter(function (x) { return norm_(x.name) === norm_(s.teacher); })[0];
  const teacher = t && t.title ? String(t.title).replace(/\.?$/, '.') + ' ' + t.name : (s.teacher ? (isMashel_(s.teacher) ? 'Mr. Mashel Auma' : s.teacher) : '');
  const rows = [], text = [];
  const add = function (k, v, sub) { rows.push({ time: esc_(k), main: v, sub: sub || '' }); text.push('• ' + k + ': ' + String(v).replace(/<[^>]+>/g, '') + (sub ? ' (' + String(sub).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&') + ')' : '')); };
  add('Lessons', '<b>' + present + '</b> lesson' + (present === 1 ? '' : 's') + ' attended', [absent ? absent + ' absent' : '', cancelled ? cancelled + ' cancelled' : ''].filter(Boolean).join(' · '));
  if (u) add('Package', '<b>' + u.used + ' / ' + u.total + '</b> lessons used', u.state === 'over' ? 'Please speak to the school about the next package.' : u.state === 'done' ? 'Every lesson in the package is used — time for the next one.' : '');
  if (hw.length) add('Homework', '<b>' + hwDone + ' of ' + hw.length + '</b> handed in', marks.length ? esc_(marks.join(' · ')) : '');
  if (badges.length) add('Badges', esc_(badges.join(', ')));
  if (results.length) add('Results', esc_(results.join(' · ')));
  if (certs.length) add('Certificates', esc_(certs.join(' · ')));
  if (s.level) add('Level', '<b>' + esc_(s.level) + '</b>' + (s.course ? ' · ' + esc_(s.course) : ''));
  if (lastComment) add('Teacher\'s note', esc_(clip_(lastComment.body || lastComment.title, 300)));
  return { rows: rows, text: text.join('\n'), teacher: teacher };
}
// SAMPLE (run by hand): last month's report for every student who has a parent email — sent ONLY to mashelauma@gmail.com.
function sendReportSamplesToMe() { CacheService.getScriptCache().remove('parentEmails'); return monthlyReports_(new Date(), { force: true, to: MASHEL_EMAIL }); }

// ---------- Weekly backup (emailed to the school) ----------
function backupNow() {
  try {
    const started = Date.now(), docs = {};
    let count = 0;
    // Sub-collections are looked up only where the portal has them (top-level documents such as students/{id},
    // and chat threads / files), so the backup stays well inside Google's 6-minute limit. showMissing=true also
    // finds "folders" that hold records without being a record themselves (e.g. students/{id}/threads/teacher).
    const NESTED = { threads: true, files: true };
    const dump = function (path) {   // path = collection path; saves its documents and their sub-collections
      let token = '';
      do {
        const j = fetch_(BASE + '/' + path + '?pageSize=300&showMissing=true' + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
        (j.documents || []).forEach(function (d) {
          const rel = String(d.name).split('/documents/')[1], parts = rel.split('/');
          if (d.fields || d.updateTime) { docs[rel] = { fields: d.fields || {}, updateTime: d.updateTime }; count++; }
          if (parts.length === 2 || NESTED[parts[parts.length - 2]]) {
            const subs = fetch_(BASE + '/' + rel + ':listCollectionIds', { pageSize: 100 }).collectionIds || [];
            subs.forEach(function (c) { dump(rel + '/' + c); });
          }
        });
        token = j.nextPageToken || '';
      } while (token);
    };
    const tops = fetch_(BASE + ':listCollectionIds', { pageSize: 100 }).collectionIds || [];
    tops.forEach(dump);
    const stamp = Utilities.formatDate(new Date(), 'Asia/Bishkek', 'yyyy-MM-dd_HHmm');
    const json = JSON.stringify({ project: PROJECT, exportedAt: new Date().toISOString(), collections: tops, count: count, format: 'Firestore REST documents (fields as in the REST API)', docs: docs });
    const blob = Utilities.gzip(Utilities.newBlob(json, 'application/json', 'eof-portal-backup-' + stamp + '.json'), 'eof-portal-backup-' + stamp + '.json.gz');
    // Emailed to the school as an attachment (uses only the email permission — nothing else in Google is touched).
    const kb = Math.round(blob.getBytes().length / 1024);
    if (kb > 20000) throw new Error('The backup is ' + kb + ' KB — too big to email (limit about 20 MB).');
    MailApp.sendEmail(SCHOOL_EMAIL, 'EOF portal backup — ' + Utilities.formatDate(new Date(), 'Asia/Bishkek', 'd MMM yyyy'),
      'Weekly backup of the English Online Forum student portal: ' + count + ' records (students, attendance, results, chats, files, homework, teachers, placement tests …).\n\n' +
      'Keep this email. The attached file (' + kb + ' KB, gzipped JSON) can restore the portal if anything is ever lost or deleted by mistake — ask Claude to restore it.\n\n' +
      'Sent automatically every Saturday at 03:00 (Bishkek) by the Apps Script project "EOF portal notifications".',
      { name: 'English Online Forum', attachments: [blob] });
    const msg = 'Backup emailed: ' + count + ' documents, ' + kb + ' KB (gzipped), in ' + Math.round((Date.now() - started) / 1000) + ' s.';
    console.log(msg);
    return msg;
  } catch (e) {
    console.warn('backup failed: ' + e);
    MailApp.sendEmail(SCHOOL_EMAIL, 'EOF portal backup FAILED', 'The weekly backup of the student portal did not work:\n\n' + e + '\n\nIt will try again next Saturday. To try now: open the Apps Script project "EOF portal notifications" and run backupNow.', { name: 'English Online Forum' });
    throw e;
  }
}

// ---------- Blog (27 Dec 2026) ----------
// blogAlert_ (every 10 minutes): one email to the school about posts waiting for approval, reported comments and new comments.
// blogConfirm_ (every 10 minutes): blogSubRequests → blogSubs/{secret key} (state "new") and an email with a link to confirm.
// Rows marked data-old (older posts moved from WordPress) are never emailed.
// blogNews_ (every hour): new articles on the blog page or in blogArticles → everyone in blogSubs with state "on". Never the articles that were there on the first run.
// Lessons come first: the blog leaves BLOG_KEEP of the day's 100 emails untouched and continues the next day.
const BLOG_KEEP = 45, BLOG_CONFIRM_A_DAY = 20;
function del_(path) { UrlFetchApp.fetch(BASE + '/' + path, { method: 'delete', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT } }); }
function blogAlert_() {
  const props = PropertiesService.getScriptProperties(), last = props.getProperty('blogSince'), now = new Date();
  if (!last) { props.setProperty('blogSince', now.toISOString()); return; }
  const since = new Date(last), page = function (aid) { return aid === 'community' || /^word-/.test(aid) ? 'eof-blog.html' : /^s-/.test(aid) ? 'eof-blog-article.html?id=' + aid.slice(2) : 'eof-blog-' + aid + '.html'; };
  const wait = query_(null, 'blogPending', 'at', since), rep = query_(null, 'blogReports', 'at', since);
  const com = query_(null, 'blogComments', 'at', since).filter(function (c) { return c.role !== 'admin' && c.aid !== 'community'; });
  const newest = wait.concat(rep, com).map(function (x) { return x.at; }).sort().pop();
  if (!newest) return;
  if (MailApp.getRemainingDailyQuota() < 5) return;
  const rows = [], text = [], add = function (t, x, sub) { rows.push('<div style="border-top:1px solid #E6EBF5;padding:10px 0"><div style="font-size:12px;color:#6B7385">' + esc_(t) + '</div>' + esc_(clip_(x, 600)).replace(/\n/g, '<br>') + (sub ? '<div style="font-size:13px;margin-top:4px">' + sub + '</div>' : '') + '</div>'); text.push(t + ': ' + clip_(x, 600)); };
  wait.forEach(function (c) { add('Post waiting for your approval, by ' + c.name, c.text); });
  rep.forEach(function (r) { let c = null; try { c = doc_(fetch_(BASE + '/blogComments/' + r.cid)); } catch (e) { } if (c) add('Comment by ' + c.name + ', reported by ' + r.name, c.text); });
  com.forEach(function (c) { add((/^word-/.test(c.aid) ? 'New Word of the Week sentence by ' : 'New comment by ') + c.name, c.text, '<a href="' + SITE + '/' + page(c.aid) + '">' + (/^word-/.test(c.aid) ? 'See the blog' : 'See the article') + '</a>'); });
  if (rows.length) {
    const n = function (k, one, many) { return k ? [k + ' ' + (k === 1 ? one : many)] : []; };
    const subject = 'Blog: ' + n(wait.length, 'post to approve', 'posts to approve').concat(n(rep.length, 'reported comment', 'reported comments'), n(com.length, 'new comment', 'new comments')).join(', ');
    send_(SCHOOL_EMAIL, subject, text.join('\n') + '\n\n' + SITE + '/eof-blog.html?desk=1', shell_('EOF team', '<p style="margin:0 0 12px">Here is what is new on the blog.</p>' + rows.join(''), SITE + '/eof-blog.html?desk=1', 'Open the blog desk', 'Log in as the admin to approve, reject or delete.'));
  }
  props.setProperty('blogSince', newest);
}
function blogConfirm_() {
  const req = list_('blogSubRequests'); if (!req.length) return;
  const props = PropertiesService.getScriptProperties(), day = todayUtc_(), c = JSON.parse(props.getProperty('blogConfirms') || '{}'); let n = c.day === day ? c.n : 0;
  const seen = {};
  req.forEach(function (r) {
    const to = String(r.email || '').trim().toLowerCase();
    if (!/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(to) || seen[to]) { del_('blogSubRequests/' + r.id); return; }
    const had = find_('blogSubs', 'email', { stringValue: to });
    if (had.some(function (x) { return x.state === 'on' || (x.state === 'new' && Date.now() - new Date(x.at) < 864e5); })) { del_('blogSubRequests/' + r.id); return; }   // already subscribed, or asked today
    if (n >= BLOG_CONFIRM_A_DAY || MailApp.getRemainingDailyQuota() <= BLOG_KEEP) return;   // waits for tomorrow
    seen[to] = 1; had.forEach(function (x) { del_('blogSubs/' + x.id); });
    const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    patch_('blogSubs/' + key, { email: to, state: 'new', at: new Date(), last: '' }); del_('blogSubRequests/' + r.id); n++;
    props.setProperty('blogConfirms', JSON.stringify({ day: day, n: n }));
    const link = SITE + '/eof-subscribe.html?k=' + key;
    try { send_(to, 'Please confirm: blog emails from English Online Forum', 'Someone, hopefully you, asked us to send new blog articles to this address. To confirm, open ' + link + '\n\nIf it was not you, ignore this email and we will not write again.',
      shell_('there', '<p style="margin:0 0 10px">You asked us to email you when there is a new article on our blog. Press the button to confirm.</p><p style="margin:0">If it was not you, just ignore this email and we will not write again.</p>', link, 'Confirm my subscription', '')); }
    catch (e) { console.warn('blog confirm email: ' + e); }
  });
}
function blogNews_() {
  const props = PropertiesService.getScriptProperties(), known = JSON.parse(props.getProperty('blogKnown') || 'null'), queue = JSON.parse(props.getProperty('blogQueue') || '[]');
  const r = UrlFetchApp.fetch(SITE + '/eof-blog.html?t=' + Date.now(), { muteHttpExceptions: true }), html = r.getResponseCode() === 200 ? r.getContentText() : '', now = [];
  const un = function (t) { return String(t).replace(/<[^>]+>/g, '').replace(/&middot;/g, '·').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’').replace(/&amp;/g, '&').trim(); };
  (html.match(/<a href="eof-blog-[\s\S]*?<\/a>/g) || []).forEach(function (a) { const id = (a.match(/eof-blog-([a-z0-9-]+)\.html/) || [])[1], t = a.match(/<h3>([\s\S]*?)<\/h3>/), p = a.match(/<p>([\s\S]*?)<\/p>/); if (id && t && /class="blog-card/.test(a)) now.push({ id: id, title: un(t[1]), text: p ? un(p[1]) : '', url: 'eof-blog-' + id + '.html', old: /\sdata-old/.test(a) }); });
  if (!now.length) return;   // the page could not be read: try again in an hour
  list_('blogArticles').forEach(function (a) { now.push({ id: 's-' + a.id, title: a.title, text: 'Written by ' + String(a.name).replace(/\.$/, '') + '. ' + clip_(String(a.text).replace(/\s+/g, ' '), 180), url: 'eof-blog-article.html?id=' + a.id }); });
  if (!known) { props.setProperty('blogKnown', JSON.stringify(now.map(function (a) { return a.id; }))); return; }
  now.forEach(function (a) { if (known.indexOf(a.id) < 0) { known.push(a.id); if (!a.old) queue.push(a.id); } });
  props.setProperty('blogKnown', JSON.stringify(known)); props.setProperty('blogQueue', JSON.stringify(queue));
  const subs = list_('blogSubs');
  subs.forEach(function (s) { if (s.state === 'off' || (s.state === 'new' && Date.now() - new Date(s.at) > 7 * 864e5)) del_('blogSubs/' + s.id); });   // unsubscribed, or never confirmed
  if (!queue.length) return;
  const a = now.filter(function (x) { return x.id === queue[0]; })[0]; let left = 0;
  if (a) subs.filter(function (s) { return s.state === 'on' && s.last !== a.id; }).forEach(function (s) {
    if (MailApp.getRemainingDailyQuota() <= BLOG_KEEP) { left++; return; }
    patch_('blogSubs/' + s.id, { last: a.id });   // first, so nobody can get the same article twice
    const off = SITE + '/eof-subscribe.html?a=off&k=' + s.id;
    try { send_(s.email, 'New on our blog: ' + a.title, a.title + '\n\n' + a.text + '\n\n' + SITE + '/' + a.url + '\n\nUnsubscribe: ' + off,
      shell_('there', '<p style="margin:0 0 6px;font-size:13px;color:#6B7385">There is a new article on our blog</p><p style="margin:0 0 8px;font-size:19px;font-weight:bold;color:#16264D">' + esc_(a.title) + '</p><p style="margin:0">' + esc_(a.text) + '</p>', SITE + '/' + a.url, 'Read the article', 'You get this email because you subscribed to our blog. <a href="' + off + '" style="color:#6B7385">Unsubscribe</a>')); }
    catch (e) { console.warn('blog news to ' + s.id.slice(0, 6) + ': ' + e); }
  });
  if (!left) { queue.shift(); props.setProperty('blogQueue', JSON.stringify(queue)); }
}
