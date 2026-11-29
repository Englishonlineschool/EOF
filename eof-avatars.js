// EOF avatars — original illustrated profile pictures used until a real photo is uploaded.
// students/{sid}.gender = "female" | "male"; students/{sid}.avatar = "f1"…"f8" | "m1"…"m8" (chosen by the student or the admin)

const SKIN = { a: "#F6D3B3", b: "#E8B48C", c: "#C98B5E", d: "#8D5A3B" };
const BG = {
  navy: ["#24407F", "#16264D"], gold: ["#F5C35B", "#E3A94C"], coral: ["#FF8A75", "#E0392C"], teal: ["#4FC3B5", "#1E8C82"],
  violet: ["#A78BFA", "#6D4FD1"], sky: ["#7CC4FF", "#3A87D9"], mint: ["#8FE0B0", "#2FA76A"], rose: ["#F7A8C8", "#D9608F"]
};

// [id, label, background, skin, hair colour, style, shirt colour]
const LIST = [
  ["f1", "Long hair", "rose", "a", "#3B2416", "long", "#16264D"],
  ["f2", "Hijab", "teal", "b", "#16264D", "hijab", "#F5C35B"],
  ["f3", "Bun", "gold", "c", "#1E130C", "bun", "#E0392C"],
  ["f4", "Curly", "violet", "d", "#1A110B", "curly", "#16264D"],
  ["f5", "Bob", "sky", "a", "#C77A35", "bob", "#E0392C"],
  ["f6", "Ponytail", "mint", "b", "#5A3420", "ponytail", "#16264D"],
  ["f7", "Hijab (navy)", "gold", "a", "#E0392C", "hijab", "#16264D"],
  ["f8", "Braids", "coral", "d", "#140D08", "braids", "#F5C35B"],
  ["m1", "Short hair", "navy", "a", "#3B2416", "short", "#E3A94C"],
  ["m2", "Side part", "teal", "b", "#1E130C", "side", "#16264D"],
  ["m3", "Curly", "gold", "d", "#140D08", "mcurly", "#E0392C"],
  ["m4", "Beard", "sky", "c", "#2A1A10", "beard", "#16264D"],
  ["m5", "Spiky", "coral", "a", "#C77A35", "spiky", "#16264D"],
  ["m6", "Cap", "mint", "b", "#2A1A10", "cap", "#E0392C"],
  ["m7", "Wavy", "violet", "c", "#1E130C", "wavy", "#F5C35B"],
  ["m8", "Buzz cut", "rose", "d", "#140D08", "buzz", "#16264D"]
];
export const AVATARS = LIST.map(([id, label]) => ({ id, label, gender: id[0] === "f" ? "female" : "male" }));

