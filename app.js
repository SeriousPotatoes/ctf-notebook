"use strict";
const $ = id => document.getElementById(id);
const KEY = "ctf-notebook-v1";
const TYPES = { crypto: "Crypto", web: "Web", forensics: "Forensics", reversing: "Reversing", pwn: "Binary exploitation", osint: "OSINT", general: "General skills", other: "Other" };
const STATUS = { working: "Working", stuck: "Stuck", aside: "Set aside", solved: "Solved" };
const EVENTS = { practice: "No, it's practice", allowed: "Yes, and the rules clearly allow AI", live: "Yes, and AI isn't allowed or I'm not sure" };
const KINDS = { no: "Didn't work", yes: "Worked", hint: "Hint" };
const ICONS = { no: "M4 4 16 16M16 4 4 16", yes: "M3 11 8 16 17 4", hint: "M10 3v9M10 17v.1" };
const LIMIT = { title: 120, site: 80, text: 20000, stuck: 2000, why: 4000, clue: 4000 };

/* ---------- what a challenge looks like; everything loaded or imported passes through here ---------- */
const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
const pick = (v, map, or) => typeof v === "string" && Object.hasOwn(map, v) ? v : or;
const time = v => Number.isFinite(v) && v > 0 && v < 8.64e15 ? v : Date.now();
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join("");
function clean(c) {
  if (!c || typeof c !== "object") return null;
  const out = { id: typeof c.id === "string" && /^[a-z0-9]{4,24}$/.test(c.id) ? c.id : newId(), made: time(c.made), edited: time(c.edited),
    type: pick(c.type, TYPES, "other"), status: pick(c.status, STATUS, "working"), event: pick(c.event, EVENTS, "practice") };
  for (const [k, n] of Object.entries(LIMIT)) out[k] = str(c[k], n);
  out.log = (Array.isArray(c.log) ? c.log : []).slice(0, 500).filter(e => e && typeof e === "object").map(e => ({ kind: pick(e.kind, KINDS, "no"), text: str(e.text, 2000), at: time(e.at) })).filter(e => e.text.trim());
  return out;
}
const cleanAll = list => { const seen = new Set(); return (Array.isArray(list) ? list : []).slice(0, 5000).map(clean).filter(c => c && !seen.has(c.id) && seen.add(c.id)); };

/* ---------- saving ---------- */
let book = [], damaged = false;
const say = msg => { $("problem").textContent = msg; $("problem").hidden = !msg; };
function read() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { say("This browser is blocking storage, so your notes will be lost when you close this page. Save a backup before you leave."); return; }
  if (!raw) { book = []; return; }
  try { book = cleanAll(JSON.parse(raw).challenges); damaged = false; }
  catch { damaged = true; say("Your saved notes couldn't be read. Nothing has been erased. Open a backup to replace them."); }
}
function write() {
  if (damaged) return;
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, challenges: book })); say(""); }
  catch { say("Your last change couldn't be saved in this browser. Save a backup now so you don't lose it."); }
}
const current = () => book.find(c => c.id === location.hash.slice(1));

