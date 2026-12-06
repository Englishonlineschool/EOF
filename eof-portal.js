// Shared code for the EOF student portal (login, student account, admin).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, createUserWithEmailAndPassword, setPersistence,
  browserLocalPersistence, inMemoryPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, collection, query,
  orderBy, runTransaction, serverTimestamp, Timestamp, deleteDoc, where, limit, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./eof-firebase-config.js";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});

export {
  onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  doc, getDoc, getDocs, setDoc, updateDoc, collection, query, orderBy,
  serverTimestamp, Timestamp, deleteDoc, where, limit, onSnapshot
};

// Teachers who have left EOF: never shown anywhere in the portals, whatever old records still say
export const REMOVED_TEACHERS = ["lorraine"];
export const isRemovedTeacher = n => { const k = String(n || "").toLowerCase(); return !!k && REMOVED_TEACHERS.some(r => new RegExp("\\b" + r + "\\b").test(k)); };
export const LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const DAY_NAMES = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };

export const configReady = !String(firebaseConfig.apiKey).startsWith("REPLACE");

export async function isAdmin(user) {
  if (!user) return false;
  try { return (await getDoc(doc(db, "admins", user.uid))).exists(); }
  catch { return false; }
}

// Wait for the first auth state, then resolve with the user (or null).
export function currentUser() {
  return new Promise(resolve => {
    const stop = onAuthStateChanged(auth, u => { stop(); resolve(u); });
  });
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// "2026-10-07" in the viewer's local time.
export function isoDate(d = new Date()) {
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function prettyDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function dayKey(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return DAYS[(new Date(y, m - 1, d).getDay() + 6) % 7];
}

export function schedule(s) {
  const ds = s.lessonDays || [];
  if (!ds.length) return "Not set yet";
  const sl = s.lessonSlots;
  if (sl && ds.some(d => sl[d]?.time)) {
    const place = x => x?.city || x?.country || s.city || s.country || "";
    const places = [...new Set(ds.map(d => place(sl[d])).filter(Boolean))];
    return ds.map(d => `${DAY_NAMES[d] || d}${sl[d]?.time ? " " + sl[d].time : ""}${sl[d]?.lessons == 2 ? " double" : ""}${places.length > 1 && place(sl[d]) ? " (" + place(sl[d]) + ")" : ""}`).join(", ") + (places.length === 1 ? ` · ${places[0]} time` : "");
  }
  const days = ds.map(d => DAY_NAMES[d] || d).join(", ");
  return s.lessonTime ? `${days} · ${s.lessonTime}` : days;
}

export function friendlyError(e) {
  const code = (e && e.code) || "";
  const map = {
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/user-not-found": "Email or password is incorrect.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
    "auth/email-already-in-use": "A student account with this email already exists.",
    "auth/network-request-failed": "No connection. Please check your internet and try again.",
    "permission-denied": "You don't have permission to do that."
  };
  return map[code] || (e && e.message) || "Something went wrong. Please try again.";
}

// Admin only: create a student login without signing the admin out.
// A temporary random password is set and never shown; the student receives an
// email to choose their own password.
export async function createStudentLogin(email) {
  const helper = initializeApp(firebaseConfig, "student-creator-" + Date.now());
  const helperAuth = getAuth(helper);
  await setPersistence(helperAuth, inMemoryPersistence);
  const tmp = crypto.getRandomValues(new Uint32Array(4)).join("-") + "Aa!";
  const cred = await createUserWithEmailAndPassword(helperAuth, email, tmp);
  const uid = cred.user.uid;
  await signOut(helperAuth);
  await sendPasswordResetEmail(auth, email);
  return uid;
}

// Next student number, e.g. EOF-26-0001 (two-digit registration year + running number).
export async function nextStudentNumber(regIso) {
  const yy = (regIso || isoDate()).slice(2, 4);
  const ref = doc(db, "counters", "students");
  const n = await runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    const next = (snap.exists() ? snap.data().next : 1) || 1;
    tx.set(ref, { next: next + 1 }, { merge: true });
    return next;
  });
  return `EOF-${yy}-${String(n).padStart(4, "0")}`;
}

// ---------- Results (tests and exams) ----------
export const RESULT_TYPES = ["Placement test", "Progress test", "Progress Check", "Unit Test", "Mid-Course Test", "Mid-term exam", "Final exam", "Mock IELTS", "Speaking assessment", "Other"];
export const SKILLS = [
  ["reading", "Reading"], ["listening", "Listening"], ["writing", "Writing"],
  ["speaking", "Speaking"], ["uoe", "Grammar & Vocabulary"]
];
export const SKILL_LABEL = Object.fromEntries(SKILLS);

// Score as text: 82% · Band 6.5 · 41/50
export function fmtScore(r, v = r?.overall) {
  if (v === null || v === undefined || v === "") return "—";
  if (r.scale === "band") return `Band ${Number(v).toFixed(1).replace(/\.0$/, "")}`;
  if (r.scale === "points") return `${v}/${r.max || 100}`;
  return `${v}%`;
}
// Score as 0–100 (for bars and charts)
export function pctOf(r, v = r?.overall) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (r.scale === "band") return Math.round(n / 9 * 100);
  if (r.scale === "points") return Math.round(n / (r.max || 100) * 100);
  return Math.round(n);
}
export function resultTitle(r) { return r.title ? `${r.type} · ${r.title}` : r.type; }
export function resultSummary(r) {
  if (!r) return "";
  return [r.type, r.overall != null && r.overall !== "" ? fmtScore(r) : "", r.level].filter(Boolean).join(" · ");
}
// Level history, oldest first. Students without one start at their registration level.
export function levelHistory(s) {
  return (s.levelHistory && s.levelHistory.length) ? s.levelHistory : (s.level ? [{ level: s.level, date: s.registeredOn || "" }] : []);
}
export function monthYear(iso) {
  if (!iso) return "";
  const [y, m] = iso.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

export function toast(msg, kind = "ok") {
  let t = document.getElementById("portalToast");
  if (!t) { t = document.createElement("div"); t.id = "portalToast"; document.body.appendChild(t); }
  t.className = "portal-toast show " + kind;
  t.textContent = msg;
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3200);
}
