// Peer Review — a totally normal quiz app 😇
// Vanilla JS, no build step. Hash routes:
//   #/                home
//   #/host/CODE       the person on the date
//   #/room/CODE       the crew, watching & rating from afar
//   #/deck            the question deck
//   #/fame            hall of fame
//   #/report/ID       a saved report card

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const app = $("#app");
const fxLayer = $("#fx-layer");

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const fmt = (n) => (n === null || n === undefined ? "–" : (Math.round(n * 10) / 10).toString());
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };

const store = {
  get(k) { try { return localStorage.getItem("pr:" + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem("pr:" + k, v); } catch {} },
  del(k) { try { localStorage.removeItem("pr:" + k); } catch {} },
};

// ---------------------------------------------------------------- silly copy
const HEARTS = ["💖", "💗", "💕", "💘", "💝", "❤️", "🩷", "💞", "💓"];
const CATEGORIES = ["Weird", "Hypothetical", "Deep-ish", "Chaos"];
const CAT_STICKER = { Weird: "pink", Hypothetical: "lilac", "Deep-ish": "mint", Chaos: "" };
const CAT_EMOJI = { Weird: "🦆", Hypothetical: "🔮", "Deep-ish": "🌊", Chaos: "🌪️" };
const FACES = ["", "💀", "🫠", "😬", "😐", "🙂", "😊", "😄", "😍", "🤩", "💍"];
const FACE_LABELS = ["", "Call a taxi", "Yikes", "Hmm…", "Meh", "Fine I guess", "Cute", "Ooh!", "Swoon", "Marry me??", "WEDDING BELLS"];
const TAGLINES = [
  "a totally normal quiz app 😇",
  "rigorous scientific dating since 2026",
  "Reviewer 2 is watching 👀",
  "p < 0.05 that he's the one",
  "now with 40% more hearts",
  "peer-reviewed. heart-approved.",
  "not a dating app (it's a dating app)",
  "ethics committee approval: pending",
];
const DATE_NAMES = [
  "Mr Sourdough", "The Accountant", "Gym Guy #4", "Tall Glass of Water", "The One With The Dog",
  "Crypto Steve", "Hinge Prince", "Sir Ghosts-a-Lot", "Podcast Bro", "Plant Dad", "Spreadsheet Sam",
  "Man Who Owns A Kayak", "Bumble Bee", "Fish Photo Guy", "The Vinyl Collector", "Marathon Mike",
];
const DRAW_LABELS = ["🎲 Draw a question", "🔍 Interrogate", "🌪️ Summon chaos", "🧪 Run experiment", "💘 Next question", "📋 Submit for review"];
const CHAOS = [
  "Swap one item of clothing. Jackets count.",
  "Both of you order something you've never tried.",
  "Invent a secret handshake. Perform it. Right now.",
  "Worst-joke-off. Loser pays for the next drink.",
  "Guess each other's star sign. Wrong guess = answer the next question in an accent.",
  "Describe your ideal Sunday using only three sound effects.",
  "Staring contest. First to laugh answers the next question twice.",
  "Narrate the table next to you like a nature documentary (quietly!!).",
  "Both name a celebrity you'd trust to plan your wedding. Defend your choice.",
  "Draw each other on a napkin. The portraits will be peer reviewed.",
  "Make up a backstory for the waiter. Commit to it.",
  "Speak only in questions until someone slips up.",
];
// Reserve deck: used if the database is empty or can't be reached mid-date
const BACKUP_DECK = [
  ["If you had a superpower, what would it be?", "Hypothetical"],
  ["When we are both old and in wheelchairs, where will we race to?", "Hypothetical"],
  ["What is your favourite type of whale?", "Weird", 'Humpback, blue, orca, beluga or narwhal are all correct. "Shark" is an instant red flag 🚩'],
  ["Was 9-11 an inside job?", "Chaos"],
  ["If you were a ghost, which building would you haunt and why?", "Weird"],
  ["You can only eat one condiment for the rest of your life. Which one?", "Weird"],
  ["Which animal would be the rudest if it could talk?", "Weird"],
  ["Describe your vibe as a type of weather.", "Weird"],
  ["You wake up 300 years in the future. What's the first thing you Google?", "Hypothetical"],
  ["Zombie apocalypse: which three objects in this room are your weapons?", "Hypothetical"],
  ["If you opened a terrible restaurant on purpose, what would the concept be?", "Hypothetical"],
  ["What's something you believed as a kid that you're still a bit suspicious of?", "Deep-ish"],
  ["What's a small thing that makes your whole day better?", "Deep-ish"],
  ["What would 10-year-old you think of current you?", "Deep-ish"],
  ["Sell me the salt shaker.", "Chaos"],
  ["Name five things in this room that are secretly judging us.", "Chaos"],
  ["How many legs does a spider have?", "Weird", "Eight. Anything else and Reviewer 2 has questions."],
].map(([text, category, answer], i) => ({ id: null, backupId: i, text, category, answer: answer || null }));

const REVIEWER2 = {
  low: [
    "Methodology unclear. Answer rejected.",
    "I have read this answer twice and I am still upset.",
    "Please cite your sources for that opinion.",
    "This contributes nothing to the literature of love.",
    "Reviewer 2 has left the chat to lie down.",
    "Results not reproducible. Hopefully.",
  ],
  mid: [
    "Interesting, but have you considered being more interesting?",
    "Adequate. My cat has given better answers.",
    "Accept, pending a better follow-up.",
    "The sample size of charm is small but non-zero.",
    "Some promise. Needs more chaos.",
    "I neither laughed nor cried. A solid 'fine'.",
  ],
  high: [
    "Groundbreaking. I'd like to see a sequel.",
    "Reviewer 2 is blushing. This never happens.",
    "Strong accept. Someone get this person a Nobel.",
    "I have no notes. I am furious about having no notes.",
    "Statistically significant swoon detected.",
    "This answer has been nominated for Best Paper.",
  ],
};
const MARQUEE = [
  "BREAKING: local girl asks man about his pigeon opinions",
  "Reviewer 2 refuses to elaborate",
  "Science confirms green flags are good",
  "Study finds 9 out of 10 hearts are animated",
  "Ethics committee 'mildly concerned'",
  "Condiment debate enters third hour",
  "Man claims his vibe is 'light drizzle'",
];

function reviewer2For(score, seed = 0) {
  if (score === null || score === undefined) return null;
  const pool = score < 4.5 ? REVIEWER2.low : score < 7.5 ? REVIEWER2.mid : REVIEWER2.high;
  return pool[Math.abs(seed) % pool.length];
}

// ---------------------------------------------------------------- scoring (mirrors src/index.js)
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
function scoreRound(round) {
  const votes = Object.values(round?.votes || {});
  const host = votes.find((v) => v.host)?.score ?? null;
  const crew = avg(votes.filter((v) => !v.host).map((v) => v.score));
  const parts = [host, crew].filter((x) => x !== null);
  return { host, crew, combined: parts.length ? avg(parts) : null, n: votes.length };
}
function verdictFor(score) {
  if (score === null || score === undefined) return { verdict: "Awaiting peer review…", emoji: "🧐" };
  if (score >= 9) return { verdict: "Accepted! Book the venue", emoji: "💍" };
  if (score >= 7.5) return { verdict: "Minor revisions. Second date?", emoji: "💌" };
  if (score >= 6) return { verdict: "Major revisions. Needs data", emoji: "🔬" };
  if (score >= 4.5) return { verdict: "Journal of Friendship vibes", emoji: "🤝" };
  if (score >= 3) return { verdict: "Desk rejected. Fake a call?", emoji: "📞" };
  return { verdict: "RETRACTED. Move to Peru", emoji: "✈️" };
}

// ---------------------------------------------------------------- api
async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { "content-type": "application/json", "x-crew-pass": store.get("pass") || "", ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Request failed"), { status: res.status });
  return data;
}

let CONFIG = { locked: false };

// ---------------------------------------------------------------- effects
function toast(text, ms = 2600) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  $("#toasts").appendChild(el);
  setTimeout(() => el.remove(), ms);
}

function heartSky() {
  const sky = document.createElement("div");
  sky.className = "heart-sky";
  sky.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 22; i++) {
    const h = document.createElement("i");
    h.textContent = pick(HEARTS);
    h.style.setProperty("--x", `${rand(0, 100)}%`);
    h.style.setProperty("--dur", `${rand(10, 22)}s`);
    h.style.setProperty("--delay", `${-rand(0, 22)}s`);
    h.style.setProperty("--size", `${rand(14, 34)}px`);
    sky.appendChild(h);
  }
  document.body.prepend(sky);
}

function burst(x, y, n = 8, chars = HEARTS) {
  for (let i = 0; i < n; i++) {
    const el = document.createElement("span");
    el.className = "burst";
    el.textContent = pick(chars);
    const ang = (Math.PI * 2 * i) / n + rand(-0.3, 0.3);
    const dist = rand(40, 90);
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
    el.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
    el.style.setProperty("--rot", `${rand(-90, 90)}deg`);
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }
}

function floater(content, label) {
  const el = document.createElement("div");
  el.className = "floater";
  el.style.left = `${rand(8, 82)}%`;
  el.style.setProperty("--drift", `${rand(-60, 60)}px`);
  el.innerHTML = `${esc(content)}${label ? `<small>${esc(label)}</small>` : ""}`;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 2700);
}

function confetti(n = 40, chars = [...HEARTS, "✨", "🎉", "💐"]) {
  for (let i = 0; i < n; i++) {
    const el = document.createElement("span");
    el.className = "confetti";
    el.textContent = pick(chars);
    el.style.left = `${rand(0, 100)}%`;
    el.style.animationDuration = `${rand(2, 4)}s`;
    el.style.animationDelay = `${rand(0, 0.8)}s`;
    el.style.setProperty("--spin", `${rand(-540, 540)}deg`);
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }
}

function shake(el = app) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

// hearts wherever you tap, and a little trail where you point
document.addEventListener("pointerdown", (e) => {
  if (e.target.closest("input, textarea, select, .stealth, .sos-btn")) return;
  burst(e.clientX, e.clientY, 6);
});
let lastTrail = 0;
document.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const now = performance.now();
  if (now - lastTrail < 60) return;
  lastTrail = now;
  const el = document.createElement("span");
  el.className = "trail";
  el.textContent = pick(HEARTS);
  el.style.left = e.clientX - 6 + "px";
  el.style.top = e.clientY - 6 + "px";
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 800);
});