function hair(style, h, skin) {
  switch (style) {
    case "long": return { back: `<path d="M30 58c0-22 13-36 30-36s30 14 30 36v34c-6 6-14 8-22 8H52c-8 0-16-2-22-8z" fill="${h}"/>`,
      front: `<path d="M36 56c2-17 12-27 24-27s22 10 24 27c-9-2-17-8-21-15-4 8-14 14-27 15z" fill="${h}"/>` };
    case "bob": return { back: `<path d="M32 60c0-22 12-36 28-36s28 14 28 36v14c0 4-3 6-6 6H38c-3 0-6-2-6-6z" fill="${h}"/>`,
      front: `<path d="M36 58c1-18 11-28 24-28s23 10 24 28c-4 0-8-1-11-3l-2-8c-6 6-17 10-35 11z" fill="${h}"/>` };
    case "bun": return { back: `<circle cx="60" cy="20" r="11" fill="${h}"/>`,
      front: `<path d="M37 55c1-17 10-27 23-27s22 10 23 27c-6-6-14-10-23-10s-17 4-23 10z" fill="${h}"/>` };
    case "ponytail": return { back: `<path d="M80 40c10 4 14 16 10 30-2 7-6 10-9 10 3-12 2-24-5-32z" fill="${h}"/>`,
      front: `<path d="M36 56c1-18 11-28 24-28s23 10 24 28c-8-1-16-6-20-13-5 7-15 12-28 13z" fill="${h}"/>` };
    case "curly": return { back: `<g fill="${h}">${[[34, 52], [38, 38], [48, 28], [60, 25], [72, 28], [82, 38], [86, 52], [86, 66], [34, 66], [40, 78], [80, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10"/>`).join("")}</g>`,
      front: `<g fill="${h}">${[[42, 40], [52, 34], [64, 33], [76, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8"/>`).join("")}</g>` };
    case "braids": return { back: `<g fill="${h}"><path d="M32 58c0-22 13-34 28-34s28 12 28 34v6H32z"/>${[0, 1, 2, 3].map(i => `<circle cx="34" cy="${70 + i * 8}" r="5"/><circle cx="86" cy="${70 + i * 8}" r="5"/>`).join("")}</g>`,
      front: `<path d="M37 55c2-16 11-26 23-26s21 10 23 26c-7-5-15-8-23-8s-16 3-23 8z" fill="${h}"/><path d="M60 29v18" stroke="${skin}" stroke-width="2" opacity=".35"/>` };
    case "hijab": return { back: `<path d="M26 62c0-26 15-42 34-42s34 16 34 42v30c0 8-8 12-16 12H42c-8 0-16-4-16-12z" fill="${h}"/>`,
      front: `<path d="M40 50c3-11 11-17 20-17s17 6 20 17c-6-4-13-6-20-6s-14 2-20 6z" fill="${h}" opacity=".55"/>`, frame: true };
    case "short": return { back: "", front: `<path d="M38 52c0-15 9-24 22-24s22 9 22 24c-3-5-8-8-14-9-5 3-13 5-30 9z" fill="${h}"/>` };
    case "side": return { back: "", front: `<path d="M37 54c-1-16 9-26 23-26 13 0 23 9 23 24-10-1-20-4-27-10-4 5-10 9-19 12z" fill="${h}"/>` };
    case "mcurly": return { back: "", front: `<g fill="${h}">${[[40, 46], [46, 36], [56, 31], [66, 31], [76, 36], [81, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8"/>`).join("")}</g>` };
    case "beard": return { back: "", front: `<path d="M39 52c0-15 9-23 21-23s21 8 21 23c-4-4-9-6-15-7-6 2-14 4-27 7z" fill="${h}"/>`,
      chin: `<path d="M42 66c2 14 9 21 18 21s16-7 18-21c-3 4-6 6-9 6-3-2-6-3-9-3s-6 1-9 3c-3 0-6-2-9-6z" fill="${h}"/>` };
    case "spiky": return { back: "", front: `<path d="M38 52l-1-14 7 5 2-12 7 8 5-12 5 12 7-8 2 12 7-5-1 14c-6-4-14-6-22-6s-16 2-21 6z" fill="${h}"/>` };
    case "cap": return { back: "", front: `<path d="M36 48c0-14 10-22 24-22s24 8 24 22z" fill="#16264D"/><path d="M60 48h34c0 4-4 6-8 6H60z" fill="#16264D"/><circle cx="60" cy="26" r="2.5" fill="#E3A94C"/><path d="M38 48h44" stroke="#E3A94C" stroke-width="2.5"/>` };
    case "wavy": return { back: "", front: `<path d="M37 54c-2-17 9-27 23-27s25 10 23 27c-3-3-6-4-9-4-2-4-6-6-9-6-3 3-8 4-12 4-4 0-8 2-10 6-2 0-4 0-6 0z" fill="${h}"/>` };
    case "buzz": return { back: "", front: `<path d="M38 50c1-13 10-21 22-21s21 8 22 21c-6-3-14-5-22-5s-16 2-22 5z" fill="${h}" opacity=".9"/>` };
  }
  return { back: "", front: "" };
}

export function avatarSvg(id) {
  const a = LIST.find(x => x[0] === id) || LIST[0];
  const [, , bg, sk, h, style, shirt] = a, skin = SKIN[sk], [g1, g2] = BG[bg], H = hair(style, h, skin), gid = "g" + id;
  const face = `<ellipse cx="60" cy="58" rx="20" ry="23" fill="${skin}"/>` +
    `<ellipse cx="40" cy="60" rx="3.5" ry="5" fill="${skin}"/><ellipse cx="80" cy="60" rx="3.5" ry="5" fill="${skin}"/>`;
  const eyes = `<circle cx="52" cy="58" r="2.6" fill="#1B1B2F"/><circle cx="68" cy="58" r="2.6" fill="#1B1B2F"/>` +
    `<circle cx="53" cy="57" r=".9" fill="#fff"/><circle cx="69" cy="57" r=".9" fill="#fff"/>` +
    `<path d="M48 52.5q4-2.5 8 0M64 52.5q4-2.5 8 0" stroke="#1B1B2F" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".6"/>`;
  const cheeks = `<circle cx="47" cy="66" r="3.2" fill="#FF7A7A" opacity=".25"/><circle cx="73" cy="66" r="3.2" fill="#FF7A7A" opacity=".25"/>`;
  const mouth = `<path d="M53 69q7 6 14 0" stroke="#8A3B2E" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const body = `<path d="M24 120c2-20 17-32 36-32s34 12 36 32z" fill="${H.frame ? h : shirt}"/>` +
    (H.frame ? `<path d="M44 92c4 6 10 9 16 9s12-3 16-9" fill="none" stroke="${shirt}" stroke-width="4" opacity=".6"/>` :
      `<path d="M50 89l10 10 10-10" fill="none" stroke="#fff" stroke-width="3" opacity=".85" stroke-linejoin="round"/>`) +
    `<rect x="53" y="76" width="14" height="14" rx="6" fill="${skin}"/>`;
  const hijabFace = H.frame ? `<path d="M37 60c0-15 10-26 23-26s23 11 23 26c0 16-10 28-23 28S37 76 37 60z" fill="none" stroke="${h}" stroke-width="5"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Avatar">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g1}"/><stop offset="1" stop-color="${g2}"/></linearGradient>
<clipPath id="c${gid}"><circle cx="60" cy="60" r="60"/></clipPath></defs>
<g clip-path="url(#c${gid})"><rect width="120" height="120" fill="url(#${gid})"/>
<circle cx="96" cy="22" r="10" fill="#fff" opacity=".12"/><circle cx="18" cy="96" r="16" fill="#fff" opacity=".08"/>
${H.back}${body}${face}${H.chin || ""}${cheeks}${eyes}${mouth}${H.front}${hijabFace}</g></svg>`;
}
export const avatarUrl = id => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(avatarSvg(id));
// The avatar to show when there is no photo: the chosen one, else the first of the student's gender, else none
export function avatarFor(s) {
  const ok = s?.avatar && LIST.some(x => x[0] === s.avatar), g = s?.gender;
  if (ok && (!g || s.avatar[0] === g[0])) return s.avatar;   // a chosen avatar of the other gender gives way to the gender default
  if (s?.gender === "female") return "f1";
  if (s?.gender === "male") return "m1";
  return null;
}
export const avatarsFor = gender => AVATARS.filter(a => !gender || a.gender === gender);

// JPEG version (for the PDF student card, which can't draw SVG)
export function avatarJpeg(id, size = 360) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, size, size); x.drawImage(img, 0, 0, size, size); resolve(c.toDataURL("image/jpeg", 0.9)); };
    img.onerror = () => resolve(null);
    img.src = avatarUrl(id);
  });
}

