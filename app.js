"use strict";
const $ = id => document.getElementById(id);
const KEY = "ctf-notebook-v1";
const TYPES = { crypto: "Crypto", web: "Web", forensics: "Forensics", reversing: "Reversing", pwn: "Binary exploitation", osint: "OSINT", general: "General skills", other: "Other" };
const STATUS = { working: "Working", stuck: "Stuck", aside: "Set aside", solved: "Solved" };
const EVENTS = { practice: 1, allowed: 1, live: 1 };
const KINDS = { no: "Didn't work", yes: "Worked", hint: "Hint" };
const ICONS = { no: "M4 4 16 16M16 4 4 16", yes: "M3 11 8 16 17 4", hint: "M10 3v9M10 17v.1" };
const LIMIT = { title: 120, site: 80, text: 20000, stuck: 2000, why: 4000, clue: 4000, draft: 2000 };

/* ---------- sites: "picoctf", "Pico CTF" and a picoctf.org link are all the same place ---------- */
const SITES = { picoctf: "picoCTF", tryhackme: "TryHackMe", hackthebox: "Hack The Box", overthewire: "OverTheWire", cryptohack: "CryptoHack", ctflearn: "CTFlearn", rootme: "Root Me", portswigger: "PortSwigger" };
const SHORT = { pico: "picoctf", picogym: "picoctf", thm: "tryhackme", htb: "hackthebox", otw: "overthewire" };
function siteKey(name) {
  const k = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") || name.trim();
  return Object.hasOwn(SHORT, k) ? SHORT[k] : Object.keys(SITES).find(s => k.includes(s)) || k;
}
/* every site in the notebook, with the name to show: the usual spelling, or the one typed most often */
function allSites() {
  const found = new Map();
  for (const c of book) { const k = siteKey(c.site); if (!k) continue; const s = found.get(k) || { key: k, solved: 0, names: new Map() }; found.set(k, s); if (c.status === "solved") s.solved++; const n = c.site.trim(); s.names.set(n, (s.names.get(n) || 0) + 1); }
  for (const s of found.values()) s.name = Object.hasOwn(SITES, s.key) ? SITES[s.key] : [...s.names].sort((a, b) => b[1] - a[1])[0][0];
  return found;
}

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
function tallyRows(box, rows) {
  box.replaceChildren(...rows.filter(r => r[1]).map(([label, n]) => { const row = el("div"), dd = el("dd"); dd.append(...tallyMarks(n), el("span", n + " solved", "sr")); row.append(el("dt", label), dd); return row; }));
  box.parentElement.hidden = !box.children.length;
}
function drawTally() {
  tallyRows($("types"), Object.entries(TYPES).map(([k, label]) => [label, book.filter(c => c.type === k && c.status === "solved").length]));
  tallyRows($("sites"), [...allSites().values()].sort((a, b) => b.solved - a.solved || a.name.localeCompare(b.name)).map(s => [s.name, s.solved]));
  $("tally").hidden = !$("types").children.length;
}
function drawSites(sites) {
  const names = [...sites.values()].sort((a, b) => a.name.localeCompare(b.name)), was = $("where").value;
  $("where").replaceChildren(new Option("All sites", ""), ...names.map(s => new Option(s.name, s.key)));
  $("where").value = sites.has(was) ? was : ""; $("where").disabled = !names.length;
  $("known").replaceChildren(...[...new Set([...names.map(s => s.name), ...Object.values(SITES)])].map(n => { const o = el("option"); o.value = n; return o; }));
}
function drawList() {
  const sites = allSites(); drawSites(sites);
  const q = $("search").value.trim().toLowerCase(), show = $("show").value, where = $("where").value, open = current();
  const hits = book.filter(c => (!where || siteKey(c.site) === where) && (!show || c.status === show || c.type === show) && (!q || [c.title, c.site, c.text, ...c.log.map(e => e.text)].join("\n").toLowerCase().includes(q))).sort((a, b) => b.edited - a.edited);
  $("list").replaceChildren(...hits.map(c => {
    const li = el("li"), a = el("a"), hints = c.log.filter(e => e.kind === "hint").length;
    a.href = "#" + c.id; if (c === open) a.setAttribute("aria-current", "page");
    a.append(el("b", c.title.trim() || "Untitled"), el("small", [siteKey(c.site) && sites.get(siteKey(c.site)).name, TYPES[c.type], STATUS[c.status], hints ? count(hints, "hint") : ""].filter(Boolean).join(", ")));
    li.append(a); return li;
  }));
  $("none").hidden = hits.length > 0;
  $("col").hidden = $("save").hidden = $("how").hidden = !book.length; $("intro").hidden = book.length > 0;
}
function drawLog(c) {
  $("log").replaceChildren(...c.log.map((e, i) => {
    const li = el("li", undefined, e.kind), p = el("p"), b = el("button", undefined, "plain"); b.type = "button"; b.append(svg("0 0 20 20", "M6 6 14 14M14 6 6 14")); b.title = "Remove";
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
  const live = c.event === "live"; $("live").checked = c.event !== "practice"; $("ok").checked = c.event === "allowed"; $("okwrap").hidden = c.event === "practice";
  $("after").hidden = c.status !== "solved"; $("ask").disabled = live; $("ask").hidden = $("solved").hidden = c.status === "solved";
  $("asknote").hidden = !live || c.status === "solved"; $("asknote").textContent = "Many competitions ban AI, even for hints. Check the rules first. You can keep taking notes here.";
}
const inputs = () => [...$("form").elements, ...$("more").elements].filter(e => e.name);
function draw() {
  const c = current(); if (!c && location.hash.length > 1) history.replaceState(null, "", location.pathname + location.search);
  document.querySelector("main").className = c ? "open" : "alone"; $("page").hidden = !c;
  if (c) { for (const i of inputs()) i.value = c[i.name]; $("note").value = c.draft; drawLog(c); drawExtras(c); }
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
function showOut(kind) {
  const c = current(); if (!c) return; addNote(c); const up = kind === "write";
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
const isBlank = c => !c.log.length && Object.keys(LIMIT).every(k => k === "site" || !c[k].trim());
$("new").onclick = () => {
  const where = $("where").value, site = where ? $("where").selectedOptions[0].text : "";
  let c = book.find(isBlank); if (c) { c.edited = Date.now(); if (site) c.site = site; } else { c = clean({ id: newId(), site }); book.push(c); }
  $("search").value = $("show").value = ""; write(); location.hash = c.id; draw(); $("form").elements.title.focus();
};
for (const f of ["form", "more"]) {
  $(f).addEventListener("input", e => { const c = current(); if (!c || !(e.target.name in c)) return; c[e.target.name] = e.target.value; touch(c); drawExtras(c); if (e.target.name === "title") document.title = (c.title.trim() || "Untitled") + " | CTF Notebook"; });
  $(f).addEventListener("submit", e => e.preventDefault());
}
$("add").addEventListener("submit", e => {
  e.preventDefault(); const c = current(); if (c) addNote(c); $("note").focus();
});
/* a note you typed but didn't add is kept, and goes in when you copy or finish */
function addNote(c) {
  const text = $("note").value.trim(); if (!text) return;
  c.log.push({ kind: new FormData($("add")).get("kind"), text, at: Date.now() }); c.draft = ""; $("note").value = ""; touch(c); drawLog(c);
}
$("note").addEventListener("input", () => { const c = current(); if (c) { c.draft = $("note").value; write(); } });
$("solved").onclick = () => { const c = current(); if (!c) return; addNote(c); c.status = "solved"; touch(c); $("form").elements.status.value = "solved"; drawExtras(c); $("more").elements.why.focus(); };
$("note").addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("add").requestSubmit(); });
$("del").onclick = () => { const c = current(); if (!c) return; book = book.filter(x => x !== c); write(); location.hash = ""; draw(); toast("Challenge deleted.", () => { book.push(c); write(); location.hash = c.id; draw(); }); };
$("live").onchange = $("ok").onchange = () => { const c = current(); if (!c) return; c.event = !$("live").checked ? "practice" : $("ok").checked && c.event !== "practice" ? "allowed" : "live"; touch(c); drawExtras(c); };
$("first").onclick = () => $("new").click();
/* the made-up challenge from the instructions, also opened by a link to #practice */
function practice() {
  let c = book.find(c => c.title === "Mirror, Mirror");
  if (!c) { c = clean({ id: newId(), title: "Mirror, Mirror", site: "Practice", type: "crypto", text: "The alphabet looked in the mirror and saw itself backwards.\n\n756f7a747b6773765f6e7269696c695f647a685f6773765f7076627d" }); book.push(c); write(); }
  history.replaceState(null, "", "#" + c.id); draw(); scrollTo(0, 0);
}
$("try").onclick = () => { location.hash = "practice"; };
$("search").oninput = $("show").onchange = $("where").onchange = drawList;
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
for (const [name, map] of [["type", TYPES], ["status", STATUS]]) for (const [v, label] of Object.entries(map)) $("form").elements[name].add(new Option(label, v));
for (const [label, map] of [["Status", STATUS], ["Type", TYPES]]) { const g = el("optgroup"); g.label = label; for (const [v, t] of Object.entries(map)) g.append(new Option(t, v)); $("show").append(g); }
/* an empty challenge goes away when you leave it; old empty ones go when the page opens */
function sweep(gone) { const n = book.length; book = book.filter(c => !(isBlank(c) && gone(c))); if (book.length < n) write(); }
addEventListener("hashchange", e => { const left = new URL(e.oldURL).hash.slice(1), here = location.hash.slice(1); if (left !== here) sweep(c => c.id === left); if (here === "practice") return practice(); draw(); scrollTo(0, 0); });

/* ---------- light or dark: follows the computer until you choose ---------- */
const darkNow = matchMedia("(prefers-color-scheme: dark)"), isDark = () => (document.documentElement.dataset.theme || (darkNow.matches ? "dark" : "light")) === "dark";
function drawTheme() {
  const dark = isDark(), label = dark ? "Switch to light" : "Switch to dark"; $("theme").title = label; $("theme").setAttribute("aria-label", label);
  $("theme").replaceChildren(svg("0 0 24 24", dark ? "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5" : "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"));
}
$("theme").onclick = () => { const t = isDark() ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("ctf-notebook-theme", t); } catch {} drawTheme(); };
darkNow.addEventListener("change", drawTheme);
/* another tab changed the notes: pick them up, unless the person is typing here */
addEventListener("storage", e => { if (e.key === KEY || e.key === null) { read(); if (!$("page").contains(document.activeElement)) draw(); else { drawTally(); drawList(); } } });
read(); sweep(c => c.id !== location.hash.slice(1) && Date.now() - c.edited > 36e5); drawTheme(); if (location.hash === "#practice") practice(); else draw();
