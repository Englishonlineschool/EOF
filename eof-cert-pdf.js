// English Online Forum — certificate PDF (A4 landscape, built in the browser with jsPDF).
// Signed "Mashel Auma, Director" with the EOF wet stamp. Used by the staff area (issue + download)
// and the student page (My certificates → Download).
//
// A certificate is saved as a feed item on the student (type "milestone") with:
//   cert: { no, kind: "level" | "passport" | "school", course, level, line, note, date }

const NAVY = [22, 38, 77], RED = [224, 57, 44], TEXT = [35, 43, 61], GREY = [110, 117, 135], GOLD = [196, 150, 64];
export const LEVEL_NAMES = { "Pre-A1": "Starter", A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper-Intermediate", C1: "Advanced", C2: "Proficient" };

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = src; s.async = true;
    s.onload = () => window.jspdf ? res() : rej(new Error("jsPDF missing"));
    s.onerror = () => rej(new Error("load failed: " + src));
    document.head.appendChild(s);
  });
}
let libP = null;
function lib() {
  if (window.jspdf) return Promise.resolve();
  return libP ||= loadScript("https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js")
    .catch(() => loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"))
    .catch(e => { libP = null; throw e; });
}
const FONT_URL = "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/poppins/";
let fontP = null;
function toB64(buf) { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function fonts() {
  return fontP ||= Promise.all(["Regular", "Medium", "SemiBold"].map(w =>
    fetch(FONT_URL + "Poppins-" + w + ".ttf").then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(toB64)))
    .then(([r, m, b]) => ({ r, m, b })).catch(() => null);
}
function img(src, size) {
  return new Promise(resolve => {
    const im = new Image();
    im.onload = () => { try { const w = size || im.naturalWidth, h = size ? size * im.naturalHeight / im.naturalWidth : im.naturalHeight; const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(im, 0, 0, w, h); resolve({ data: c.toDataURL("image/png"), ratio: w / h }); } catch { resolve(null); } };
    im.onerror = () => resolve(null);
    im.src = src;
  });
}
// Serif text (Fraunces, the site's heading font) drawn by the browser so every alphabet works.
async function serif(text, { px = 150, weight = 600, color = "rgb(22,38,77)", italic = false } = {}) {
  try { await document.fonts.load(`${italic ? "italic " : ""}${weight} ${px}px Fraunces`); } catch { }
  const c = document.createElement("canvas"), ctx = c.getContext("2d");
  const font = `${italic ? "italic " : ""}${weight} ${px}px Fraunces, Georgia, 'Times New Roman', serif`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + px * 0.3, h = Math.round(px * 1.4);
  c.width = w; c.height = h;
  ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = "alphabetic"; ctx.fillText(text, px * 0.15, px * 1.06);
  return { data: c.toDataURL("image/png"), ratio: w / h };
}

export function newCertNo(date) { return "EOF-C-" + String(date || "").slice(0, 4) + "-" + Math.random().toString(36).slice(2, 7).toUpperCase(); }

// Default wording for each kind of certificate
export function certLine(cert) {
  if (cert.line) return cert.line;
  if (cert.kind === "passport") return "has successfully completed the Passport to English course";
  if (cert.kind === "school") return "has successfully completed the English Ahead course units";
  return "has successfully completed the level";
}
export function certCourse(cert) {
  const lv = cert.level ? `${cert.level}${LEVEL_NAMES[cert.level] ? " " + LEVEL_NAMES[cert.level] : ""}` : "";
  return [cert.course, lv].filter(Boolean).join(" — ");
}
export const certTitle = cert => "Certificate — " + (certCourse(cert) || "English Online Forum");

function prettyLong(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
const safeFile = s => String(s || "Student").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/İ/g, "I").replace(/[^A-Za-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 40) || "Student";

export async function downloadCertificate(studentName, cert) {
  const [, F, logo, sig, stamp, title, name] = await Promise.all([
    lib(), fonts(), img("/assets/img/eof-logo.png"), img("/assets/img/cert-signature.png"), img("/assets/img/cert-stamp.png"),
    serif("Certificate of Achievement", { px: 120, weight: 700 }), serif(studentName || "Student", { px: 160, weight: 600 })
  ]);
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape", compress: true });
  const W = 297, H = 210, CX = W / 2;
  let R = "helvetica", M = "helvetica", B = "helvetica";
  if (F) {
    doc.addFileToVFS("P-R.ttf", F.r); doc.addFont("P-R.ttf", "PoppinsR", "normal");
    doc.addFileToVFS("P-M.ttf", F.m); doc.addFont("P-M.ttf", "PoppinsM", "normal");
    doc.addFileToVFS("P-B.ttf", F.b); doc.addFont("P-B.ttf", "PoppinsB", "normal");
    R = "PoppinsR"; M = "PoppinsM"; B = "PoppinsB";
  }
  const font = (f, size, color = TEXT) => { doc.setFont(f, F ? "normal" : (f === B ? "bold" : "normal")); doc.setFontSize(size); doc.setTextColor(...color); };
  const centered = (t, y) => doc.text(t, CX, y, { align: "center" });

  // Background and frame
  doc.setFillColor(251, 250, 246); doc.rect(0, 0, W, H, "F");
  doc.setFillColor(...NAVY); doc.rect(0, 0, W, 9, "F"); doc.rect(0, H - 9, W, 9, "F");
  doc.setFillColor(...RED); doc.rect(0, 9, W, 1.4, "F"); doc.rect(0, H - 10.4, W, 1.4, "F");
  doc.setDrawColor(...GOLD); doc.setLineWidth(0.6); doc.rect(12, 16, W - 24, H - 32);
  doc.setLineWidth(0.25); doc.rect(14, 18, W - 28, H - 36);

  // Logo + school name
  if (logo) doc.addImage(logo.data, "PNG", CX - 13, 23, 26, 26);
  font(M, 10.5, NAVY); centered("E N G L I S H   O N L I N E   F O R U M", 56);

  // Title
  const tw = 150, th = tw / title.ratio; doc.addImage(title.data, "PNG", CX - tw / 2, 60, tw, th);
  font(R, 12, GREY); centered("This is to certify that", 60 + th + 9);

  // Name (scaled to fit) with a gold rule underneath
  let nh = 21, nw = nh * name.ratio; if (nw > 210) { nw = 210; nh = nw / name.ratio; }
  const ny = 60 + th + 12;
  doc.addImage(name.data, "PNG", CX - nw / 2, ny, nw, nh);
  doc.setDrawColor(...GOLD); doc.setLineWidth(0.5); doc.line(CX - 75, ny + nh + 1.5, CX + 75, ny + nh + 1.5);

  // What was achieved
  let y = ny + nh + 10;
  font(R, 12.5, TEXT); centered(certLine(cert), y);
  const course = certCourse(cert);
  if (course) { y += 9; font(B, 16, NAVY); centered(course, y); }
  if (cert.note) { y += 8; font(R, 10.5, GREY); doc.splitTextToSize(cert.note, 190).slice(0, 2).forEach((l, i) => centered(l, y + i * 5)); }

  // Footer: date + number (left) · slogan (centre) · signature + stamp (right)
  const fy = H - 38;
  font(R, 9, GREY); doc.text("Date of issue", 32, fy); doc.text("Certificate no.", 32, fy + 11);
  font(M, 11, NAVY); doc.text(prettyLong(cert.date), 32, fy + 5.2); doc.text(String(cert.no || ""), 32, fy + 16.2);

  font(M, 11, RED); centered("Language is Freedom", fy + 10);
  font(R, 8.5, GREY); centered("www.englishonlineforum.com", fy + 15);

  const sx = W - 92;
  if (stamp) doc.addImage(stamp.data, "PNG", sx + 30, fy - 18, 32, 32);
  if (sig) { const sw = 42, sh = sw / sig.ratio; doc.addImage(sig.data, "PNG", sx + 4, fy - sh + 7, sw, sh); }
  doc.setDrawColor(...NAVY); doc.setLineWidth(0.35); doc.line(sx, fy + 8, sx + 62, fy + 8);
  font(B, 10.5, NAVY); doc.text("Mashel Auma", sx, fy + 13.5);
  font(R, 9, GREY); doc.text("Director, English Online Forum", sx, fy + 18.5);

  doc.setProperties({ title: certTitle(cert) + " — " + (studentName || ""), author: "English Online Forum", creator: "www.englishonlineforum.com" });
  doc.save(`EOF-Certificate-${safeFile(studentName)}-${String(cert.level || cert.kind || "").replace(/[^A-Za-z0-9-]/g, "")}.pdf`);
}