function myDates() {
  try { return JSON.parse(store.get("mydates") || "[]"); } catch { return []; }
}
function rememberMyDate(code, dateName) {
  const list = myDates().filter((d) => d.code !== code);
  const prev = myDates().find((d) => d.code === code);
  list.unshift({ code, dateName: dateName || prev?.dateName || "", at: Date.now() });
  store.set("mydates", JSON.stringify(list.slice(0, 30)));
}

// ---------------------------------------------------------------- router
const S = {
  view: null,
  code: null,
  role: null,
  ws: null,
  retry: null,
  connected: false,
  room: null,
  me: null,
  deck: null,
  rendered: { skeleton: false, ended: false },
  whispers: [],
  seen: new Set(),
  openAnswers: new Set(),
  sheet: null,
  stealth: false,
};

function teardown() {
  S.code = null;
  clearTimeout(S.retry);
  clearInterval(S.poll);
  if (S.ws) {
    S.ws.onclose = null;
    try { S.ws.close(); } catch {}
  }
  S.ws = null;
  S.room = null;
  S.me = null;
  S.rendered = { skeleton: false, ended: false };
  S.whispers = [];
  S.seen = new Set();
  S.openAnswers = new Set();
  S.digestChecked = false;
  document.title = "Peer Review";
  $$(".overlay, .stealth").forEach((el) => el.remove());
}

function route() {
  teardown();
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  const [view, arg] = parts;
  window.scrollTo(0, 0);
  if (view === "host" && arg) return viewLive(arg.toUpperCase(), "host");
  if (view === "room" && arg) return viewLive(arg.toUpperCase(), "crew");
  if (view === "deck") return viewDeck();
  if (view === "fame") return viewFame();
  if (view === "report" && arg) return viewReport(arg);
  return viewHome();
}
window.addEventListener("hashchange", route);

// ---------------------------------------------------------------- password gate
function passCardHTML() {
  if (!CONFIG.locked) return "";
  const ok = !!store.get("pass");
  return `
    <div class="card sun">
      <form id="pass-form" class="row">
        <label class="field grow"><span>🔐 Crew password ${ok ? "(saved ✓)" : ""}</span>
          <input class="input" type="password" name="pass" placeholder="${ok ? "••••••" : "the secret word"}" autocomplete="current-password" /></label>
        <button class="btn sm" style="align-self:flex-end;margin-bottom:4px">Save</button>
      </form>
    </div>`;
}
function bindPass(onOk) {
  const f = $("#pass-form");
  if (!f) return;
  f.onsubmit = async (e) => {
    e.preventDefault();
    store.set("pass", f.pass.value);
    const { ok } = await api("/api/check").catch(() => ({ ok: false }));
    if (ok) {
      toast("Welcome to the review panel 🔓💖");
      onOk?.();
    } else {
      store.del("pass");
      toast("Wrong password. Reviewer 2 is disappointed.");
      shake(f);
    }
  };
}

// ---------------------------------------------------------------- HOME
function viewHome() {
  S.view = "home";
  const lastName = store.get("name") || "";
  app.innerHTML = `
    <div class="stack">
      <div class="hero">
        <span class="sticker float">peer-reviewed ✓</span>
        <div class="logo" id="logo" role="button" aria-label="Tap for hearts">🔬💘</div>
        <h1 class="title-jiggle">Peer <span>Review</span></h1>
        <p class="tag muted" id="tagline">${esc(pick(TAGLINES))}</p>
      </div>
      <div class="marquee"><span>${MARQUEE.map(esc).join(" &nbsp;✦&nbsp; ")}</span></div>
      ${passCardHTML()}
      <div class="card pink">
        <form id="start-form" class="stack">
          <div class="row spread"><h2>Going on a date? <span class="beat">💖</span></h2></div>
          <p class="muted small" style="margin-top:4px">Start a live review. Your crew joins from their phones and rates every answer in real time.</p>
          <label class="field"><span>Your name</span>
            <input class="input" name="hostName" maxlength="24" value="${esc(store.get("hostName") || "")}" placeholder="e.g. Mia" required /></label>
          <label class="field"><span>Codename for your date</span>
            <div class="row"><input class="input grow" name="dateName" maxlength="40" placeholder="e.g. ${esc(pick(DATE_NAMES))}" required />
            <button type="button" class="icon-btn" id="random-name" title="Random codename">🎲</button></div></label>
          <button class="btn primary block big">Begin the experiment 🧪</button>
        </form>
      </div>
      <div class="card lilac">
        <form id="join-form" class="stack">
          <h2>Join the review panel 👩‍🔬</h2>
          <div class="row">
            <input class="input code-input grow" name="code" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters" required />
          </div>
          <label class="field"><span>Your reviewer name</span>
            <input class="input" name="name" maxlength="24" value="${esc(lastName)}" placeholder="e.g. Reviewer 2" required /></label>
          <button class="btn lilac block">Join 💘</button>
        </form>
      </div>
      <div id="my-dates"></div>
      <div class="tile-grid">
        <a class="tile" href="#/deck" style="background:#fff0b8"><div class="emoji">🃏</div><h3>Question deck</h3><p class="small muted" style="margin:4px 0 0">Write strange questions</p></a>
        <a class="tile" href="#/fame" style="background:var(--mint-soft)"><div class="emoji">🏆</div><h3>Hall of Fame</h3><p class="small muted" style="margin:4px 0 0">Every date, ranked</p></a>
      </div>
      <p class="center small muted">Made with ${"💖".repeat(3)} and questionable science</p>
    </div>`;

  let taps = 0;
  $("#logo").onclick = (e) => {
    taps++;
    $("#tagline").textContent = TAGLINES[taps % TAGLINES.length];
    burst(e.clientX, e.clientY, 14);
    if (taps % 7 === 0) {
      confetti(60);
      toast("You found the secret confetti 🎉 Reviewer 2 is mildly impressed.");
    }
  };
  $("#random-name").onclick = () => {
    const f = $("#start-form");
    f.dateName.value = pick(DATE_NAMES);
  };
  bindPass(viewHome);
  renderMyDates();

  $("#start-form").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector("button.primary");
    btn.disabled = true;
    btn.textContent = pick(["Calibrating heart-o-meter…", "Bribing Reviewer 2…", "Sterilising test tubes…"]);
    try {
      store.set("hostName", f.hostName.value.trim());
      const { code, hostKey } = await api("/api/rooms", {
        method: "POST",
        body: JSON.stringify({ hostName: f.hostName.value, dateName: f.dateName.value }),
      });
      store.set("host:" + code, hostKey);
      rememberMyDate(code);
      confetti(30);
      location.hash = `#/host/${code}`;
    } catch (err) {
      toast(err.status === 401 ? "Need the crew password first 🔐" : err.message);
      btn.disabled = false;
      btn.textContent = "Begin the experiment 🧪";
    }
  };

  $("#join-form").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const code = f.code.value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) {
      shake(f);
      return toast("Codes are 4 letters 💌");
    }
    store.set("name", f.name.value.trim());
    location.hash = `#/room/${code}`;
  };
}

function renderMyDates() {
  const el = $("#my-dates");
  const mine = myDates();
  if (!el || !mine.length) return;
  if (mine.some((d) => !d.dateName) && !renderMyDates.filled) {
    renderMyDates.filled = true;
    api("/api/dates")
      .then((rows) => {
        const list = myDates().map((d) => ({ ...d, dateName: d.dateName || rows.find((r) => r.code === d.code)?.date_name || "" }));
        store.set("mydates", JSON.stringify(list));
        if (S.view === "home") renderMyDates();
      })
      .catch(() => {});
  }
  el.innerHTML = `
    <div class="card mint">
      <h2>Your dates 💘</h2>
      <p class="small muted" style="margin:4px 0 8px">They never close. Jump back in any time.</p>
      ${mine.slice(0, 8).map((d) => `<a class="fame-item" href="#/host/${esc(d.code)}"><div class="medal">💌</div><div class="grow"><div class="display" style="font-weight:800">${esc(d.dateName || d.code)}</div><div class="small muted">Code ${esc(d.code)} · ${timeAgo(d.at / 1000)}</div></div><span class="btn sm">Open ▶</span></a>`).join("")}
    </div>`;
}

// ---------------------------------------------------------------- LIVE (host + crew)
async function viewLive(code, role) {
  S.view = "live";
  S.code = code;
  S.role = role;

  if (role === "crew" && !store.get("name")) {
    app.innerHTML = `
      <div class="card lilac stack" style="margin-top:40px">
        <h2>Who's reviewing? 👩‍🔬</h2>
        <form id="name-form" class="stack">
          <input class="input" name="name" maxlength="24" placeholder="Your name" required />
          <button class="btn lilac block">Join room ${esc(code)} 💘</button>
        </form>
      </div>`;
    $("#name-form").onsubmit = (e) => {
      e.preventDefault();
      store.set("name", e.target.name.value.trim());
      route();
    };
    return;
  }

  app.innerHTML = `<div class="center" style="margin-top:30vh"><div class="logo beat" style="font-size:3rem">💘</div><p class="muted">Finding the lab…</p></div>`;
  try {
    S.room = await api(`/api/rooms/${code}/state`);
  } catch (err) {
    app.innerHTML = `
      <div class="card center stack" style="margin-top:40px">
        <div style="font-size:3rem">💔</div>
        <h2>No date with code ${esc(code)}</h2>
        <p class="muted">Check the code, or the date has expired (rooms last 48 hours).</p>
        <a class="btn" href="#/">Home</a>
      </div>`;
    return;
  }
  if (S.code !== code) return;
  if (role === "host" && !store.get("host:" + code)) {
    if (S.room.claimable) {
      // an old date reopened: this phone becomes the host
      store.set("host:" + code, crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now());
    } else {
      app.innerHTML = `
        <div class="card center stack" style="margin-top:40px">
          <div style="font-size:3rem">🕵️</div>
          <h2>You're not the host on this device</h2>
          <p class="muted">Only the phone that started this date can run it.</p>
          <a class="btn lilac" href="#/room/${esc(code)}">Join as a reviewer instead</a>
        </div>`;
      return;
    }
  }
  if (role === "host") rememberMyDate(code, S.room.dateName);
  renderLive();
  connect(code, role);
}

