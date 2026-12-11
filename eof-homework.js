// English Online Forum — homework: teachers set it (with an optional file), students hand it in
// (text and/or a file), teachers mark it (score + comment). Files use the chat's file store
// (students/{sid}/files, thread "teacher"), so the teacher and the student can both open them.
//
// students/{sid}/homework/{hid} = { title, instructions, due, file, teacher, setBy, setByName, setAt,
//   status: "set" | "submitted" | "marked", submission: {text, file, at} | null,
//   mark: {score, outOf, comment, byName, at} | null, readByStudent, readByTeacher }
import { db, esc, isoDate, prettyDate, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp, query, where } from "./eof-portal.js?v=8";
import { uploadFile, fileBlob, isDenied, reactButton } from "./eof-chat.js?v=7";
import { postReply } from "./eof-awards.js?v=6";

export const hwCol = sid => collection(db, "students", sid, "homework");

// ---------- Teacher feedback on a file the student sent in chat (like, mark, comment) ----------
// Saved as ONE feed item per file: students/{sid}/feed/file_<fileId>, type "comment", so the student gets
// the bell + email and sees it in "Messages from my teacher". Teachers may create (not edit) feed items,
// so a change replaces the item (delete + create).
const fbRef = (sid, fid) => doc(db, "students", sid, "feed", "file_" + fid);
const kindOf = f => isVid(f) ? "video" : /^image\//.test(f.type || "") ? "photo" : /^audio\//.test(f.type || "") ? "recording" : "file";
async function saveFileFeedback(s, f, fb, who) {
  const ref = fbRef(s.uid, f.id), kind = kindOf(f);
  const score = String(fb.mark?.score ?? "").trim(), outOf = String(fb.mark?.outOf ?? "").trim(), comment = String(fb.comment || "").trim();
  const body = [fb.reaction || "", score ? `Score: ${score}${outOf ? " / " + outOf : ""}` : "", comment].filter(Boolean).join("\n");
  const old = await getDoc(ref).catch(() => null);
  if (old && old.exists()) await deleteDoc(ref);
  if (!fb.reaction && !score && !comment) return null;   // everything cleared → no feedback item
  const data = { type: "comment", title: `Feedback on your ${kind}: ${f.name}`, body, points: 0, badge: null, unit: null, stop: null, ref: "file:" + f.id, replyTo: null,
    date: isoDate(), teacher: s.teacher || "", sid: s.uid, studentName: s.name || "", by: who.email || who.uid || "", byName: who.name || "", byRole: who.role || "teacher",
    at: serverTimestamp(), readByStudent: false, readByTeacher: true,
    fileId: f.id, fileName: f.name, reaction: fb.reaction || null, mark: score ? { score, outOf } : null, comment };
  await setDoc(ref, data);
  return data;
}
const reactBar = (cur, attr) => `<div class="hw-react">${reactButton(cur, attr)}</div>`;
const fbView = fb => !fb ? "" : `<div class="hw-mark hw-fb">${fb.reaction ? `<span class="hw-fb-rx">${fb.reaction}</span>` : ""}${fb.mark ? `<b>${esc(fb.mark.score)}${fb.mark.outOf ? " / " + esc(fb.mark.outOf) : ""}</b>` : ""}${fb.comment ? `<div class="hw-comment">${esc(fb.comment)}</div>` : ""}<div class="hint" style="margin:4px 0 0">${esc(fb.byName || "")}</div></div>`;
const ms = t => t?.toMillis ? t.toMillis() : 0;
const addDays = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); const x = new Date(Date.UTC(y, m - 1, d + n)); return x.toISOString().slice(0, 10); };
const sizeTxt = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

