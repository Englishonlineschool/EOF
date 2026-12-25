// Admin only: listen to sample voices for the listening tests and note which ones to use.
// Choices stay in this browser; "Copy my feedback" puts them on the clipboard.
const V = "eof-audio/samples/";
const GROUPS = [   // only recordings that still need an answer, then the approved voices. Rejected: Lewis, Michael, Adam (never use)
  ["Planning a weekend trip: choose one", "General English demo, B1. Same words, spoken in a more natural way. Approve the version you prefer.", [["v4-dlB1-a", "Version A", "George and Emma"], ["v4-dlB1-b", "Version B", "Daniel and Helen"]]],
  ["New C2 recording", "For the new General English test, which is not live yet.", [["v4-lC2", "A radio essay: judging a prize", "General English, C2: George"]]],
  ["Approved voices", "You can still change your mind.", [["female-emma", "Emma", "Woman, British"], ["female-alice", "Alice", "Woman, British"], ["female-lily", "Lily", "Woman, British"], ["female-heart", "Helen", "Woman, American"], ["male-george", "George", "Man, British"], ["male-puck", "Daniel", "Man, American"], ["girl-1", "Maya", "Girl, American"], ["girl-2", "Sophie", "Girl, British"], ["boy-3", "Leo", "Boy, American"], ["boy-4", "Max", "Boy, British"], ["teen-girl-1", "Zoe", "Teenage girl, American"], ["teen-girl-2", "Chloe", "Teenage girl, British"], ["teen-girl-3", "Ruby", "Teenage girl, American"], ["teen-boy-1", "Ethan", "Teenage boy, American"], ["teen-boy-2", "Oliver", "Teenage boy, British"], ["teen-boy-3", "Ryan", "Teenage boy, American"], ["children-dialogue-2", "Maya and Leo", "Children talking"], ["teen-dialogue", "Zoe and Ethan", "Teenagers talking"]]]
];
const KEY = "eofVoiceFeedback";
let fb = {}; try { fb = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(fb)); } catch (e) { } };
const CSS = `.vs-group{margin-bottom:22px}.vs-group h2{margin-bottom:2px}.vs-row{display:grid;grid-template-columns:150px minmax(200px,1fr) auto;gap:10px 18px;align-items:center;padding:14px 0;border-top:1px solid var(--line)}
.vs-row audio{width:100%;height:40px}.vs-row b{display:block;color:var(--accent)}.vs-row small{color:#5d6479}.vs-pick{display:flex;gap:8px}.vs-pick button{min-height:40px}.vs-pick button[aria-pressed=true]{background:var(--accent);color:#fff;border-color:var(--accent)}
.vs-row .input{grid-column:2/-1}@media(max-width:720px){.vs-row{grid-template-columns:minmax(0,1fr)}.vs-row .input{grid-column:auto}}`;

export function renderVoices(host) {
  if (host.dataset.ready) return; host.dataset.ready = "1";
  host.innerHTML = `<style>${CSS}</style><p class="hint" style="margin:0 0 16px">Listen to each voice, choose <b>Approve</b> or <b>Don't use</b>, and add a note if you like. When you finish, tell Claude to check, or press <b>Copy my feedback</b> and paste it.</p>` +
    GROUPS.map(([title, note, list]) => `<div class="card vs-group"><h2>${title}</h2><p class="hint">${note}</p>${list.map(([id, name, accent]) => `<div class="vs-row" data-id="${id}" data-name="${name}"><div><b>${name}</b><small>${accent}</small></div>
      <audio controls preload="none" src="${V}${id}.mp3" aria-label="${name}"></audio>
      <div class="vs-pick"><button type="button" class="btn btn-ghost btn-sm" data-v="Approve">Approve</button><button type="button" class="btn btn-ghost btn-sm" data-v="Don't use">Don't use</button></div>
      <input class="input" type="text" placeholder="Your note, e.g. too fast" aria-label="Note about ${name}"></div>`).join("")}</div>`).join("") +
    `<button type="button" class="btn btn-primary" id="vsCopy">Copy my feedback</button> <span class="hint" id="vsMsg" role="status"></span><textarea class="input hidden" id="vsText" rows="8" readonly style="margin-top:12px"></textarea>`;
  host.querySelectorAll(".vs-row").forEach(row => {
    const id = row.dataset.id, s = fb[id] ||= {}, note = row.querySelector("input"), btns = [...row.querySelectorAll("button")];
    const paint = () => btns.forEach(b => b.setAttribute("aria-pressed", String(s.v === b.dataset.v)));
    note.value = s.note || ""; paint();
    btns.forEach(b => b.addEventListener("click", () => { s.v = s.v === b.dataset.v ? "" : b.dataset.v; paint(); keep(); }));
    note.addEventListener("input", () => { s.note = note.value; keep(); });
  });
  const audios = [...host.querySelectorAll("audio")];
  audios.forEach(a => a.addEventListener("play", () => audios.forEach(b => { if (b !== a) b.pause(); })));   // one at a time
  host.querySelector("#vsCopy").addEventListener("click", async () => {
    const text = "Voice feedback\n" + GROUPS.map(([t, , l]) => t + ":\n" + l.map(([id, n, a]) => `- ${n} (${a}): ${fb[id].v || "no choice yet"}${fb[id].note ? " – " + fb[id].note : ""}`).join("\n")).join("\n");
    const box = host.querySelector("#vsText"), msg = host.querySelector("#vsMsg");
    try { await navigator.clipboard.writeText(text); msg.textContent = "Copied. Paste it to Claude."; }
    catch (e) { box.value = text; box.classList.remove("hidden"); box.select(); msg.textContent = "Select the text below and copy it."; }
  });
}
// Leaving the tab stops the sound.
export const stopVoices = host => host.querySelectorAll("audio").forEach(a => a.pause());