function connect(code, role) {
  const params = new URLSearchParams({
    name: role === "host" ? S.room?.hostName || store.get("hostName") || "Host" : store.get("name") || "Anon",
  });
  if (role === "host") {
    params.set("key", store.get("host:" + code) || "");
    if (S.room?.claimable) params.set("claim", "1");
  }
  const proto = location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${proto}://${location.host}/api/rooms/${code}/ws?${params}`);
  S.ws = ws;
  ws.onopen = () => {
    S.connected = true;
    send({ type: "hello" });
    updateConn();
  };
  ws.onmessage = (e) => {
    let msg;
    try { msg = JSON.parse(e.data); } catch { return; }
    if (msg.type === "welcome") {
      S.me = msg.you;
      if (role === "host" && msg.you.role !== "host") toast("Host key didn't match. You're a reviewer here.");
    }
    if (msg.type === "welcome" || msg.type === "state") {
      S.room = msg.room;
      updateLive();
    }
    if (msg.type === "fx") onFx(msg);
  };
  ws.onclose = () => {
    S.connected = false;
    updateConn();
    if (S.code === code) S.retry = setTimeout(() => connect(code, role), 1500);
  };
}

function send(msg) {
  if (S.ws?.readyState === 1) S.ws.send(JSON.stringify(msg));
  else toast("Reconnecting… 📡");
}

function updateConn() {
  const el = $("#conn");
  if (!el) return;
  el.className = "conn small" + (S.connected ? "" : " off");
  el.textContent = S.connected ? "live" : "reconnecting";
}

function isHost() {
  return S.role === "host";
}

function renderLive() {
  const r = S.room;
  const host = isHost();
  S.rendered = { skeleton: false, ended: false };
  app.innerHTML = `
    <div class="topbar">
      <a class="icon-btn" href="#/" aria-label="Home">🏠</a>
      <div class="title">
        <h2>${host ? "Reviewing" : esc(r.hostName) + " ×"} ${esc(r.dateName)}</h2>
        <span id="conn" class="conn small">connecting</span>
      </div>
      ${host ? `<button class="icon-btn" id="stealth-btn" title="Stealth mode">🌦️</button>
               <button class="sos-btn" id="sos-btn" title="Hold for SOS"><div class="fill"></div><span>SOS</span></button>` : ""}
    </div>
    <div id="live-body" class="stack"></div>`;
  updateConn();
  if (host) bindHostTopbar();
  updateLive();
}

function updateLive() {
  const r = S.room;
  const body = $("#live-body");
  if (!r || !body) return;

  if (!S.rendered.skeleton) {
    body.innerHTML = liveSkeleton();
    S.rendered.skeleton = true;
  }
  renderPeople();
  renderVibe();
  if (!isHost() && !S.digestChecked) {
    S.digestChecked = true;
    showDigest();
  }
  renderQueueBanner();
  renderRounds();
  renderFlags();
  renderReviewCard();
  updateSheetMeta();
}

function liveSkeleton() {
  const host = isHost();
  return `
    ${host ? `
      <div class="card sun small" id="invite">
        <div class="row spread">
          <div>Reviewers join with <span class="code-badge">${esc(S.room.code)}</span></div>
          <button class="btn sm" id="share-btn">Invite 💌</button>
        </div>
      </div>` : ""}
    <div class="people" id="people"></div>
    <div class="card vibe" id="vibe"></div>
    ${host ? `
      <div class="draw-row">
        <button class="btn primary big" id="draw-btn">${pick(DRAW_LABELS)}</button>
        <button class="btn lilac" id="hand-btn" title="Draw 5 questions at once">🃏 Deal 5</button>
      </div>
      <p class="small muted center" style="margin-top:8px">Deal a hand, ask them whenever, then fill in the gists &amp; scores in one go 🤫</p>` : ""}
    <div id="digest"></div>
    <div id="queue-banner"></div>
    <div id="whispers" class="whispers"></div>
    <div id="rounds" class="stack"></div>
    <div class="flag-row" id="flags"></div>
    ${host ? "" : `
      <div class="card">
        <h3 style="margin-bottom:10px">Live reactions</h3>
        <div class="react-bar" id="react-bar">${["😂", "😍", "🤨", "💀", "🔥", "🥹", "😬", "👀"].map((e) => `<button data-emoji="${e}">${e}</button>`).join("")}</div>
      </div>
      <div class="card sun">
        <form id="whisper-form" class="stack">
          <h3>🤫 Whisper to ${esc(S.room.hostName)}</h3>
          <div class="row">
            <input class="input grow" name="text" maxlength="140" placeholder="ask about his mum's cat" autocomplete="off" />
            <button class="btn sm">Send</button>
          </div>
        </form>
      </div>
      <div class="card lilac">
        <form id="suggest-form" class="stack">
          <h3>✍️ Submit a question to the deck</h3>
          <p class="small muted" style="margin:2px 0 0">It goes straight into the deck and might get drawn tonight 😈</p>
          <textarea class="input" name="text" maxlength="300" placeholder="What is your favourite type of whale?" required></textarea>
          <input class="input" name="answer" maxlength="200" placeholder="Right answer, if there is one (optional)" autocomplete="off" />
          <div class="row">
            <select class="input" name="category" style="flex:1">${CATEGORIES.map((c) => `<option>${c}</option>`).join("")}</select>
            <button class="btn sm lilac">Submit 💘</button>
          </div>
        </form>
      </div>`}
    <div id="review-card"></div>
    ${S.room.reportId ? `<a class="btn block ghost" href="#/report/${S.room.reportId}" style="margin-top:10px">📜 See the report card so far</a>` : ""}
    <p class="small muted center">This date never closes: keep adding questions, reviews and flags whenever. The Hall of Fame updates live 🏆</p>
  `;
}

let liveBound = false;
function bindLiveBody() {
  // delegated handlers on #app survive partial re-renders
  if (liveBound) return;
  liveBound = true;
  app.addEventListener("click", (e) => {
    if (S.view !== "live") return;
    const t = e.target.closest("button, [data-emoji]");
    if (!t) return;
    if (t.id === "draw-btn") return drawQuestions(1, t);
    if (t.id === "hand-btn") return drawQuestions(5, t);
    if (t.id === "review-btn") return openReviewEditor();
    if (t.id === "share-btn") return shareInvite();
    if (t.id === "queue-btn") return openSheet(pendingForMe().map((r) => r.n));
    if (t.dataset.review) return openSheet([+t.dataset.review]);
    if (t.dataset.emoji && t.closest("#react-bar")) {
      send({ type: "react", emoji: t.dataset.emoji });
      buzz(15);
      return;
    }
    if (t.dataset.flag) {
      send({ type: "flag", kind: t.dataset.flag });
      buzz(t.dataset.flag === "red" ? [40, 40, 40] : 25);
      return;
    }
    if (t.dataset.dismiss !== undefined) {
      S.whispers.splice(+t.dataset.dismiss, 1);
      renderWhispers();
    }
  });
  app.addEventListener(
    "toggle",
    (e) => {
      const d = e.target;
      if (!d.matches?.(".answer-reveal[data-n]")) return;
      if (d.open) S.openAnswers.add(+d.dataset.n);
      else S.openAnswers.delete(+d.dataset.n);
    },
    true
  );
  app.addEventListener("submit", (e) => {
    if (S.view !== "live") return;
    if (e.target.id === "whisper-form") {
      e.preventDefault();
      const text = e.target.text.value.trim();
      if (!text) return;
      send({ type: "whisper", text });
      e.target.text.value = "";
    }
    if (e.target.id === "suggest-form") {
      e.preventDefault();
      const f = e.target;
      const text = f.text.value.trim();
      if (text.length < 5) return toast("A bit longer please ✍️");
      send({ type: "suggest", text, answer: f.answer.value.trim(), category: f.category.value });
      f.text.value = "";
      f.answer.value = "";
    }
  });
}

// ---------- whose turn is it
function myVoteKey() {
  return isHost() ? "__host" : `crew:${S.me?.name || store.get("name")}`;
}
function myVote(round) {
  return round?.votes?.[myVoteKey()]?.score ?? null;
}
function pendingForMe() {
  return (S.room?.rounds || []).filter((r) => myVote(r) === null);
}

function renderQueueBanner() {
  const el = $("#queue-banner");
  if (!el) return;
  const pending = pendingForMe();
  const total = S.room.rounds.length;
  document.title = pending.length && !isHost() ? `(${pending.length}) Peer Review` : "Peer Review";
  if (!total) {
    el.innerHTML = "";
    return;
  }
  if (!pending.length) {
    el.innerHTML = `<div class="queue-banner done"><span class="big">✨</span><div><b>All caught up!</b><div class="small muted">${isHost() ? "Every question has your score." : "You've reviewed everything. Phone down, live your life 💅"}</div></div></div>`;
    return;
  }
  const n = pending.length;
  const host = isHost();
  el.innerHTML = `
    <div class="queue-banner">
      <span class="big ${n ? "beat" : ""}">${host ? "📝" : "📬"}</span>
      <div class="grow">
        <b>${n} question${n === 1 ? "" : "s"} ${host ? "to fill in" : "waiting for your review"}</b>
        <div class="small muted">${host ? "Gist + your score, all in one go" : "Rate them all in one quick swipe-through"}</div>
      </div>
      <button class="btn sm primary" id="queue-btn">${host ? "Fill in" : "Review"} ▶</button>
    </div>`;
}

function roundStatus(r) {
  const s = scoreRound(r);
  const mine = myVote(r);
  if (isHost()) {
    if (mine === null && !r.gist) return `<span class="status-chip todo">📝 to fill in</span>`;
    if (mine === null) return `<span class="status-chip todo">⭐ needs your score</span>`;
    if (!r.gist) return `<span class="status-chip">💬 no gist</span>`;
    return `<span class="status-chip ok">✅ ${s.n} review${s.n === 1 ? "" : "s"}</span>`;
  }
  if (mine === null) return `<span class="status-chip todo">👀 not reviewed</span>`;
  return `<span class="status-chip ok">✅ you said ${mine}</span>`;
}

