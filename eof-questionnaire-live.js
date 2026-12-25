// Connects the student questionnaire to the portal: fills in a logged-in student's details and saves the answers for EOF.
import { db, currentUser, isAdmin, collection, doc, getDoc, getDocs, setDoc, query, where, limit, serverTimestamp } from "./eof-portal.js?v=8";
let acct = null;   // { uid, sid } of the logged-in student
window.EOFAccountDetails = async () => {
  const u = await currentUser(); if (!u || await isAdmin(u)) return null;
  const q = await getDocs(query(collection(db, "students"), where("authUid", "==", u.uid), where("portalBlocked", "==", false), limit(1))).catch(() => ({ empty: true }));
  if (q.empty) return null;
  const s = q.docs[0].data(), sid = q.docs[0].id; acct = { uid: u.uid, sid };
  const c = await getDoc(doc(db, "students", sid, "private", "contact")).catch(() => null), d = { name: s.name || "", studentNumber: s.studentNumber || "", email: s.email || u.email || "", phone: c?.data()?.phone || "", city: s.city || "", course: s.course || "" };
  // Opened from a link instead of the pop-up: use her latest online placement test.
  const r = await getDocs(collection(db, "students", sid, "results")).then(x => x.docs.map(y => y.data()).filter(y => y.source === "online-test").sort((a, b) => String(b.pdf?.issuedOn || b.date).localeCompare(String(a.pdf?.issuedOn || a.date)))[0]).catch(() => null);
  if (r) Object.assign(d, { testLabel: r.pdf?.testLabel || r.title || "", level: r.level || "", pct: r.overall ?? null, grade: r.pdf?.school?.grade || "", resultId: r.pdf?.resultId || "" });
  return d;
};
window.EOFSendQuestionnaire = async a => {
  const k = a.known || {}, s = (v, n) => String(v ?? "").slice(0, n);
  await setDoc(doc(collection(db, "questionnaires")), {
    name: s(a.name, 120), contact: s(a.contact, 200), language: s(a.language, 20), test: s(k.testLabel, 120), level: s(k.level, 10), pct: typeof k.pct === "number" ? k.pct : null, grade: s(k.grade, 10), resultId: s(k.resultId, 40),
    studentId: acct?.sid || null, studentNumber: s(k.studentNumber, 40), authUid: acct?.uid || null,
    answers: a.answers.map(x => ({ id: s(x.id, 20), question: s(x.question, 200), answer: s(x.answer, 1000) })), mailed: false, createdAt: serverTimestamp()
  });
};