// Picker: a pop-up with Female / Male tabs and the avatars. onPick({gender, avatar}) may return a promise.
export function openAvatarPicker({ gender, current, onPick, title = "Choose your avatar" }) {
  document.querySelector(".av-modal")?.remove();
  let g = gender || (current ? (current[0] === "m" ? "male" : "female") : "female"), sel = current || null;
  const m = document.createElement("div"); m.className = "av-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  const draw = () => {
    m.innerHTML = `<div class="av-box"><button class="modal-x av-x" type="button" aria-label="Close">&times;</button>
      <h3>${title}</h3>
      <div class="av-gender" role="radiogroup" aria-label="Gender">
        <button type="button" data-g="female" class="${g === "female" ? "on" : ""}" role="radio" aria-checked="${g === "female"}">Female</button>
        <button type="button" data-g="male" class="${g === "male" ? "on" : ""}" role="radio" aria-checked="${g === "male"}">Male</button></div>
      <div class="av-grid">${avatarsFor(g).map(a => `<button type="button" class="av-opt${a.id === sel ? " on" : ""}" data-av="${a.id}" title="${a.label}" aria-label="${a.label}"><img src="${avatarUrl(a.id)}" alt=""></button>`).join("")}</div>
      <div class="av-foot"><button class="btn btn-primary" type="button" id="avSave"${sel && sel[0] === g[0] ? "" : " disabled"}>Save</button></div></div>`;
  };
  draw(); document.body.appendChild(m);
  const close = () => m.remove();
  m.addEventListener("click", async e => {
    if (e.target === m || e.target.closest(".av-x")) return close();
    const gb = e.target.closest("[data-g]"); if (gb) { g = gb.dataset.g; draw(); return; }
    const ob = e.target.closest("[data-av]"); if (ob) { sel = ob.dataset.av; draw(); return; }
    if (e.target.closest("#avSave")) {
      const b = e.target.closest("#avSave"); b.disabled = true; b.textContent = "Saving…";
      try { await onPick({ gender: g, avatar: sel }); close(); } catch (ex) { b.disabled = false; b.textContent = "Save"; }
    }
  });
  document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
}