function renderRounds() {
  const el = $("#rounds");
  if (!el) return;
  const rounds = [...S.room.rounds].reverse();
  if (!rounds.length) {
    el.innerHTML = `
      <div class="qcard empty">
        <div style="font-size:2.6rem" class="beat">🃏</div>
        <p class="qtext" style="font-size:1.2rem">${isHost() ? "Draw one question, or deal a hand of 5 to ask over the evening 💫" : `Waiting for ${esc(S.room.hostName)} to draw a question…`}</p>
      </div>`;
    return;
  }
  const latestN = rounds[0].n;
  el.innerHTML = rounds
    .map((r) => {
      const q = r.q;
      const fresh = !S.seen.has(r.n);
      const big = r.n === latestN;
      const cls = q.chaos ? "chaos" : `cat-${q.category}`;
      const s = scoreRound(r);
      const votes = Object.values(r.votes || {});
      const line = s.combined !== null ? reviewer2For(s.combined, r.n * 7 + Math.round(s.combined)) : null;
      return `
      <div class="qcard ${cls} ${big ? "" : "compact"} ${fresh ? "flip-in" : ""}">
        <span class="sticker ${q.chaos ? "" : CAT_STICKER[q.category] || ""}">${q.chaos ? "⚡ CHAOS CARD" : `${CAT_EMOJI[q.category] || "❓"} ${esc(q.category)}`}</span>
        <span class="num">#${r.n}</span>
        <div class="qtext">${esc(q.text)}</div>
        ${q.answer ? `<details class="answer-reveal" data-n="${r.n}" ${S.openAnswers.has(r.n) ? "open" : ""}><summary>🤫 There's a right answer. Tap to reveal</summary><div>✅ ${esc(q.answer)}</div></details>` : ""}
        ${r.gist ? `<div class="gist-bubble" style="margin-top:16px"><span class="small muted" style="font-weight:700">Their answer, roughly:</span><br>${esc(r.gist)}</div>` : ""}
        ${votes.length ? `
          <div class="votes" style="margin-top:12px">${votes
            .sort((a, b) => (b.host ? 1 : 0) - (a.host ? 1 : 0))
            .map((v) => `<span class="vote-chip ${v.host ? "host" : ""}">${v.host ? "💘 " : ""}${esc(v.name)} <b>${v.score}</b> ${FACES[v.score]}</span>`)
            .join("")}</div>
          ${votes.filter((v) => v.note).map((v) => `<div class="vote-note">🗒️ <b>${esc(v.name)}:</b> ${esc(v.note)}</div>`).join("")}
          ${line && big ? `<div class="reviewer2" style="margin-top:10px"><span class="av">🧐</span><div><b>Reviewer 2:</b> ${esc(line)}</div></div>` : ""}` : ""}
        <div class="qfoot">
          ${roundStatus(r)}
          ${s.combined !== null ? `<span class="display" style="font-weight:800">${fmt(s.combined)}/10</span>` : ""}
          <button class="btn sm ${myVote(r) === null ? "primary" : ""}" data-review="${r.n}">${myVote(r) === null ? (isHost() ? "Fill in" : "Rate") : "Edit"}</button>
        </div>
      </div>`;
    })
    .join("");
  const hadAny = S.seen.size > 0;
  rounds.forEach((r) => {
    if (!S.seen.has(r.n) && hadAny && !isHost()) buzz(40);
    S.seen.add(r.n);
  });
}

function renderPeople() {
  const el = $("#people");
  if (!el) return;
  const online = S.room.online || [];
  const seen = new Set();
  const uniq = online.filter((p) => (seen.has(p.name + p.role) ? false : seen.add(p.name + p.role)));
  el.innerHTML = uniq.length
    ? uniq
        .map((p) => `<span class="person"><span class="dot" style="background:${p.role === "host" ? "var(--pink)" : "var(--lilac)"}">${p.role === "host" ? "💘" : "🔬"}</span>${esc(p.name)}</span>`)
        .join("")
    : `<span class="small muted">Nobody here yet…</span>`;
}

function renderVibe() {
  const el = $("#vibe");
  if (!el) return;
  const v = S.room.vibe;
  const { verdict, emoji } = verdictFor(v);
  const left = v === null ? 50 : Math.max(3, Math.min(97, v * 10));
  const existing = $(".vibe-heart", el);
  if (existing) {
    existing.style.left = left + "%";
    $(".vibe-score", el).textContent = fmt(v);
    $("#vibe-verdict").textContent = `${emoji} ${verdict}`;
    return;
  }
  el.innerHTML = `
    <div class="row spread">
      <h3>Rizz-o-meter™</h3>
      <span class="vibe-score">${fmt(v)}</span>
    </div>
    <div class="vibe-track"><span class="vibe-heart beat" style="left:${left}%">💖</span></div>
    <div class="small" style="font-weight:700" id="vibe-verdict">${emoji} ${esc(verdict)}</div>`;
}

function renderFlags() {
  const el = $("#flags");
  if (!el) return;
  const f = S.room.flags;
  el.innerHTML = `
    <button class="flag-btn red" data-flag="red">🚩 Red flag <span class="count">${f.red}</span></button>
    <button class="flag-btn green" data-flag="green">💚 Green flag <span class="count">${f.green}</span></button>`;
}

function renderWhispers() {
  const el = $("#whispers");
  if (!el) return;
  el.innerHTML = S.whispers
    .map((w, i) => `<div class="whisper"><span>🤫</span><div><b>${esc(w.name)}:</b> ${esc(w.text)}</div><button class="x" data-dismiss="${i}" aria-label="Dismiss">✕</button></div>`)
    .join("");
}

// ---------- the review sheet: one question at a time, works for 1 or a whole queue
function openSheet(ns) {
  ns = ns.filter((n) => S.room.rounds.some((r) => r.n === n));
  if (!ns.length) return toast("Nothing to review right now ✨");
  closeSheet();
  const el = document.createElement("div");
  el.className = "overlay sheet-overlay";
  el.innerHTML = `<div class="sheet card" role="dialog" aria-modal="true"></div>`;
  document.body.appendChild(el);
  el.addEventListener("click", (e) => {
    if (e.target === el) closeSheet();
  });
  S.sheet = { el, queue: ns, i: 0, saved: 0, batch: ns.length > 1 };
  renderSheetStep();
}

function closeSheet() {
  S.sheet?.el.remove();
  S.sheet = null;
}

function renderSheetStep() {
  const sh = S.sheet;
  if (!sh) return;
  const box = $(".sheet", sh.el);
  // skip anything that was discarded meanwhile
  while (sh.i < sh.queue.length && !S.room.rounds.some((r) => r.n === sh.queue[sh.i])) sh.i++;
  if (sh.i >= sh.queue.length) return finishSheet();
  const r = S.room.rounds.find((x) => x.n === sh.queue[sh.i]);
  const q = r.q;
  const host = isHost();
  const mine = myVote(r);
  const v = mine || 6;
  const last = sh.i === sh.queue.length - 1;
  box.innerHTML = `
    <div class="row spread">
      <div class="dots">${sh.queue.map((_, i) => `<i class="${i < sh.i ? "done" : i === sh.i ? "now" : ""}"></i>`).join("")}</div>
      <button class="icon-btn" id="sheet-close" aria-label="Close" style="width:36px;height:36px;font-size:1rem">✕</button>
    </div>
    <p class="small muted" style="font-weight:700;margin:10px 0 4px">${sh.batch ? `Question ${sh.i + 1} of ${sh.queue.length}` : `Question #${r.n}`} · ${q.chaos ? "⚡ Chaos" : `${CAT_EMOJI[q.category] || ""} ${esc(q.category)}`}</p>
    <div class="qtext" style="font-size:1.35rem">${esc(q.text)}</div>
    ${q.answer ? `<details class="answer-reveal"><summary>🤫 Reveal the right answer</summary><div>✅ ${esc(q.answer)}</div></details>` : ""}
    ${host
      ? `<label class="field" style="margin-top:14px"><span>📝 What did they say? (for your reviewers)</span>
           <input class="input" id="sheet-gist" maxlength="200" value="${esc(r.gist || "")}" placeholder="said ketchup, defended it with his life" autocomplete="off" /></label>`
      : r.gist
        ? `<div class="gist-bubble" style="margin-top:18px"><span class="small muted" style="font-weight:700">Their answer, roughly:</span><br>${esc(r.gist)}</div>`
        : `<p class="small muted" style="margin-top:14px">💬 No gist yet. Rate on vibes alone, or skip and come back later.</p>`}
    <div class="rate" style="margin-top:12px">
      <div class="rate-face" id="rate-face">${FACES[v]}</div>
      <div class="rate-num"><span id="rate-num">${v}</span>/10 · <span id="rate-label">${FACE_LABELS[v]}</span></div>
      <input type="range" min="1" max="10" step="1" value="${v}" class="slider" id="rate-slider" aria-label="Score" />
    </div>
    ${host ? "" : `<input class="input" id="sheet-note" maxlength="80" value="${esc(r.votes?.[myVoteKey()]?.note || "")}" placeholder="🗒️ Add a note for the report (optional)" autocomplete="off" />`}
    <div class="sheet-meta small muted center" id="sheet-meta"></div>
    <div class="row" style="margin-top:10px">
      ${host && !Object.keys(r.votes).length ? `<button class="btn sm ghost" id="sheet-discard" title="Remove this question">🗑️ Didn't ask</button>` : `<button class="btn sm ghost" id="sheet-skip">Skip</button>`}
      <button class="btn primary grow" id="sheet-save">${last ? (sh.batch ? "Finish 🎉" : "Lock it in 💘") : "Save & next →"}</button>
    </div>`;
  updateSheetMeta();

  const slider = $("#rate-slider", box);
  slider.oninput = () => {
    const val = +slider.value;
    $("#rate-num", box).textContent = val;
    $("#rate-label", box).textContent = FACE_LABELS[val];
    const face = $("#rate-face", box);
    face.textContent = FACES[val];
    face.classList.remove("pop");
    void face.offsetWidth;
    face.classList.add("pop");
    buzz(8);
  };
  $("#sheet-close", box).onclick = closeSheet;
  const skip = $("#sheet-skip", box);
  if (skip) skip.onclick = () => nextSheetStep();
  const discard = $("#sheet-discard", box);
  if (discard)
    discard.onclick = () => {
      send({ type: "discard", n: r.n });
      toast("Question binned 🗑️");
      nextSheetStep();
    };
  $("#sheet-save", box).onclick = (e) => {
    const val = +slider.value;
    if (host) {
      const gist = $("#sheet-gist", box).value.trim();
      if (gist !== (r.gist || "")) send({ type: "gist", n: r.n, text: gist });
    }
    send({ type: "vote", n: r.n, score: val, quiet: sh.batch, note: $("#sheet-note", box)?.value.trim() || "" });
    sh.saved++;
    const rect = e.currentTarget.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top, 10, val <= 3 ? ["💀", "🫠", "🚩"] : HEARTS);
    if (val >= 9) confetti(20);
    nextSheetStep();
  };
  if (host) setTimeout(() => $("#sheet-gist", box)?.focus({ preventScroll: true }), 50);
}

function nextSheetStep() {
  if (!S.sheet) return;
  S.sheet.i++;
  renderSheetStep();
}

function updateSheetMeta() {
  const el = S.sheet && $("#sheet-meta", S.sheet.el);
  if (!el) return;
  const r = S.room.rounds.find((x) => x.n === S.sheet.queue[S.sheet.i]);
  const others = Object.values(r?.votes || {}).filter((v) => v.name !== S.me?.name || v.host !== isHost());
  el.textContent = others.length ? `Already rated by ${others.map((v) => v.name).join(", ")}` : "";
}

function finishSheet() {
  const sh = S.sheet;
  closeSheet();
  if (!sh?.saved) return;
  if (sh.batch) {
    confetti(40);
    toast(isHost() ? `Filled in ${sh.saved} question${sh.saved === 1 ? "" : "s"}! Back to the date 💃` : `Reviewed ${sh.saved}! You're all caught up ✨`);
    if (!isHost()) send({ type: "caughtup", count: sh.saved });
  }
  if (!isHost()) {
    saveSnapshot();
    $("#digest") && ($("#digest").innerHTML = "");
  }
}


// ---------- "while you were away" digest (for reviewers who put their phone down)
function snapshotKey() {
  return `seen:${S.code}:${store.get("name")}`;
}
function saveSnapshot() {
  if (!S.room || isHost() || S.room.status !== "live") return;
  store.set(
    snapshotKey(),
    JSON.stringify({ rounds: S.room.rounds.length, maxN: Math.max(0, ...S.room.rounds.map((r) => r.n)), red: S.room.flags.red, green: S.room.flags.green, vibe: S.room.vibe, at: Date.now() })
  );
}
function showDigest() {
  const el = $("#digest");
  if (!el || !S.room) return;
  let snap = null;
  try { snap = JSON.parse(store.get(snapshotKey()) || "null"); } catch {}
  if (!snap) return saveSnapshot();
  const r = S.room;
  const fresh = r.rounds.filter((x) => x.n > snap.maxN).length;
  const red = r.flags.red - snap.red;
  const green = r.flags.green - snap.green;
  const items = [];
  if (fresh) items.push(`🃏 <b>${fresh}</b> new question${fresh === 1 ? "" : "s"}`);
  if (red > 0) items.push(`🚩 <b>${red}</b> new red flag${red === 1 ? "" : "s"}${red >= 3 ? " (!!!)" : ""}`);
  if (green > 0) items.push(`💚 <b>${green}</b> new green flag${green === 1 ? "" : "s"}`);
  if (r.vibe !== null && snap.vibe !== null && Math.abs(r.vibe - snap.vibe) >= 0.1)
    items.push(`${r.vibe > snap.vibe ? "📈" : "📉"} Rizz-o-meter <b>${fmt(snap.vibe)} → ${fmt(r.vibe)}</b>`);
  if (!items.length) return;
  const mins = Math.max(1, Math.round((Date.now() - snap.at) / 60000));
  const pending = pendingForMe().length;
  el.innerHTML = `
    <div class="card digest">
      <div class="row spread"><h3>👋 While you were away</h3><span class="small muted">${mins < 60 ? `${mins} min` : `${Math.round(mins / 60)} h`}</span></div>
      <ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>
      <div class="row" style="margin-top:12px">
        ${pending ? `<button class="btn primary grow" id="queue-btn">Catch up on ${pending} ▶</button>` : ""}
        <button class="btn sm ghost" id="digest-ok">Got it</button>
      </div>
    </div>`;
  $("#digest-ok", el).onclick = () => {
    el.innerHTML = "";
    saveSnapshot();
  };
}
document.addEventListener("visibilitychange", () => {
  if (S.view !== "live" || isHost()) return;
  if (document.visibilityState === "hidden") {
    if (!$("#digest")?.innerHTML) saveSnapshot();
  } else showDigest();
});
window.addEventListener("pagehide", () => {
  if (S.view === "live" && !isHost() && !$("#digest")?.innerHTML) saveSnapshot();
});

// ---------- host actions
async function loadDeck() {
  if (S.deck?.length) return S.deck;
  try {
    S.deck = await api("/api/questions");
  } catch (err) {
    if (err.status === 401) throw err;
    S.deck = [];
  }
  if (!S.deck.length) {
    toast("Using the backup deck 🛟");
    return BACKUP_DECK;
  }
  return S.deck;
}

async function drawQuestions(count, btn) {
  btn.disabled = true;
  let deck;
  try {
    deck = await loadDeck();
  } catch (err) {
    btn.disabled = false;
    return toast(err.status === 401 ? "Set the crew password on the home page 🔐" : err.message);
  }
  const r = S.room;
  const asked = new Set(r.rounds.map((x) => x.q.text));
  let pool = deck.filter((d) => !asked.has(d.text));
  if (pool.length < count) {
    pool = deck.filter((d) => !pool.includes(d)).concat(pool);
    toast("You've asked nearly everything! Reshuffling 🔁");
  }
  const qs = [];
  let chaosUsed = r.rounds[r.rounds.length - 1]?.q?.chaos || !r.rounds.length;
  while (qs.length < count && pool.length) {
    if (!chaosUsed && Math.random() < 0.15) {
      qs.push({ id: null, text: pick(CHAOS), category: "Chaos", chaos: true });
      chaosUsed = true;
      continue;
    }
    const i = Math.floor(Math.random() * pool.length);
    const d = pool.splice(i, 1)[0];
    qs.push({ id: d.id, text: d.text, category: d.category, chaos: false, answer: d.answer || null });
  }

  if (count === 1) {
    // slot-machine shuffle on a placeholder card
    const wrap = $("#rounds");
    const ph = document.createElement("div");
    ph.className = "qcard shuffling";
    ph.innerHTML = `<div class="qtext"></div>`;
    wrap.prepend(ph);
    const txt = $(".qtext", ph);
    const start = performance.now();
    await new Promise((resolve) => {
      const tick = () => {
        txt.textContent = pick(deck).text;
        if (performance.now() - start < 900) setTimeout(tick, 70);
        else resolve();
      };
      tick();
    });
    ph.remove();
  } else {
    const rect = btn.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top, 16, ["🃏", ...HEARTS]);
    toast(`🃏 Dealt ${qs.length}. Ask them whenever, fill them in later`);
  }
  send({ type: "draw", qs });
  buzz(30);
  if (qs.some((q) => q.chaos)) {
    confetti(20, ["⚡", "🌪️", "🎲", "💥"]);
    toast("⚡ CHAOS CARD in there! Do it together ⚡");
  }
  if (btn.id === "draw-btn") btn.textContent = pick(DRAW_LABELS);
  btn.disabled = false;
  window.scrollTo({ top: $("#rounds").offsetTop - 80, behavior: "smooth" });
}