/* ---------- drawing the page ---------- */
const NS = "http://www.w3.org/2000/svg";
const svg = (box, d) => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.append(p); return s; };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const count = (n, one, many = one + "s") => n + " " + (n === 1 ? one : many);
function tallyMarks(n) {
  const marks = [];
  for (let left = n; left > 0; left -= 5) { const k = Math.min(left, 5); let d = ""; for (let i = 0; i < Math.min(k, 4); i++) d += `M${4 + i * 7} 3v18`; if (k === 5) d += "M1 18 29 6"; marks.push(svg(`0 0 ${k === 5 ? 30 : k * 7 + 1} 24`, d)); }
  return marks;
}
function drawTally() {
  const box = $("tally"); box.replaceChildren();
  for (const [k, label] of Object.entries(TYPES)) {
    const n = book.filter(c => c.type === k && c.status === "solved").length; if (!n) continue;
    const row = el("div"), dd = el("dd"); dd.append(...tallyMarks(n), el("span", n + " solved", "sr")); row.append(el("dt", label), dd); box.append(row);
  }
  box.hidden = !box.children.length;
}
function drawList() {
  const q = $("search").value.trim().toLowerCase(), show = $("show").value, open = current();
  const hits = book.filter(c => (!show || c.status === show || c.type === show) && (!q || [c.title, c.site, c.text, ...c.log.map(e => e.text)].join("\n").toLowerCase().includes(q))).sort((a, b) => b.edited - a.edited);
  $("list").replaceChildren(...hits.map(c => {
    const li = el("li"), a = el("a"), hints = c.log.filter(e => e.kind === "hint").length;
    a.href = "#" + c.id; if (c === open) a.setAttribute("aria-current", "page");
    a.append(el("b", c.title.trim() || "Untitled"), el("small", [TYPES[c.type], STATUS[c.status], hints ? count(hints, "hint") : ""].filter(Boolean).join(", ")));
    li.append(a); return li;
  }));
  $("none").hidden = hits.length > 0;
  $("none").textContent = book.length ? "Nothing matches that." : "Nothing here yet. Add the challenge you're working on, and keep track of what you try.";
  document.querySelector(".find").hidden = !book.length; $("save").hidden = !book.length;
}
function drawLog(c) {
  $("log").replaceChildren(...c.log.map((e, i) => {
    const li = el("li", undefined, e.kind), p = el("p"), b = el("button", "Remove"); b.type = "button";
    p.append(el("span", KINDS[e.kind] + ": ", "sr"), e.text); b.setAttribute("aria-label", "Remove note: " + e.text.slice(0, 60));
    b.onclick = () => {
      /* look it up again: another tab may have reloaded the notes since this was drawn */
      const now = book.find(x => x.id === c.id), at = now ? now.log.findIndex(x => x.at === e.at && x.text === e.text) : -1; if (at < 0) return draw();
      now.log.splice(at, 1); touch(now); drawLog(now);
      toast("Note removed.", () => { const back = book.find(x => x.id === c.id); if (!back) return; back.log.splice(at, 0, e); touch(back); if (current() === back) drawLog(back); });
    };
    li.append(svg("0 0 20 20", ICONS[e.kind]), p, b); return li;
  }));
}
function drawExtras(c) {
  const live = c.event === "live";
  $("after").hidden = c.status !== "solved"; $("ask").disabled = live; $("ask").hidden = c.status === "solved";
  $("asknote").hidden = !live || c.status === "solved"; $("asknote").textContent = "Many competitions ban AI, even for hints. Check the rules first. You can keep taking notes here.";
}
const inputs = () => [...$("form").elements, ...$("more").elements].filter(e => e.name);
function draw() {
  const c = current(); if (!c && location.hash.length > 1) history.replaceState(null, "", location.pathname + location.search);
  document.querySelector("main").className = c ? "open" : "alone"; $("page").hidden = !c;
  if (c) { for (const i of inputs()) i.value = c[i.name]; $("note").value = ""; drawLog(c); drawExtras(c); }
  document.title = (c ? (c.title.trim() || "Untitled") + " | " : "") + "CTF Notebook"; drawTally(); drawList();
}
function touch(c) { c.edited = Date.now(); write(); drawTally(); drawList(); }
let undo = null, toastTimer;
function toast(msg, back) {
  clearTimeout(toastTimer); undo = back || null; const t = $("toast"); t.firstElementChild.textContent = msg; t.lastElementChild.hidden = !back; t.hidden = false;
  toastTimer = setTimeout(() => { t.hidden = true; undo = null; }, back ? 8000 : 3000);
}
$("toast").lastElementChild.onclick = () => { const f = undo; undo = null; $("toast").hidden = true; if (f) f(); };

