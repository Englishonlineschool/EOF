// Lesson schedule helpers shared by the staff area (eof-admin.html), the student page (eof-account.html)
// and the student card PDF.
//
// Attendance documents: students/{sid}/attendance/{id}
//   • a regular lesson:   id = "2026-11-26" (the date where the student lives)
//       { status: "present" | "absent" | "cancelled" | "rescheduled", lessons: 1|2, markedAt, markedBy,
//         movedTo: "2026-11-28_mk…" (only when rescheduled) }
//   • a make-up lesson:   id = "2026-11-28_mk…"
//       { makeup: true, date: "2026-11-28", time: "10:00", tz, city, lessons, fromDate: "2026-11-26",
//         note, status (null until it is marked), by, byName, at }

export const STATUS = {
  present:     { label: "Present",     cls: "present" },
  absent:      { label: "Absent",      cls: "absent" },
  cancelled:   { label: "Cancelled",   cls: "cancelled" },
  rescheduled: { label: "Rescheduled", cls: "moved" }
};
export const statusLabel = st => STATUS[st]?.label || "Not marked";

export const isMakeupId = id => /_mk/.test(String(id || ""));
export const attDate = (id, x) => (x && x.date) || String(id || "").slice(0, 10);
export const newMakeupId = date => `${date}_mk${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`;

// Attendance docs → rows {id, date, ...data}, newest first
export function attRowsOf(docs) {
  return docs.map(d => { const x = d.data ? d.data() : d; const id = d.id; return { id, ...x, date: attDate(id, x) }; })
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.time || "").localeCompare(String(a.time || "")));
}
// Counts that matter for the attendance rate (cancelled and rescheduled lessons don't count either way)
export function attCounts(rows) {
  const c = { present: 0, absent: 0, cancelled: 0, rescheduled: 0 };
  rows.forEach(r => { if (c[r.status] != null) c[r.status]++; });
  c.rate = c.present + c.absent ? Math.round(c.present * 100 / (c.present + c.absent)) + "%" : "—";
  return c;
}

const shortDay = iso => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); };
export { shortDay };

// Status badge (+ a short note for make-ups and moved lessons)
export function statusBadge(r, esc) {
  const st = STATUS[r.status];
  const badge = st ? `<span class="badge ${st.cls}">${st.label}</span>` : `<span class="badge none">Not marked yet</span>`;
  let note = "";
  if (r.makeup) note = `Make-up lesson${r.time ? " at " + esc(r.time) : ""}${r.fromDate ? " (for " + esc(shortDay(r.fromDate)) + ")" : ""}`;
  else if (r.status === "rescheduled" && r.movedDate) note = `Moved to ${esc(shortDay(r.movedDate))}${r.movedTime ? ", " + esc(r.movedTime) : ""}`;
  return badge + (note ? `<div class="hint" style="margin:2px 0 0">${note}</div>` : "");
}

// ---------- Time zones ----------
export function tzOffsetMin(tz, ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(ms / 60000) * 60000) / 60000;
}
// Wall-clock time on `date` in `tz` → epoch ms
export function wallToMs(date, time, tz) {
  const [y, m, d] = date.split("-").map(Number), [h, mi] = String(time).split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, h, mi || 0);
  if (!tz) return wall;
  let ms = wall - tzOffsetMin(tz, wall) * 60000; ms = wall - tzOffsetMin(tz, ms) * 60000;
  return ms;
}
// The same moment in another time zone: {date, time, shift (days)}
export function toZone(date, time, fromTz, toTz) {
  if (!time) return null;
  if (!fromTz || !toTz || fromTz === toTz) return { date, time, shift: 0 };
  const ms = wallToMs(date, time, fromTz), v = new Date(ms + tzOffsetMin(toTz, ms) * 60000);
  const vd = `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, "0")}-${String(v.getUTCDate()).padStart(2, "0")}`;
  const [y, m, d] = date.split("-").map(Number);
  return { date: vd, time: String(v.getUTCHours()).padStart(2, "0") + ":" + String(v.getUTCMinutes()).padStart(2, "0"),
    shift: Math.round((Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()) - Date.UTC(y, m - 1, d)) / 86400000) };
}
export const tzCity = tz => String(tz || "").split("/").pop().replace(/_/g, " ");

// Cities a teacher (or the viewer) can choose for showing lesson times
export const TEACHER_CITIES = [
  ["Bishkek", "Asia/Bishkek", "Kyrgyzstan"], ["İstanbul", "Europe/Istanbul", "Türkiye"], ["Ankara", "Europe/Istanbul", "Türkiye"],
  ["İzmir", "Europe/Istanbul", "Türkiye"], ["Almaty", "Asia/Almaty", "Kazakhstan"], ["Astana", "Asia/Almaty", "Kazakhstan"],
  ["Tashkent", "Asia/Tashkent", "Uzbekistan"], ["Dushanbe", "Asia/Dushanbe", "Tajikistan"], ["Moscow", "Europe/Moscow", "Russia"],
  ["Nairobi", "Africa/Nairobi", "Kenya"], ["Kampala", "Africa/Kampala", "Uganda"], ["Dubai", "Asia/Dubai", "United Arab Emirates"],
  ["London", "Europe/London", "United Kingdom"], ["Berlin", "Europe/Berlin", "Germany"], ["New York", "America/New_York", "United States of America"]
];
// Teacher's time zone: her profile, otherwise Bishkek (all EOF teachers live in Bishkek — owner, 27 Nov 2026)
export function teacherTz(t) { return t?.tz || "Asia/Bishkek"; }
export function teacherCity(t) {
  if (t?.city) return t.city;
  const tz = teacherTz(t); const hit = TEACHER_CITIES.find(c => c[1] === tz); return hit ? hit[0] : tzCity(tz);
}