function shareInvite() {
  const url = `${location.origin}/#/room/${S.room.code}`;
  const text = `Join the review panel for my date with ${S.room.dateName} 💘 Code: ${S.room.code}`;
  if (navigator.share) navigator.share({ title: "Peer Review", text, url }).catch(() => {});
  else navigator.clipboard?.writeText(`${text}\n${url}`).then(() => toast("Invite link copied 📋💖"));
}

function bindHostTopbar() {
  $("#stealth-btn").onclick = enterStealth;
  const sos = $("#sos-btn");
  let timer = null;
  const start = (e) => {
    e.preventDefault();
    sos.classList.add("holding");
    timer = setTimeout(() => {
      sos.classList.remove("holding");
      send({ type: "sos" });
      buzz([100, 50, 100]);
      toast("🚨 SOS sent. Help is on the way 🦸‍♀️");
    }, 900);
  };
  const stop = () => {
    clearTimeout(timer);
    sos.classList.remove("holding");
  };
  sos.addEventListener("pointerdown", start);
  sos.addEventListener("pointerup", stop);
  sos.addEventListener("pointerleave", stop);
  sos.addEventListener("click", () => toast("Hold the SOS button for 1 second 🚨"));
}

function enterStealth() {
  const el = document.createElement("div");
  el.className = "stealth";
  const hrs = new Date().getHours();
  const temp = Math.round(rand(8, 14));
  el.innerHTML = `
    <div class="city">London</div>
    <div class="temp">${temp}°</div>
    <div class="cond">Light drizzle</div>
    <div class="small" style="opacity:.8;margin-top:4px">H:${temp + 2}° L:${temp - 4}°</div>
    <div class="hours">
      ${Array.from({ length: 6 }, (_, i) => `<div><span>${(hrs + i) % 24}</span><span>${pick(["🌧️", "☁️", "🌦️", "☁️"])}</span><span>${temp - Math.floor(i / 2)}°</span></div>`).join("")}
    </div>
    <div class="hint">double-tap to return</div>`;
  let last = 0;
  el.addEventListener("pointerdown", () => {
    const now = Date.now();
    if (now - last < 350) el.remove();
    last = now;
  });
  document.body.appendChild(el);
}