export async function listHomework(sid) {
  const q = await getDocs(hwCol(sid));
  return q.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.status === "marked") - (b.status === "marked") || String(b.due || "").localeCompare(String(a.due || "")) || ms(b.setAt) - ms(a.setAt));
}
export function hwState(h, today = isoDate()) {
  if (h.status === "marked") return { key: "marked", label: "Marked" };
  if (h.status === "submitted") return { key: "submitted", label: "Handed in" };
  if (h.due && h.due < today) return { key: "overdue", label: "Overdue" };
  return { key: "set", label: "To do" };
}
const chip = st => `<span class="hw-chip hw-${st.key}">${esc(st.label)}</span>`;
const isVid = f => /^video\//.test(f.type || "") || /\.(mp4|mov|m4v|webm)$/i.test(f.name || "");
const fileLink = f => !f ? "" : isVid(f)
  ? `<div class="hw-video"><button type="button" class="hw-file hw-play" data-hw-play='${esc(JSON.stringify(f))}'>▶ Watch video <small>${esc(sizeTxt(f.size || 0))}</small></button></div>`
  : `<button type="button" class="hw-file" data-hw-file='${esc(JSON.stringify(f))}'>📎 ${esc(f.name)} <small>${esc(sizeTxt(f.size || 0))}</small></button>`;
// Play a video right inside the card
async function playVideo(sid, btn) {
  const f = JSON.parse(btn.dataset.hwPlay), box = btn.parentElement;
  btn.disabled = true; btn.textContent = "Loading video…";
  try {
    const url = await fileBlob(sid, f);
    box.innerHTML = `<video class="hw-player" controls playsinline preload="metadata" src="${url}"></video><a class="hint hw-dl" href="${url}" download="${esc(f.name)}">Download (${esc(sizeTxt(f.size || 0))})</a>`;
    box.querySelector("video").play().catch(() => { });
  } catch (e) { console.warn(e); btn.disabled = false; btn.textContent = "▶ Watch video"; alert("Couldn't load the video. Please try again."); }
}
const markTxt = m => m ? `${m.score !== "" && m.score != null ? `<b>${esc(String(m.score))}${m.outOf ? " / " + esc(String(m.outOf)) : ""}</b>` : ""}${m.comment ? `<div class="hw-comment">${esc(m.comment)}</div>` : ""}` : "";