/* ---------- text you can copy ---------- */
const bullets = (list, f) => list.map(e => "- " + f(e).trim().replace(/\n+/g, "\n  ")).join("\n");
function forCoach(c) {
  const tried = c.log.filter(e => e.kind !== "hint"), hints = c.log.filter(e => e.kind === "hint");
  const parts = [`CTF challenge: ${c.title.trim() || "Untitled"} (${[c.site.trim(), TYPES[c.type]].filter(Boolean).join(", ")})`,
    c.event === "allowed" ? "This is a live competition, and its rules clearly allow AI." : "This is a practice challenge, not a live competition."];
  if (c.text.trim()) parts.push("The challenge:\n" + c.text.trim());
  if (tried.length) parts.push("What I've tried:\n" + bullets(tried, e => (e.kind === "yes" ? "Worked: " : "Didn't work: ") + e.text));
  if (hints.length) parts.push("Hints I've already had:\n" + bullets(hints, e => e.text));
  if (c.stuck.trim()) parts.push("Where I'm stuck:\n" + c.stuck.trim());
  return parts.join("\n\n") + "\n\nGive me one small hint.";
}
const FLAG = /\b[\w-]{2,24}\{[^{}\n]{2,200}\}/g;
function writeUp(c, hide) {
  const mine = s => hide ? s.trim().replace(FLAG, "[flag hidden]") : s.trim(), gap = s => `_[${s}]_`;
  const fence = "`".repeat(Math.max(3, ...(c.text.match(/`+/g) || []).map(m => m.length + 1))), hints = c.log.filter(e => e.kind === "hint").length, worked = c.log.filter(e => e.kind === "yes");
  return [`# ${mine(c.title) || "Untitled"}`, [c.site.trim(), TYPES[c.type]].filter(Boolean).join(", "),
    "## The challenge", c.text.trim() ? fence + "\n" + c.text.trim() + "\n" + fence : gap("what were you given?"),
    "## What I tried", c.log.length ? c.log.map((e, i) => `${i + 1}. ${KINDS[e.kind]}: ${mine(e.text).replace(/\n+/g, "\n   ")}`).join("\n") : gap("include what didn't work, too"),
    "## What worked and why", [worked.length ? "" : gap("which step solved it?"), mine(c.why) || gap("why did it work?")].filter(Boolean).join("\n\n"),
    "## What I learned", mine(c.clue) || gap("what clue gives this type away next time?"),
    hints ? `I used ${count(hints, "hint")} on this one.` : ""].filter(Boolean).join("\n\n") + "\n";
}
let making = null;
function showOut(kind) {
  const c = current(); if (!c) return; making = kind; const up = kind === "write";
  $("outh").textContent = up ? "Write-up" : "For CTF Hint Coach"; $("hidewrap").hidden = $("down").hidden = !up;
  $("outnote").textContent = up ? "Fill in anything in [brackets]. Before you post it, check that the site allows write-ups and that the flag isn't in it." : "Paste this into a new Claude chat that has the CTF Hint Coach skill.";
  $("outtext").value = up ? writeUp(c, $("hide").checked) : forCoach(c); if (!$("out").open) $("out").showModal(); $("copy").focus();
}
$("ask").onclick = () => showOut("ask"); $("write").onclick = () => showOut("write"); $("hide").onchange = () => showOut("write");
$("copy").onclick = async () => {
  let done = false; try { await navigator.clipboard.writeText($("outtext").value); done = true; } catch { $("outtext").select(); try { done = document.execCommand("copy"); } catch {} }
  $("copy").textContent = done ? "Copied" : "Press Ctrl+C or Cmd+C"; setTimeout(() => { $("copy").textContent = "Copy"; }, 2000);
};
function download(name, text, type) { const a = el("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
$("down").onclick = () => { const c = current(); download((c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "write-up") + ".md", $("outtext").value, "text/markdown"); };

/* ---------- buttons and forms ---------- */
$("new").onclick = () => { const c = clean({ id: newId() }); book.push(c); write(); location.hash = c.id; draw(); $("form").elements.title.focus(); };
for (const f of ["form", "more"]) {
  $(f).addEventListener("input", e => { const c = current(); if (!c || !(e.target.name in c)) return; c[e.target.name] = e.target.value; touch(c); drawExtras(c); if (e.target.name === "title") document.title = (c.title.trim() || "Untitled") + " | CTF Notebook"; });
  $(f).addEventListener("submit", e => e.preventDefault());
}
$("add").addEventListener("submit", e => {
  e.preventDefault(); const c = current(), text = $("note").value.trim(); if (!c || !text) { $("note").focus(); return; }
  c.log.push({ kind: new FormData(e.target).get("kind"), text, at: Date.now() }); touch(c); drawLog(c); $("note").value = ""; $("note").focus();
});
$("note").addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("add").requestSubmit(); });
$("del").onclick = () => { const c = current(); if (!c) return; book = book.filter(x => x !== c); write(); location.hash = ""; draw(); toast("Challenge deleted.", () => { book.push(c); write(); location.hash = c.id; draw(); }); };
$("search").oninput = $("show").onchange = drawList;
$("save").onclick = () => download("ctf-notebook-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ version: 1, challenges: book }, null, 1), "application/json");
$("load").onclick = () => $("file").click();
$("file").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    if (f.size > 2e7) throw 0; const data = JSON.parse(await f.text()); if (!data || !Array.isArray(data.challenges)) throw 0;
    const got = cleanAll(data.challenges), mine = new Map(book.map(c => [c.id, c])); let n = 0;
    for (const c of got) { const old = mine.get(c.id); if (!old || c.edited > old.edited) { mine.set(c.id, c); n++; } }
    book = [...mine.values()]; damaged = false; write(); draw(); toast(n ? "Added " + count(n, "challenge") + " from the backup." : "You already have everything in that backup.");
  } catch { toast("That file isn't a CTF Notebook backup."); }
};
for (const [name, map] of [["type", TYPES], ["status", STATUS], ["event", EVENTS]]) for (const [v, label] of Object.entries(map)) $("form").elements[name].add(new Option(label, v));
for (const [label, map] of [["Status", STATUS], ["Type", TYPES]]) { const g = el("optgroup"); g.label = label; for (const [v, t] of Object.entries(map)) g.append(new Option(t, v)); $("show").append(g); }
addEventListener("hashchange", () => { draw(); scrollTo(0, 0); });
/* another tab changed the notes: pick them up, unless the person is typing here */
addEventListener("storage", e => { if (e.key === KEY || e.key === null) { read(); if (!$("page").contains(document.activeElement)) draw(); else { drawTally(); drawList(); } } });
read(); draw();