// ---------- incoming effects
function onFx(m) {
  const meName = S.me?.name;
  switch (m.kind) {
    case "draw":
      if (!isHost()) toast(m.count > 1 ? `🃏 ${S.room?.hostName} dealt ${m.count} questions. Review them whenever!` : `🎲 New question from ${S.room?.hostName}`);
      break;
    case "caughtup":
      if (m.name !== S.me?.name) toast(`✨ ${m.name} reviewed ${m.count} question${m.count === 1 ? "" : "s"} in one go`);
      floater("📬", m.name);
      break;
    case "join":
      if (m.name !== meName) toast(m.role === "host" ? `💘 ${m.name} is live` : `🔬 ${m.name} joined the review panel`);
      break;
    case "vote":
      floater(m.score >= 7 ? "💘" : m.score <= 3 ? "💀" : "💗", `${m.name}: ${m.score}`);
      if (m.score >= 9) confetti(20, HEARTS);
      if (m.score <= 2) shake();
      break;
    case "flag":
      if (m.flag === "red") {
        floater("🚩", m.name);
        floater("🚩");
        shake();
      } else {
        floater("💚", m.name);
        confetti(14, ["💚", "🌿", "✅"]);
      }
      break;
    case "react":
      floater(m.emoji, m.name);
      break;
    case "whisper":
      S.whispers.unshift({ name: m.name, text: m.text });
      S.whispers = S.whispers.slice(0, 4);
      renderWhispers();
      buzz(30);
      break;
    case "suggested":
      S.deck = null; // reload so it can be drawn
      toast(`✍️ ${m.name} added a question to the deck`);
      break;
    case "suggest-sent":
      toast(pick(["Question submitted 💘", "Into the deck it goes 🃏", "Reviewer 2 is intrigued 🧐"]));
      confetti(12, HEARTS);
      break;
    case "suggest-failed":
      toast("Couldn't save that one, try again 💔");
      break;
    case "whisper-sent":
      toast("Whisper delivered 🤫💌");
      break;
    case "sos":
      showSOS(m.name);
      break;
    case "sos-ack":
      toast(`🦸‍♀️ ${m.name} is calling you NOW`, 4000);
      buzz([60, 40, 60]);
      break;
    case "review":
      if (!isHost()) {
        toast(`📚 ${S.room?.hostName} updated the book review`);
        confetti(14, ["📚", "⭐", "✏️"]);
      }
      break;
  }
}

function showSOS(name) {
  if ($(".sos-overlay")) return;
  const o = document.createElement("div");
  o.className = "overlay sos-overlay";
  o.innerHTML = `
    <div class="stack">
      <h1>🚨 SOS 🚨</h1>
      <h2>${esc(name)} needs rescuing!</h2>
      <p>Call her with a fake emergency. Your goldfish is unwell. Your flat is flooding. Improvise.</p>
      <button class="btn big block" id="ack">I'm calling her! 📞</button>
    </div>`;
  document.body.appendChild(o);
  buzz([300, 100, 300, 100, 300]);
  $("#ack", o).onclick = () => {
    send({ type: "sos-ack" });
    o.remove();
  };
}

// ---------------------------------------------------------------- BOOK REVIEW (of the date, by the person on it)
const RV_SCALES = [
  ["bread", "🍞", "Bread knowledge"],
  ["retriever", "🐶", "Golden retriever energy"],
  ["villain", "🦹", "Villain arc potential"],
  ["mum", "👵", "Mum approval odds"],
  ["zombie", "🧟", "Zombie apocalypse survival"],
  ["textback", "📱", "Text-back speed"],
  ["totebag", "👜", "Tote bag energy"],
  ["ducks", "🦆", "Would feed ducks with you"],
  ["karaoke", "🎤", "Karaoke commitment"],
  ["map", "🧭", "Can read a map"],
];
const RV_CHOICES = {
  genre: [["Romcom", "💕"], ["Slow burn", "🔥"], ["Thriller", "🔪"], ["Cosy mystery", "🕵️"], ["Horror", "👻"], ["Fantasy epic", "🐉"], ["Self-help", "🧘"], ["IKEA instructions", "🔧"], ["Choose your own adventure", "🎲"], ["Tragedy", "🎭"]],
  shelf: [["Re-reading immediately", "💌"], ["Lending to a friend", "🤝"], ["Did not finish", "🛑"], ["Charity shop donation", "🛍️"], ["Burn after reading", "🔥"]],
  bestRead: [["On a beach", "🏖️"], ["In the bath", "🛁"], ["At 3am", "🌙"], ["On a long train", "🚂"], ["Never", "🙅‍♀️"]],
  cover: [["Better than the cover", "📖✨"], ["Exactly as advertised", "📦"], ["Should've judged it by the cover", "🫣"]],
};
const RV_LABEL = { genre: "Genre", shelf: "Shelf", bestRead: "Best read", cover: "Cover vs contents" };
const emojiFor = (group, v) => RV_CHOICES[group].find(([x]) => x === v)?.[1] || "";
const RV_SILLY_NOTES = [
  "p.3: ordered a 'flat white, but make it fun'.",
  "p.17: plot twist. Owns a kayak.",
  "p.29: mentioned their ex. Twice. Foreshadowing?",
  "p.44: surprisingly good at mini golf.",
  "p.51: called the waiter 'boss'. Noted.",
  "p.68: laughed at my joke before the punchline. Suspicious.",
  "p.80: knows the difference between a croissant and a pain au chocolat.",
];