// ---------- Lesson packages (lessons bought, entered by the admin) ----------
// students/{sid}.package = { lessons: 10, start: "2026-11-01", countAbsent: false, usedBefore: 3 }
// Used = lessons already used (entered by the admin) + lessons marked Present since `start`.
// Used = lessons marked Present since `start` (a double lesson = 2); with countAbsent, Absent lessons count too.
// Cancelled and rescheduled lessons never count.
// State: "progress" (yellow, lessons still left) · "done" (green, every lesson used) · "over" (red, more used than bought)
const DAYK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayOf = iso => { const [y, m, d] = iso.split("-").map(Number); return DAYK[new Date(y, m - 1, d).getDay()]; };
export function packageUsage(pkg, att, slots) {
  const total = +(pkg && pkg.lessons) || 0;
  if (!total) return null;
  const before = Math.max(0, Math.round(+(pkg.usedBefore || 0)));
  let used = before;
  const list = Array.isArray(att) ? att.map(r => [r.id, r]) : Object.entries(att || {});
  list.forEach(([id, x]) => {
    const d = attDate(id, x);
    if (pkg.start && d < pkg.start) return;
    if (x.status === "present" || (pkg.countAbsent && x.status === "absent")) used += +(x.lessons || slots?.[dayOf(d)]?.lessons || 1);
  });
  const state = used > total ? "over" : used === total ? "done" : "progress";
  return { used, total, left: Math.max(0, total - used), over: Math.max(0, used - total), start: pkg.start || "", state, before };
}
const stateText = u => u.state === "over" ? `${u.over} over the package` : u.state === "done" ? "Package complete" : `${u.left} lesson${u.left === 1 ? "" : "s"} left`;

// Compact counter for lists: a strip of tiny ticket segments + "6/10"
export function packagePill(u) {
  if (!u) return "";
  const n = Math.min(u.total, 20), per = u.total / n, filled = Math.min(n, Math.round(Math.min(u.used, u.total) / per)), extra = Math.min(5, u.over);
  const segs = Array.from({ length: n }, (_, i) => `<i class="${i < filled ? "on" : ""}"></i>`).join("") + Array.from({ length: extra }, () => `<i class="x"></i>`).join("");
  return `<span class="pkg-pill s-${u.state}" title="${u.used} of ${u.total} lessons used — ${stateText(u)}"><span class="pkg-segs">${segs}</span><b>${u.used}/${u.total}</b></span>`;
}

// The "Lesson Pass": a navy ticket with a punch hole for every lesson bought and the EOF logo in a ring on the stub.
// Only two numbers are shown: lessons used / lessons bought.
export function packagePass(u, opt = {}) {
  if (!u) return "";
  const pct = Math.min(100, Math.round(u.used * 100 / u.total));
  const holes = Array.from({ length: u.total }, (_, i) => `<span class="hole${i < Math.min(u.used, u.total) ? " used" : ""}">${i < u.used ? "✓" : ""}</span>`).join("") +
    Array.from({ length: Math.min(u.over, 10) }, () => `<span class="hole extra">+</span>`).join("");
  const chip = u.state === "over" ? "Overused" : u.state === "done" ? "Complete" : "In progress";
  return `<div class="pkg-pass s-${u.state}">
    <div class="pass-main">
      <div class="pass-top"><span class="pass-label">${opt.title || "LESSON PASS"}</span><span class="pass-chip">${chip}</span></div>
      <div class="pass-count"><b>${u.used}</b><span>/ ${u.total}</span><em>lessons used</em></div>
      <div class="pass-holes">${holes}</div>
      ${opt.note ? `<div class="pass-note">${opt.note}</div>` : ""}
    </div>
    <div class="pass-stub"><div class="pass-ring" style="--p:${pct}"><img src="logo-192.png" alt="EOF"></div><small>${chip}</small></div>
  </div>`;
}

// All-time total of lessons a student has had at EOF: every lesson marked Present (double = 2)
// + the "lessons already used" entered for the current package and for earlier packages.
export function totalLessons(s, att, slots) {
  // counted from the attendance records only: every lesson ever marked Present (double = 2)
  let n = 0;
  const list = Array.isArray(att) ? att.map(r => [r.id, r]) : Object.entries(att || {});
  list.forEach(([id, x]) => { if (x.status === "present") n += +(x.lessons || slots?.[dayOf(attDate(id, x))]?.lessons || 1); });
  return n;
}

// ---------- School holidays (owner, 30 Dec 2026) ----------
// No lessons on these dates (both included): timetables skip them, attendance can't be marked, no lesson reminders.
// Keep in step with HOLIDAYS in _tools/portal-notify/Code.gs.
export const HOLIDAYS = [{ from: "2026-12-31", to: "2027-01-10", name: "Winter holidays", resume: "2027-01-11" }];
export const holidayOf = iso => HOLIDAYS.find(h => iso >= h.from && iso <= h.to) || null;
// The holiday that is on now or starts within `days` days (for a notice), else null
export const holidaySoon = (iso, days = 7) => HOLIDAYS.find(h => iso <= h.to && iso >= addIso(h.from, -days)) || null;
function addIso(iso, n) { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); }
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const holidayDay = iso => { const [y, m, d] = iso.split("-").map(Number); return `${WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${MON[m - 1]} ${y}`; };
export const holidayText = h => `${h.name}: no lessons from ${holidayDay(h.from)} to ${holidayDay(h.to)}. Lessons resume on ${holidayDay(h.resume)}.`;
