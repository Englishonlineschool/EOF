// Connects the feedback template to the portal (admin only): ?test=<result ID>, ?sid=<student>&res=<result> or ?q=<questionnaire>.
// Without one of these the page is a blank template that can be opened as a PDF but not sent.
import { db, currentUser, isAdmin, collection, doc, getDoc, getDocs, setDoc, query, where, isoDate, serverTimestamp } from "./eof-portal.js?v=8";
const p = new URLSearchParams(location.search), F = window.EOFFeedback, $ = id => document.getElementById(id);
const el = (t, a = {}, ...c) => { const e = document.createElement(t); Object.entries(a).forEach(([k, v]) => k in e ? e[k] = v : e.setAttribute(k, v)); e.append(...c); return e; };
const say = (t, bad) => { let m = $("liveMsg"); m.textContent = t; m.style.color = bad ? "#b3261e" : "#16264d"; };
const isMail = v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(v || "").trim());
if (p.get("test") || p.get("res") || p.get("q")) start();
async function start() {
  const box = el("section", { id: "live" }, el("h2", { textContent: "Send this feedback" }), el("p", { id: "liveMsg", role: "status", textContent: "Loading the student's result…" }), el("div", { id: "liveAct", style: "display:flex;gap:10px;flex-wrap:wrap" }));
  $("ed").prepend(box);
  const me = await currentUser();
  if (!me || !await isAdmin(me)) { say("Please log in as admin first, then open this page again.", true); $("liveAct").append(el("a", { href: "eof-admin-login.html", textContent: "Admin login" })); return; }
  let r = null, sid = null, ans = null, key = "";
  try {
    if (p.get("test")) { key = p.get("test"); const d = (await getDoc(doc(db, "placementTests", key))).data(); r = d?.r; sid = d?.studentId || null; }
    else if (p.get("res")) { sid = p.get("sid"); key = sid + "_" + p.get("res"); const d = (await getDoc(doc(db, "students", sid, "results", p.get("res")))).data(); r = d?.pdf || (d && { testLabel: d.title, level: d.level, pct: d.overall, issuedOn: d.date, skills: Object.entries(d.skills || {}).map(([k, v]) => ({ key: k, pct: v })) }); }
    else { key = "q_" + p.get("q"); ans = (await getDoc(doc(db, "questionnaires", p.get("q")))).data(); sid = ans?.studentId || null; if (ans) r = { name: ans.name, contact: ans.contact, testLabel: ans.test, level: ans.level, skills: [] }; }
    if (!r) { say("This result could not be found.", true); return; }
    if (!ans) { const id = r.resultId || key, q = await getDocs(query(collection(db, "questionnaires"), where("resultId", "==", id))).catch(() => ({ docs: [] })); ans = q.docs.map(d => d.data()).sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))[0] || null; if (!sid && ans?.studentId) sid = ans.studentId; }
    const st = sid ? (await getDoc(doc(db, "students", sid))).data() : null, saved = (await getDoc(doc(db, "feedbacks", key))).data();
    if (saved?.data) F.set({ s: JSON.parse(saved.data) });
    else {
      const t = r.testLabel || "", sel = $("test"); if (t && ![...sel.options].some(o => o.value === t)) sel.add(new Option(t, t));
      F.set({ s: { name: st?.name || r.name || "", test: t, date: String(r.issuedOn || "").slice(0, 10) || isoDate(), grade: String(r.school?.grade || ""), level: r.level || "", by: "English Online Forum",
        skills: Object.fromEntries((r.skills || []).filter(k => k.key).map(k => [k.key, { level: k.level || "", pct: k.pct ?? "" }])) } });
      if (r.level) F.suggest(r.items);
    }
    if (ans) box.after(el("section", {}, el("h2", { textContent: "What the student told us" }), ...(ans.answers || []).filter(a => a.answer).map(a => el("p", { style: "margin:8px 0 0;color:#232b3d" }, el("b", { textContent: a.question, style: "display:block;font-weight:500;color:#5a6278" }), a.answer))));
    const email = st ? (st.portalBlocked ? "" : st.email || "") : isMail(r.contact) ? r.contact.trim() : "", account = !!(st?.authUid && !st.portalBlocked);
    const where_ = [account && "their EOF account", email && "email (" + email + ")"].filter(Boolean).join(" and ");
    const status = () => say(saved?.status === "sent" ? "Already sent on " + (saved.sentOn || "") + ". Sending again replaces the copy in the student's account." : where_ ? "It will go to " + where_ + "." : "This student has no EOF account or email" + (r.contact ? " (contact: " + r.contact + ")" : "") + ". Open the PDF, download it and send it on WhatsApp.");
    status();
    const save = async x => { const s = F.get().s; await setDoc(doc(db, "feedbacks", key), { data: JSON.stringify(s), name: s.name, test: s.test, level: s.level, resultId: r.resultId || "", studentId: sid, contact: r.contact || "", status: saved?.status || "draft", mail: "none", email: "", pdf: "", fileName: "", by: me.email, updatedAt: serverTimestamp(), ...x }, { merge: true }); };
    const bSave = el("button", { type: "button", textContent: "Save draft" }), bSend = el("button", { type: "button", className: "main", textContent: "Send to student" }), bYes = el("button", { type: "button", className: "main", textContent: "Yes, send it", hidden: true }), bNo = el("button", { type: "button", textContent: "Cancel", hidden: true });
    $("liveAct").append(bSave, ...(where_ ? [bSend, bYes, bNo] : []));
    const ask = on => { bYes.hidden = bNo.hidden = !on; bSend.hidden = bSave.hidden = on; };
    bSave.onclick = async () => { bSave.disabled = true; try { await save({}); say("Draft saved. The student hasn't received anything."); } catch (e) { console.warn(e); say("The draft could not be saved. Please check your connection.", true); } bSave.disabled = false; };
    bSend.onclick = () => { if (!F.get().s.level || !F.get().s.name) { say("Please fill in the student's name and level first.", true); return; } say("Send this feedback to " + F.get().s.name + " by " + where_ + "?"); ask(true); bYes.focus(); };
    bNo.onclick = () => { ask(false); status(); };
    bYes.onclick = async () => {
      bYes.disabled = true; say("Sending…");
      try {
        const s = F.get().s, d = F.data(), pdf = email ? (await window.EOFFeedbackPdf.build(d)).output("datauristring").split(",").pop() : "";
        if (pdf.length > 950000) throw new Error("PDF too large");
        await save({ status: "sent", sentOn: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), sentAt: serverTimestamp(), ...(email ? { mail: "queued", email, pdf, fileName: window.EOFFeedbackPdf.fileName(s) } : {}) });
        if (account) await setDoc(doc(db, "students", sid, "feed", "feedback_" + key), { type: "comment", title: "Your placement test feedback", body: s.note || "Your feedback is ready. Open the PDF to see your strengths, what to work on and your next steps.", points: 0, badge: null, unit: null, stop: null, ref: null, replyTo: null, date: isoDate(), teacher: st.teacher || "", sid, studentName: st.name || "", by: me.email, byName: "English Online Forum", byRole: "admin", at: serverTimestamp(), readByStudent: false, readByTeacher: true, feedback: JSON.stringify(d) });
        ask(false); bSend.textContent = "Send again"; say("Sent. " + (account ? "It's in the student's account now. " : "") + (email ? "The email goes out within about 10 minutes." : ""));
      } catch (e) { console.warn(e); ask(false); say("The feedback could not be sent. Please check your connection and try again.", true); }
      bYes.disabled = false;
    };
  } catch (e) { console.warn(e); say("The student's result could not be loaded. Please check your connection and reload the page.", true); }
}