function timeAgo(sec) {
  const m = Math.max(0, Math.round((Date.now() / 1000 - sec) / 60));
  if (m < 2) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

function starsHTML(n, max = 5) {
  return `<span class="stars" aria-label="${n || 0} out of ${max} stars">${"★".repeat(n || 0)}<span class="off">${"★".repeat(max - (n || 0))}</span></span>`;
}
function pipsHTML(icon, n) {
  return `<span class="pips">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? "" : "off"}">${icon}</i>`).join("")}</span>`;
}

function hasReview(rv) {
  return !!(rv && (rv.stars || rv.blurb || rv.quote || rv.notes?.length || Object.keys(rv.scales || {}).length || rv.genre || rv.shelf));
}

function bookReviewHTML(rv, { dateName, hostName }) {
  if (!hasReview(rv)) return "";
  const scales = RV_SCALES.filter(([k]) => rv.scales?.[k]);
  const facts = ["bestRead", "cover"].filter((k) => rv[k]);
  return `
    <div class="book">
      <div class="book-cover">
        <div class="spine"></div>
        <div class="book-inner">
          ${rv.genre ? `<span class="sticker flat lilac">${emojiFor("genre", rv.genre)} ${esc(rv.genre)}</span>` : ""}
          <h2 class="book-title">${esc(rv.title || dateName)}</h2>
          <p class="book-by">a review by ${esc(hostName)}</p>
          ${rv.stars ? `<div class="book-stars">${starsHTML(rv.stars)}</div>` : ""}
          ${rv.shelf ? `<span class="shelf-stamp">${emojiFor("shelf", rv.shelf)} ${esc(rv.shelf)}</span>` : ""}
        </div>
      </div>
      ${rv.quote ? `<blockquote class="pull-quote">“${esc(rv.quote)}”<cite>— ${esc(dateName)}, actually said this</cite></blockquote>` : ""}
      ${rv.blurb ? `<div class="book-blurb"><h3>The review</h3><p>${esc(rv.blurb).replace(/\n/g, "<br>")}</p></div>` : ""}
      ${rv.notes?.length ? `<div class="margin-notes"><h3>Notes in the margins ✏️</h3>${rv.notes.map((n, i) => `<div class="margin-note" style="--tilt:${[-2, 1.5, -1, 2, -1.5][i % 5]}deg">${esc(n)}</div>`).join("")}</div>` : ""}
      ${scales.length ? `<div class="scales"><h3>Very scientific ratings</h3>${scales.map(([k, icon, label]) => `<div class="scale-row"><span>${esc(label)}</span>${pipsHTML(icon, rv.scales[k])}</div>`).join("")}</div>` : ""}
      ${facts.length || rv.fansOf ? `<div class="book-facts">${facts.map((k) => `<div><b>${RV_LABEL[k]}</b>${emojiFor(k, rv[k])} ${esc(rv[k])}</div>`).join("")}${rv.fansOf ? `<div><b>For fans of</b>${esc(rv.fansOf)}</div>` : ""}</div>` : ""}
      ${rv.warnings?.length ? `<div class="warnings"><b>⚠️ Content warnings:</b> ${rv.warnings.map((w) => `<span class="warn-chip">${esc(w)}</span>`).join("")}</div>` : ""}
    </div>`;
}

function renderReviewCard() {
  const el = $("#review-card");
  if (!el || !S.room) return;
  const rv = S.room.review;
  const host = isHost();
  if (!hasReview(rv)) {
    el.innerHTML = host
      ? `<div class="card book-cta"><div class="row"><span style="font-size:2.2rem">📚</span><div class="grow"><h3>Write their book review</h3><p class="small muted" style="margin:2px 0 0">Stars, genre, notes in the margins and some very strange categories.</p></div></div><button class="btn lilac block" id="review-btn" style="margin-top:12px">Start reviewing ✍️</button></div>`
      : "";
    return;
  }
  el.innerHTML = `
    <div class="card book-mini">
      <div class="row spread"><h3>📚 ${host ? "Your" : `${esc(S.room.hostName)}'s`} book review</h3>${rv.stars ? starsHTML(rv.stars) : ""}</div>
      <p class="small" style="margin:6px 0 0">${[rv.genre && `${emojiFor("genre", rv.genre)} ${esc(rv.genre)}`, rv.shelf && `${emojiFor("shelf", rv.shelf)} ${esc(rv.shelf)}`].filter(Boolean).join(" · ") || "Draft in progress…"}</p>
      ${rv.quote ? `<p class="small muted" style="margin:6px 0 0">“${esc(rv.quote)}”</p>` : ""}
      <div class="row" style="margin-top:12px">
        ${S.room.reportId ? `<a class="btn sm" href="#/report/${S.room.reportId}">Read it in full 📖</a>` : ""}
        ${host ? `<button class="btn sm lilac" id="review-btn">Edit ✍️</button>` : ""}
      </div>
    </div>`;
}

function openReviewEditor() {
  const r = S.room;
  const d = JSON.parse(JSON.stringify(r.review || {}));
  d.scales = d.scales || {};
  const chipGroup = (group) => `
    <div class="field"><span class="lbl">${RV_LABEL[group]}</span>
      <div class="pick-chips" data-group="${group}">${RV_CHOICES[group].map(([v, e]) => `<button type="button" class="chip ${d[group] === v ? "on" : ""}" data-v="${esc(v)}">${e} ${esc(v)}</button>`).join("")}</div>
    </div>`;
  const o = document.createElement("div");
  o.className = "overlay sheet-overlay";
  o.innerHTML = `
    <div class="sheet card review-sheet" role="dialog" aria-modal="true">
      <div class="row spread"><h2>📚 Book review</h2><button class="icon-btn" data-close style="width:36px;height:36px;font-size:1rem">✕</button></div>
      <p class="small muted" style="margin:4px 0 14px">Review ${esc(r.dateName)} like a book. Your crew can read it, and it goes on the Hall of Fame.</p>
      <form id="review-form" class="stack">
        <label class="field"><span>Book title</span><input class="input" name="title" maxlength="60" value="${esc(d.title || "")}" placeholder="${esc(r.dateName)}: A Novel" /></label>
        <div class="field"><span class="lbl">Stars</span><div class="star-pick">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" class="${(d.stars || 0) >= n ? "on" : ""}" aria-label="${n} stars">★</button>`).join("")}</div></div>
        ${chipGroup("genre")}
        ${chipGroup("shelf")}
        <label class="field"><span>Pull quote (something they actually said)</span><input class="input" name="quote" maxlength="140" value="${esc(d.quote || "")}" placeholder="I don't really believe in sauce" /></label>
        <label class="field"><span>The review</span><textarea class="input" name="blurb" maxlength="600" placeholder="A gripping page-turner, if the pages were mostly about fantasy football. Strong opening, saggy middle, surprise ending (paid for dessert).">${esc(d.blurb || "")}</textarea></label>
        <label class="field"><span>Notes in the margins (one per line) <button type="button" class="link-btn" id="silly-note">🎲 add a silly one</button></span><textarea class="input" name="notes" maxlength="1000" placeholder="p.12: mentioned his ex. Twice.&#10;p.40: surprisingly good at mini golf">${esc((d.notes || []).join("\n"))}</textarea></label>
        <div class="field"><span class="lbl">Very scientific ratings</span>
          <div class="scale-pick">${RV_SCALES.map(([k, icon, label]) => `
            <div class="scale-row"><span>${esc(label)}</span><span class="pips pick" data-scale="${k}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-n="${n}" class="${(d.scales[k] || 0) >= n ? "" : "off"}">${icon}</button>`).join("")}</span></div>`).join("")}
          </div>
        </div>
        ${chipGroup("bestRead")}
        ${chipGroup("cover")}
        <label class="field"><span>Content warnings (comma separated)</span><input class="input" name="warnings" maxlength="300" value="${esc((d.warnings || []).join(", "))}" placeholder="crypto, gym selfies, owns a kayak" /></label>
        <label class="field"><span>Recommended for fans of…</span><input class="input" name="fansOf" maxlength="80" value="${esc(d.fansOf || "")}" placeholder="beige, podcasts, and saying 'no worries'" /></label>
        <div class="row">
          <button type="button" class="btn sm ghost" id="rv-random" title="Randomise the ratings">🎲 Random</button>
          <button class="btn primary grow">Publish review 📚</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(o);
  const f = $("#review-form", o);
  const close = () => o.remove();
  o.addEventListener("click", (e) => {
    if (e.target === o || e.target.closest("[data-close]")) return close();
    const star = e.target.closest("[data-star]");
    if (star) {
      const n = +star.dataset.star;
      d.stars = d.stars === n ? n - 1 || null : n;
      $$("[data-star]", o).forEach((b) => b.classList.toggle("on", (d.stars || 0) >= +b.dataset.star));
      buzz(10);
      return;
    }
    const chip = e.target.closest(".pick-chips .chip");
    if (chip) {
      const group = chip.parentElement.dataset.group;
      d[group] = d[group] === chip.dataset.v ? null : chip.dataset.v;
      $$(".chip", chip.parentElement).forEach((c) => c.classList.toggle("on", c.dataset.v === d[group]));
      return;
    }
    const pip = e.target.closest(".pips.pick [data-n]");
    if (pip) {
      const k = pip.parentElement.dataset.scale;
      const n = +pip.dataset.n;
      d.scales[k] = d.scales[k] === n ? n - 1 : n;
      $$("[data-n]", pip.parentElement).forEach((b) => b.classList.toggle("off", +b.dataset.n > (d.scales[k] || 0)));
      buzz(8);
      return;
    }
    if (e.target.closest("#rv-random")) {
      RV_SCALES.forEach(([k]) => (d.scales[k] = 1 + Math.floor(Math.random() * 5)));
      $$(".pips.pick", o).forEach((p) => $$("[data-n]", p).forEach((b) => b.classList.toggle("off", +b.dataset.n > d.scales[p.dataset.scale])));
      toast("Ratings randomised. Science! 🧪");
      return;
    }
    if (e.target.closest("#silly-note")) {
      const t = f.notes;
      t.value = (t.value.trim() ? t.value.trim() + "\n" : "") + pick(RV_SILLY_NOTES);
    }
  });
  f.onsubmit = (e) => {
    e.preventDefault();
    send({
      type: "review",
      review: {
        ...d,
        title: f.title.value,
        quote: f.quote.value,
        blurb: f.blurb.value,
        notes: f.notes.value.split("\n"),
        warnings: f.warnings.value.split(","),
        fansOf: f.fansOf.value,
      },
    });
    close();
    confetti(30, ["📚", "✏️", "⭐", ...HEARTS]);
    toast("Review published 📚 The literary world trembles");
  };
}

// ---------------------------------------------------------------- REPORT CARD
function reportHTML(rep, { reportId, live = true } = {}) {
  const decision = rep.score === null ? "WITHDRAWN" : rep.score >= 9 ? "ACCEPTED" : rep.score >= 7.5 ? "MINOR REVISIONS" : rep.score >= 6 ? "MAJOR REVISIONS" : rep.score >= 4.5 ? "REDIRECTED" : rep.score >= 3 ? "DESK REJECT" : "RETRACTED";
  const r2 = reviewer2For(rep.score, (rep.rounds?.length || 0) + Math.round((rep.score || 0) * 3));
  const roundRow = (r) => `
    <div class="round-row">
      <div class="row spread" style="align-items:flex-start">
        <div class="grow"><span class="small muted" style="font-weight:700">#${r.n} ${r.q.chaos ? "⚡ Chaos" : esc(r.q.category)}</span>
          <div style="font-weight:700">${esc(r.q.text)}</div>
          ${r.gist ? `<div class="small muted">💬 ${esc(r.gist)}</div>` : ""}</div>
        <div class="display" style="font-weight:800;font-size:1.3rem">${fmt(r.combined)}</div>
      </div>
      <div class="bar"><i style="width:${(r.combined || 0) * 10}%"></i></div>
      ${(r.votes || []).filter((v) => v.note).map((v) => `<div class="vote-note">🗒️ <b>${esc(v.name)}:</b> ${esc(v.note)}</div>`).join("")}
      <div class="small muted" style="margin-top:4px">Her: ${fmt(r.host)} · Panel: ${fmt(r.crew)} ${r.flags?.red ? `· ${"🚩".repeat(Math.min(5, r.flags.red))}` : ""} ${r.flags?.green ? `· ${"💚".repeat(Math.min(5, r.flags.green))}` : ""}</div>
    </div>`;
  return `
    <div class="card pink report-head">
      <span class="sticker flat">Journal of Romantic Science · Vol. ${new Date(rep.updatedAt || rep.endedAt || Date.now()).getFullYear()}</span>
      ${live ? `<p class="small" style="margin:10px 0 0"><span class="live-dot"></span> Still open: the review continues</p>` : ""}
      <p class="small" style="margin:14px 0 2px;font-weight:700">${esc(rep.hostName)} × ${esc(rep.dateName)}</p>
      <span class="big-emoji">${rep.emoji}</span>
      <div class="score">${fmt(rep.score)}</div>
      <div class="verdict">${esc(rep.verdict)}</div>
      <span class="stamp">${decision}</span>
    </div>
    <div class="stat-grid">
      <div class="stat"><div class="v">${rep.rounds.length}</div><div class="l">questions</div></div>
      <div class="stat"><div class="v">${rep.flags.red}🚩</div><div class="l">red flags</div></div>
      <div class="stat"><div class="v">${rep.flags.green}💚</div><div class="l">green flags</div></div>
      <div class="stat"><div class="v">${rep.crew.length}</div><div class="l">reviewers</div></div>
      <div class="stat"><div class="v">${rep.reactions || 0}</div><div class="l">reactions</div></div>
      <div class="stat"><div class="v">${rep.minutes}m</div><div class="l">duration</div></div>
    </div>
    ${bookReviewHTML(rep.review, rep)}
    ${r2 ? `<div class="reviewer2"><span class="av">🧐</span><div><b>Reviewer 2's comments so far:</b> ${esc(r2)}</div></div>` : ""}
    ${rep.best ? `<div class="card mint"><span class="sticker mint">🏅 Best-cited answer</span><p style="font-weight:700;margin:12px 0 4px">${esc(rep.best.q.text)}</p>${rep.best.gist ? `<p class="small" style="margin:0">💬 ${esc(rep.best.gist)}</p>` : ""}<p class="display" style="font-weight:800;margin:6px 0 0">${fmt(rep.best.combined)}/10</p></div>` : ""}
    ${rep.worst ? `<div class="card" style="background:#ffd1d1"><span class="sticker pink">🫠 Most controversial</span><p style="font-weight:700;margin:12px 0 4px">${esc(rep.worst.q.text)}</p>${rep.worst.gist ? `<p class="small" style="margin:0">💬 ${esc(rep.worst.gist)}</p>` : ""}<p class="display" style="font-weight:800;margin:6px 0 0">${fmt(rep.worst.combined)}/10</p></div>` : ""}
    ${rep.rounds.length ? `<div class="card"><h3>Full findings</h3>${rep.rounds.map(roundRow).join("")}</div>` : ""}
    ${rep.crew.length ? `<p class="center small muted">Peer reviewed by ${rep.crew.map(esc).join(", ")} 🔬</p>` : ""}
    <div class="row wrap" style="justify-content:center">
      ${rep.code ? (store.get("host:" + rep.code) ? `<a class="btn lilac" href="#/host/${esc(rep.code)}">💘 Back to my date</a>` : `<a class="btn lilac" href="#/room/${esc(rep.code)}">🔬 Open the live room</a>`) : ""}
      <button class="btn primary" id="share-report">Share report 💌</button>
      <a class="btn mint" href="#/fame">Hall of Fame 🏆</a>
      <a class="btn" href="#/">Home 🏠</a>
    </div>`;
}

function bindReport(rep, reportId, celebrate = true) {
  const btn = $("#share-report");
  if (!btn) return;
  btn.onclick = () => {
    const url = reportId ? `${location.origin}/#/report/${reportId}` : location.href;
    const text = `🔬💘 PEER REVIEW: ${rep.hostName} × ${rep.dateName}\nScore: ${fmt(rep.score)}/10 ${rep.emoji}\n${rep.verdict}\n🚩${rep.flags.red} 💚${rep.flags.green}`;
    if (navigator.share) navigator.share({ title: "Peer Review report", text, url }).catch(() => {});
    else navigator.clipboard?.writeText(`${text}\n${url}`).then(() => toast("Report copied 📋💖"));
  };
  if (celebrate && rep.score >= 7.5) setTimeout(() => confetti(50), 300);
}