// Open a stored file (teacher's or student's) in a new tab / download
async function openFile(sid, btn) {
  const f = JSON.parse(btn.dataset.hwFile), label = btn.innerHTML;
  btn.disabled = true; btn.textContent = "Opening…";
  try { const url = await fileBlob(sid, f); const a = document.createElement("a"); a.href = url; a.download = f.name; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
  catch (e) { console.warn(e); alert("Couldn't open the file. Please try again."); }
  btn.disabled = false; btn.innerHTML = label;
}

// ======================= Staff: student record → Homework tab =======================
// mountStaffHomework(el, { s, me: {uid, role, name}, byName, notify(s, item) → Promise<bool>, toast, onChange })
export function mountStaffHomework(el, o) {
  const { s } = o;
  let rows = [], off = false, busy = false, sent = [];
  const today = isoDate();
  async function load() {
    try { rows = await listHomework(s.uid); off = false; }
    catch (e) { if (isDenied(e)) off = true; else console.warn(e); rows = []; }
    // Files the student sent in chat (photos, videos, documents) — homework often arrives this way
    try {
      const q = await getDocs(query(collection(db, "students", s.uid, "files"), where("thread", "==", "teacher")));
      sent = q.docs.map(d => ({ id: d.id, ...d.data() })).filter(f => f.byRole === "student" && f.complete !== false).sort((a, b) => ms(b.at) - ms(a.at));
      const fbs = await Promise.all(sent.map(f => getDoc(fbRef(s.uid, f.id)).then(d => d.exists() ? d.data() : null).catch(() => null)));
      sent.forEach((f, i) => { f.fb = fbs[i]; });
    } catch (e) { sent = []; }
    paint();
    // Opening the tab counts as seeing new hand-ins
    rows.filter(h => h.status === "submitted" && h.readByTeacher === false).forEach(h => updateDoc(doc(hwCol(s.uid), h.id), { readByTeacher: true }).catch(() => { }));
  }
  function paint() {
    if (off) { el.innerHTML = `<div class="soon"><b>Homework is being switched on.</b> It will work as soon as the new database rules are published.</div>`; return; }
    el.innerHTML = `
      <div class="sec-head"><h3 style="font-size:19px;margin:0">Homework</h3><button class="btn btn-primary btn-sm" type="button" data-hw-new>+ Set homework</button></div>
      <div class="ppanel hidden" id="hwForm">
        <div class="field"><label for="hwTitle">Title</label><input class="input" id="hwTitle" maxlength="100" placeholder="e.g. Past simple — Workbook page 34"></div>
        <div class="field"><label for="hwText">Instructions</label><textarea class="input" id="hwText" rows="3" maxlength="1500" placeholder="What should ${esc(s.name.split(" ")[0])} do?"></textarea></div>
        <div class="inline-form">
          <div class="field"><label for="hwDue">Due date</label><input class="input" id="hwDue" type="date" value="${addDays(today, 3)}"></div>
          <div class="field"><label for="hwFile">File <span class="hint" style="display:inline">(optional, max 15 MB; videos up to 3 min)</span></label><input class="input" id="hwFile" type="file"></div>
        </div>
        <div class="err" id="hwErr"></div>
        <div class="modal-actions"><button class="btn btn-ghost btn-sm" type="button" data-hw-cancel>Cancel</button><button class="btn btn-primary btn-sm" type="button" data-hw-save>Set &amp; notify</button></div>
      </div>
      <div class="hw-list">${rows.length ? rows.map(staffCard).join("") : `<p class="hint">No homework set yet. Set some and ${esc(s.name.split(" ")[0])} will see it in her portal and get an email.</p>`}</div>
      ${sent.length ? `<h3 style="font-size:17px;margin:22px 0 4px">Sent in chat</h3><p class="hint" style="margin:0 0 6px">Photos, videos and documents ${esc(s.name.split(" ")[0])} sent you in the chat, newest first.</p>
      <div class="hw-list">${sent.map(sentCard).join("")}</div>` : ""}`;
  }
  function sentCard(f) {
    const fb = f.fb;
    return `<div class="hw-card hw-chatfile" data-sent="${esc(f.id)}"><div class="hw-top"><b>${esc(f.name)}</b><span class="hint" style="margin:0">${esc(f.at?.toMillis ? new Date(f.at.toMillis()).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "")}</span></div>
      ${fileLink({ id: f.id, name: f.name, type: f.type, size: f.size })}
      ${reactBar(fb?.reaction, "data-sent-rx")}
      ${fb && (fb.mark || fb.comment) ? fbView({ ...fb, reaction: null }) : ""}
      <div class="hw-mark-form hidden">
        <div class="inline-form"><div class="field"><label>Score <span class="hint" style="display:inline">(optional)</span></label><input class="input" data-sent-score maxlength="6" value="${esc(fb?.mark?.score ?? "")}"></div>
        <div class="field"><label>Out of</label><input class="input" data-sent-outof maxlength="6" value="${esc(fb?.mark?.outOf ?? "10")}"></div></div>
        <div class="field"><label>Comment</label><textarea class="input" rows="2" maxlength="800" data-sent-comment placeholder="Lovely fluency! Watch “I have to” vs “I must”.">${esc(fb?.comment || "")}</textarea></div>
        <div class="modal-actions"><button class="btn btn-ghost btn-sm" type="button" data-sent-cancel>Cancel</button><button class="btn btn-primary btn-sm" type="button" data-sent-save>Save &amp; notify</button></div>
      </div>
      <div class="hw-actions"><button class="btn btn-ghost btn-sm" type="button" data-sent-mark>${fb && (fb.mark || fb.comment) ? "Change mark / comment" : "Mark / comment"}</button></div>
    </div>`;
  }
  async function saveSent(f, patch) {
    const cur = { reaction: f.fb?.reaction || null, mark: f.fb?.mark || null, comment: f.fb?.comment || "" };
    f.fb = await saveFileFeedback(s, f, { ...cur, ...patch }, { ...o.me, email: o.me.email });
    const box = el.querySelector(`[data-sent="${CSS.escape(f.id)}"]`); if (box) box.outerHTML = sentCard(f);
    o.onChange && o.onChange();
  }
  function staffCard(h) {
    const st = hwState(h, today), sub = h.submission;
    return `<div class="hw-card hw-${st.key}" data-hw="${esc(h.id)}">
      <div class="hw-top"><b>${esc(h.title)}</b>${chip(st)}</div>
      <div class="hw-meta">Due ${esc(prettyDate(h.due))} · set by ${esc(h.setByName || "")}</div>
      ${h.instructions ? `<div class="hw-text">${esc(h.instructions)}</div>` : ""}${fileLink(h.file)}
      ${sub ? `<div class="hw-sub"><div class="hw-sub-h">Handed in${sub.at?.toMillis ? " · " + esc(new Date(sub.at.toMillis()).toLocaleDateString("en-GB", { day: "numeric", month: "short" })) : ""}</div>${sub.text ? `<div class="hw-text">${esc(sub.text)}</div>` : ""}${fileLink(sub.file)}</div>` : ""}
      ${sub ? reactBar(h.reaction, "data-hw-rx") : ""}
      ${h.mark ? `<div class="hw-mark">${markTxt(h.mark)}</div>` : ""}
      <div class="hw-mark-form hidden">
        <div class="inline-form"><div class="field"><label>Score <span class="hint" style="display:inline">(optional)</span></label><input class="input" data-hw-score maxlength="6" value="${esc(h.mark?.score ?? "")}"></div>
        <div class="field"><label>Out of</label><input class="input" data-hw-outof maxlength="6" value="${esc(h.mark?.outOf ?? "10")}"></div></div>
        <div class="field"><label>Comment</label><textarea class="input" rows="2" maxlength="800" data-hw-comment placeholder="Well done! Watch the -ed endings.">${esc(h.mark?.comment || "")}</textarea></div>
        <div class="modal-actions"><button class="btn btn-ghost btn-sm" type="button" data-hw-mark-cancel>Cancel</button><button class="btn btn-primary btn-sm" type="button" data-hw-mark-save>Save mark &amp; notify</button></div>
      </div>
      <div class="hw-actions"><button class="btn btn-ghost btn-sm" type="button" data-hw-mark>${h.mark ? "Change mark" : "Mark"}</button><button class="linkbtn" type="button" data-hw-del style="color:var(--red-dark)">Delete</button></div>
    </div>`;
  }
  el.addEventListener("click", async e => {
    const f = e.target.closest("[data-hw-file]"); if (f) { openFile(s.uid, f); return; }
    const pv = e.target.closest("[data-hw-play]"); if (pv) { playVideo(s.uid, pv); return; }
    if (e.target.closest("[data-hw-new]")) { el.querySelector("#hwForm").classList.remove("hidden"); el.querySelector("#hwTitle").focus(); return; }
    if (e.target.closest("[data-hw-cancel]")) { el.querySelector("#hwForm").classList.add("hidden"); return; }
    if (e.target.closest("[data-hw-save]")) {
      if (busy) return;
      const title = el.querySelector("#hwTitle").value.trim(), instructions = el.querySelector("#hwText").value.trim(), due = el.querySelector("#hwDue").value || addDays(today, 3);
      const file = el.querySelector("#hwFile").files[0], err = el.querySelector("#hwErr");
      if (!title) { err.textContent = "Give the homework a title."; return; }
      busy = true; const btn = e.target.closest("[data-hw-save]"); btn.disabled = true; btn.textContent = file ? "Uploading…" : "Saving…";
      try {
        const up = file ? await uploadFile(s, "teacher", file, o.me, (i, n) => { btn.textContent = `Uploading… ${Math.round(i / n * 100)}%`; }, p => { btn.textContent = `Preparing video… ${p}%`; }) : null;
        await setDoc(doc(hwCol(s.uid)), { title, instructions, due, file: up, teacher: s.teacher || "", setBy: o.me.uid, setByName: o.byName, setAt: serverTimestamp(),
          status: "set", submission: null, mark: null, readByStudent: false, readByTeacher: true });
        await o.notify(s, { type: "comment", title: `New homework: ${title}`, body: `${instructions ? instructions + "\n" : ""}Due: ${prettyDate(due)}. Open My homework in your portal to hand it in.`, date: today });
        o.toast(`Homework set for ${s.name.split(" ")[0]}`); await load(); o.onChange && o.onChange();
      } catch (ex) { err.textContent = ex.code === "too-big" ? ex.message : isDenied(ex) ? "Homework isn't switched on yet (database rules)." : "Couldn't save. Please try again."; btn.disabled = false; btn.textContent = "Set & notify"; }
      busy = false; return;
    }
    const sc = e.target.closest("[data-sent]");
    if (sc) {
      const f = sent.find(x => x.id === sc.dataset.sent); if (!f) return;
      const rx = e.target.closest("[data-sent-rx]");
      try {
        if (rx) { const r = rx.dataset.sentRx || null; await saveSent(f, { reaction: r }); o.toast(f.fb?.reaction ? `${f.fb.reaction} sent to ${s.name.split(" ")[0]}` : "Reaction removed"); return; }
        if (e.target.closest("[data-sent-mark]")) { sc.querySelector(".hw-mark-form").classList.remove("hidden"); sc.querySelector("[data-sent-comment]").focus(); return; }
        if (e.target.closest("[data-sent-cancel]")) { sc.querySelector(".hw-mark-form").classList.add("hidden"); return; }
        if (e.target.closest("[data-sent-save]")) {
          const mark = { score: sc.querySelector("[data-sent-score]").value.trim(), outOf: sc.querySelector("[data-sent-outof]").value.trim() };
          const comment = sc.querySelector("[data-sent-comment]").value.trim();
          if (!mark.score && !comment && !f.fb?.reaction) { o.toast("Add a score or a comment.", "bad"); return; }
          await saveSent(f, { mark: mark.score ? mark : null, comment }); o.toast(`Feedback sent to ${s.name.split(" ")[0]}`); return;
        }
      } catch (ex) { console.warn(ex); o.toast(isDenied(ex) ? "You can't give feedback on this file." : "Couldn't save. Please try again.", "bad"); }
      return;
    }
    const card = e.target.closest("[data-hw]"); if (!card) return;
    const h = rows.find(x => x.id === card.dataset.hw); if (!h) return;
    const hrx = e.target.closest("[data-hw-rx]");
    if (hrx) {
      const next = hrx.dataset.hwRx || null;
      try { await updateDoc(doc(hwCol(s.uid), h.id), { reaction: next, reactionBy: o.byName, readByStudent: false }); h.reaction = next; card.querySelector(".hw-react").outerHTML = reactBar(next, "data-hw-rx"); o.toast(next ? `${next} sent to ${s.name.split(" ")[0]}` : "Reaction removed"); }
      catch (ex) { o.toast("Couldn't save. Please try again.", "bad"); }
      return;
    }
    if (e.target.closest("[data-hw-mark]")) { card.querySelector(".hw-mark-form").classList.remove("hidden"); return; }
    if (e.target.closest("[data-hw-mark-cancel]")) { card.querySelector(".hw-mark-form").classList.add("hidden"); return; }
    if (e.target.closest("[data-hw-mark-save]")) {
      const mark = { score: card.querySelector("[data-hw-score]").value.trim(), outOf: card.querySelector("[data-hw-outof]").value.trim(), comment: card.querySelector("[data-hw-comment]").value.trim(), byName: o.byName, at: serverTimestamp() };
      if (!mark.score && !mark.comment) { o.toast("Add a score or a comment.", "bad"); return; }
      try {
        await updateDoc(doc(hwCol(s.uid), h.id), { status: "marked", mark, readByStudent: false, readByTeacher: true });
        await o.notify(s, { type: "comment", title: `Homework marked: ${h.title}`, body: [mark.score ? `Score: ${mark.score}${mark.outOf ? " / " + mark.outOf : ""}` : "", mark.comment].filter(Boolean).join("\n"), date: today });
        o.toast("Mark saved"); await load(); o.onChange && o.onChange();
      } catch (ex) { console.warn(ex); o.toast("Couldn't save the mark. Please try again.", "bad"); }
      return;
    }
    if (e.target.closest("[data-hw-del]")) {
      if (!confirm(`Delete the homework “${h.title}”?`)) return;
      try { await deleteDoc(doc(hwCol(s.uid), h.id)); o.toast("Homework deleted"); await load(); o.onChange && o.onChange(); } catch (ex) { o.toast("Couldn't delete. Please try again.", "bad"); }
    }
  });
  load();
  return { reload: load };
}

// Homework handed in and waiting for marking, across students (for the staff Today page)
export async function toMark(students) {
  const out = [];
  await Promise.all(students.map(async s => {
    try { (await listHomework(s.uid)).filter(h => h.status === "submitted").forEach(h => out.push({ s, h })); } catch (e) { if (isDenied(e)) out.off = true; }
  }));
  return out.sort((a, b) => ms(a.h.submission?.at) - ms(b.h.submission?.at));
}

// ======================= Student: My homework =======================
// mountStudentHomework(el, card, { s (student record with uid, name, teacher), me: {uid, role:"student", name}, user, toast })
export function mountStudentHomework(el, card, o) {
  const { s } = o;
  let rows = [], sent = [];
  const today = isoDate();
  async function load() {
    try { rows = await listHomework(s.uid); } catch (e) { rows = []; }
    // Her own photos/videos/files sent to her teacher in chat, with the teacher's feedback under each
    try {
      const q = await getDocs(query(collection(db, "students", s.uid, "files"), where("thread", "==", "teacher")));
      sent = q.docs.map(d => ({ id: d.id, ...d.data() })).filter(f => f.byRole === "student" && f.complete !== false).sort((a, b) => ms(b.at) - ms(a.at)).slice(0, 10);
      const fbs = await Promise.all(sent.map(f => getDoc(fbRef(s.uid, f.id)).then(d => d.exists() ? d.data() : null).catch(() => null)));
      sent.forEach((f, i) => { f.fb = fbs[i]; });
    } catch (e) { sent = []; }
    card.classList.toggle("hidden", !rows.length && !sent.length);
    paint();
    rows.filter(h => h.readByStudent === false).forEach(h => updateDoc(doc(hwCol(s.uid), h.id), { readByStudent: true }).catch(() => { }));
  }
  function paint() {
    const open = rows.filter(h => h.status !== "marked").length;
    el.innerHTML = (open ? `<p class="hint" style="margin:0 0 10px">${open === 1 ? "You have 1 homework to do or check." : `You have ${open} homework tasks to do or check.`}</p>` : "") +
      `<div class="hw-list">${rows.map(studentCard).join("")}</div>` +
      (sent.length ? `<h3 style="font-size:17px;margin:22px 0 4px">Sent to my teacher in chat</h3><div class="hw-list">${sent.map(f => `<div class="hw-card hw-chatfile"><div class="hw-top"><b data-no-i18n>${esc(f.name)}</b><span class="hint" style="margin:0">${esc(f.at?.toMillis ? new Date(f.at.toMillis()).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "")}</span></div>${fileLink({ id: f.id, name: f.name, type: f.type, size: f.size })}${f.fb ? `<div class="hw-sub-h" style="margin-top:10px">Your teacher's feedback</div>${fbView(f.fb)}` : ""}</div>`).join("")}</div>` : "");
  }
  function studentCard(h) {
    const st = hwState(h, today), sub = h.submission, canEdit = h.status !== "marked";
    return `<div class="hw-card hw-${st.key}" data-hw="${esc(h.id)}">
      <div class="hw-top"><b data-no-i18n>${esc(h.title)}</b>${chip(st)}</div>
      <div class="hw-meta">Due ${esc(prettyDate(h.due))}</div>
      ${h.instructions ? `<div class="hw-text" data-no-i18n>${esc(h.instructions)}</div>` : ""}${fileLink(h.file)}
      ${h.reaction ? `<div class="hw-fb-line"><span class="hw-fb-rx">${h.reaction}</span> <span class="hint" style="margin:0">from ${esc(h.reactionBy || "your teacher")}</span></div>` : ""}
      ${h.mark ? `<div class="hw-mark"><div class="hw-sub-h">Your teacher's mark</div><div data-no-i18n>${markTxt(h.mark)}</div></div>` : ""}
      ${sub ? `<div class="hw-sub"><div class="hw-sub-h">What you handed in</div>${sub.text ? `<div class="hw-text" data-no-i18n>${esc(sub.text)}</div>` : ""}${fileLink(sub.file)}${canEdit ? `<div class="hint" style="margin:6px 0 0">You can change it until your teacher marks it.</div>` : ""}</div>` : ""}
      ${canEdit ? `<div class="hw-hand ${sub ? "hidden" : ""}">
        <textarea class="input" rows="3" maxlength="3000" data-hw-answer placeholder="Write your answer here, or paste a link (optional if you attach a file)">${esc(sub?.text || "")}</textarea>
        <div class="hw-hand-row"><label class="btn btn-ghost btn-sm hw-attach">📎 Attach a photo, video or file<input type="file" data-hw-upload accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.odt,.zip" hidden></label><span class="hint" data-hw-fname style="margin:0"></span><span style="flex:1"></span><button class="btn btn-primary btn-sm" type="button" data-hw-send>Hand in</button></div>
      </div>${sub ? `<button class="linkbtn" type="button" data-hw-edit>Change what I handed in</button>` : ""}` : ""}
    </div>`;
  }
  el.addEventListener("change", e => { const inp = e.target.closest("[data-hw-upload]"); if (inp) { const hn = inp.closest(".hw-card").querySelector("[data-hw-fname]"); hn.textContent = inp.files[0]?.name || ""; hn.style.color = ""; } });
  el.addEventListener("click", async e => {
    const f = e.target.closest("[data-hw-file]"); if (f) { openFile(s.uid, f); return; }
    const pv = e.target.closest("[data-hw-play]"); if (pv) { playVideo(s.uid, pv); return; }
    const cardEl = e.target.closest("[data-hw]"); if (!cardEl) return;
    const h = rows.find(x => x.id === cardEl.dataset.hw); if (!h) return;
    if (e.target.closest("[data-hw-edit]")) { cardEl.querySelector(".hw-hand").classList.remove("hidden"); e.target.closest("[data-hw-edit]").remove(); return; }
    if (e.target.closest("[data-hw-send]")) {
      const btn = e.target.closest("[data-hw-send]"), text = cardEl.querySelector("[data-hw-answer]").value.trim(), file = cardEl.querySelector("[data-hw-upload]").files[0];
      if (!text && !file && !h.submission?.file) { o.toast("Write your answer or attach a file first.", "bad"); return; }
      btn.disabled = true; btn.textContent = file ? "Uploading…" : "Sending…";
      try {
        const up = file ? await uploadFile(s, "teacher", file, o.me, (i, n) => { btn.textContent = `Uploading… ${Math.round(i / n * 100)}%`; }, p => { btn.textContent = `Preparing video… ${p}%`; const hint = cardEl.querySelector("[data-hw-fname]"); if (hint) hint.textContent = "Please keep this page open while your video is prepared."; }) : (h.submission?.file || null);
        await updateDoc(doc(hwCol(s.uid), h.id), { status: "submitted", submission: { text, file: up, at: serverTimestamp() }, readByTeacher: false, readByStudent: true });
        try { await postReply(s, { id: null, title: `Homework: ${h.title}` }, `I've handed in my homework: ${h.title}`, o.user); } catch (x) { console.warn(x); }
        o.toast("Your homework has been handed in. 👏"); await load();
      } catch (ex) { console.warn(ex); o.toast(ex.code === "too-big" ? ex.message : "Couldn't hand it in. Please try again.", "bad"); btn.disabled = false; btn.textContent = "Hand in"; const hint = cardEl.querySelector("[data-hw-fname]"); if (hint) { hint.textContent = ex.code === "too-big" ? ex.message : ""; hint.style.color = "var(--red-dark)"; } }
    }
  });
  load();
  return { reload: load };
}