async function viewReport(id) {
  S.view = "report";
  app.innerHTML = `<div class="center" style="margin-top:30vh"><div class="beat" style="font-size:3rem">📜</div></div>`;
  try {
    const row = await api(`/api/dates/${encodeURIComponent(id)}`);
    const draw = (row, first) => {
      const y = window.scrollY;
      app.innerHTML = `
        <div class="topbar"><a class="icon-btn" href="#/fame">←</a><div class="title"><h2>Report #${esc(id)}</h2><span class="conn small">live</span></div></div>
        <div class="stack">${reportHTML(row.report, { reportId: row.id })}
          ${!store.get("host:" + row.code) ? `<p class="center small"><a href="#/host/${esc(row.code)}" class="muted">I'm the one on this date 💘</a></p>` : ""}
        </div>`;
      bindReport(row.report, row.id, first);
      if (!first) window.scrollTo(0, y);
    };
    draw(row, true);
    let last = JSON.stringify(row.report);
    S.poll = setInterval(async () => {
      if (S.view !== "report" || document.hidden) return;
      const fresh = await api(`/api/dates/${encodeURIComponent(id)}`).catch(() => null);
      const sig = fresh && JSON.stringify(fresh.report);
      if (fresh && sig !== last) {
        last = sig;
        draw(fresh, false);
      }
    }, 15000);
  } catch (err) {
    app.innerHTML = `<div class="stack" style="margin-top:20px">${passCardHTML()}<div class="card center"><h2>${err.status === 401 ? "🔐 Crew only" : "💔 Report not found"}</h2><a class="btn" href="#/" style="margin-top:12px">Home</a></div></div>`;
    bindPass(() => route());
  }
}

// ---------------------------------------------------------------- DECK
async function viewDeck() {
  S.view = "deck";
  let filter = "All";
  app.innerHTML = `
    <div class="topbar"><a class="icon-btn" href="#/">🏠</a><div class="title"><h2>Question deck 🃏</h2></div></div>
    <div class="stack">
      ${passCardHTML()}
      <div class="card sun">
        <form id="add-form" class="stack">
          <h3>Write a strange question ✍️</h3>
          <textarea class="input" name="text" maxlength="300" placeholder="If you were a soup, what soup would you be and why?" required></textarea>
          <div class="row">
            <select class="input" name="category" style="flex:1">${CATEGORIES.map((c) => `<option>${c}</option>`).join("")}</select>
            <input class="input" name="author" maxlength="40" placeholder="by…" value="${esc(store.get("author") || store.get("name") || "")}" style="flex:1" />
          </div>
          <input class="input" name="answer" maxlength="200" placeholder="Right answer, if there is one (optional) 🐋" autocomplete="off" />
          <button class="btn primary block">Add to deck 💘</button>
        </form>
      </div>
      <div class="chips" id="chips"></div>
      <div class="card" id="qlist"><p class="muted center">Shuffling…</p></div>
    </div>`;
  bindPass(() => route());

  let deck = [];
  const renderList = () => {
    $("#chips").innerHTML = ["All", ...CATEGORIES]
      .map((c) => `<button class="chip ${c === filter ? "on" : ""}" data-cat="${c}">${c === "All" ? "✨ All" : `${CAT_EMOJI[c]} ${c}`} <span class="muted">${c === "All" ? deck.length : deck.filter((q) => q.category === c).length}</span></button>`)
      .join("");
    const list = filter === "All" ? deck : deck.filter((q) => q.category === filter);
    $("#qlist").innerHTML = list.length
      ? list
          .map((q) => {
            const a = q.score_count ? q.score_total / q.score_count : null;
            return `
            <div class="qitem">
              <div style="font-size:1.4rem">${CAT_EMOJI[q.category] || "❓"}</div>
              <div class="grow">
                <div style="font-weight:600">${esc(q.text)} ${a !== null && a >= 8 ? `<span class="sticker pink" style="font-size:.7rem">🔥 certified banger</span>` : ""}${a !== null && a < 4 ? `<span class="sticker" style="font-size:.7rem">💀 cursed</span>` : ""}</div>
                ${q.answer ? `<div class="small" style="margin-top:4px">✅ <b>Right answer:</b> ${esc(q.answer)}</div>` : ""}
                <div class="meta">by ${esc(q.author)} · asked ${q.times_asked}× ${a !== null ? `· avg ${fmt(a)} ${FACES[Math.max(1, Math.round(a))]}` : ""}</div>
              </div>
              <button class="del" data-del="${q.id}" aria-label="Delete">🗑️</button>
            </div>`;
          })
          .join("")
      : `<p class="muted center">No questions here yet. Get weird ✍️</p>`;
  };

  const load = async () => {
    try {
      deck = await api("/api/questions");
      renderList();
    } catch (err) {
      $("#qlist").innerHTML = `<p class="center muted">${err.status === 401 ? "🔐 Enter the crew password above to see the deck." : esc(err.message)}</p>`;
    }
  };
  load();

  $("#chips").onclick = (e) => {
    const c = e.target.closest("[data-cat]");
    if (!c) return;
    filter = c.dataset.cat;
    renderList();
  };
  $("#qlist").onclick = async (e) => {
    const d = e.target.closest("[data-del]");
    if (!d) return;
    const row = d.closest(".qitem");
    if (!row.dataset.armed) {
      row.dataset.armed = "1";
      d.textContent = "Sure?";
      setTimeout(() => {
        if (row.isConnected) {
          delete row.dataset.armed;
          d.textContent = "🗑️";
        }
      }, 2500);
      return;
    }
    await api(`/api/questions/${d.dataset.del}`, { method: "DELETE" }).catch((err) => toast(err.message));
    toast("Question yeeted into the void 🕳️");
    load();
  };
  $("#add-form").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    store.set("author", f.author.value.trim());
    try {
      await api("/api/questions", {
        method: "POST",
        body: JSON.stringify({ text: f.text.value, category: f.category.value, author: f.author.value, answer: f.answer.value }),
      });
      f.text.value = "";
      f.answer.value = "";
      const r = f.querySelector("button").getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, 14);
      toast(pick(["Deliciously strange 💖", "Reviewer 2 approves (rare) 🧐", "That one's going to cause problems 😈", "Added. Science thanks you 🔬"]));
      load();
    } catch (err) {
      toast(err.status === 401 ? "Need the crew password 🔐" : err.message);
    }
  };
}

// ---------------------------------------------------------------- HALL OF FAME
async function viewFame() {
  S.view = "fame";
  app.innerHTML = `
    <div class="topbar"><a class="icon-btn" href="#/">🏠</a><div class="title"><h2>Hall of Fame 🏆</h2></div></div>
    <div class="stack">
      ${passCardHTML()}
      <div class="card" id="fame"><p class="muted center">Consulting the archives…</p></div>
    </div>`;
  bindPass(() => route());
  try {
    const rows = await api("/api/dates");
    const scored = rows.filter((r) => r.score !== null);
    const medal = (r) => {
      const i = scored.indexOf(r);
      return i < 0 ? "🌱" : ["🥇", "🥈", "🥉"][i] || "💌";
    };
    $("#fame").innerHTML = rows.length
      ? rows
          .map(
            (r, i) => `
        <a class="fame-item" href="#/report/${r.id}">
          <div class="medal">${medal(r)}</div>
          <div class="grow">
            <div style="font-weight:800" class="display"><span class="live-dot"></span>${esc(r.date_name)}</div>
            <div class="small muted">${r.score === null ? "🧐 Awaiting peer review…" : esc(r.verdict)}</div>
            ${r.review ? `<div class="small">${r.review.stars ? starsHTML(r.review.stars) : ""} ${r.review.shelf ? `${emojiFor("shelf", r.review.shelf)} ${esc(r.review.shelf)}` : r.review.genre ? `${emojiFor("genre", r.review.genre)} ${esc(r.review.genre)}` : ""}</div>` : ""}
            <div class="small muted">${esc(r.host_name)} · ${r.rounds} question${r.rounds === 1 ? "" : "s"} · 🚩${r.red_flags} 💚${r.green_flags} · ${timeAgo(r.updated_at)}</div>
          </div>
          <div class="sc">${fmt(r.score)}</div>
        </a>`
          )
          .join("")
      : `<div class="center"><div style="font-size:3rem">🌱</div><p class="muted">No dates reviewed yet. Go forth and do science.</p></div>`;
  } catch (err) {
    $("#fame").innerHTML = `<p class="center muted">${err.status === 401 ? "🔐 Crew only. Enter the password above." : esc(err.message)}</p>`;
  }
}

// ---------------------------------------------------------------- boot
heartSky();
bindLiveBody();
try {
  // phones that hosted dates before "Your dates" existed
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const m = k && k.match(/^pr:host:([A-Z]{4})$/);
    if (m && !myDates().some((d) => d.code === m[1])) rememberMyDate(m[1]);
  }
} catch {}
api("/api/config")
  .then((c) => (CONFIG = c))
  .catch(() => {})
  .finally(route);
