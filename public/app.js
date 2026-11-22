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
  rendered: { n: null, ended: false },
  whispers: [],
  myVotes: {},
  stealth: false,
};

function teardown() {
  S.code = null;
  clearTimeout(S.retry);
  if (S.ws) {
    S.ws.onclose = null;
    try { S.ws.close(); } catch {}
  }
  S.ws = null;
  S.room = null;
  S.me = null;
  S.rendered = { n: null, ended: false };
  S.whispers = [];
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

// ---------------------------------------------------------------- LIVE (host + crew)
async function viewLive(code, role) {
  S.view = "live";
  S.code = code;
  S.role = role;

  if (role === "host" && !store.get("host:" + code)) {
    app.innerHTML = `
      <div class="card center stack" style="margin-top:40px">
        <div style="font-size:3rem">🕵️</div>
        <h2>You're not the host on this device</h2>
        <p class="muted">Only the phone that started this date can run it.</p>
        <a class="btn lilac" href="#/room/${esc(code)}">Join as a reviewer instead</a>
      </div>`;
    return;
  }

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
  renderLive();
  connect(code, role);
}

function connect(code, role) {
  const params = new URLSearchParams({
    name: role === "host" ? S.room?.hostName || store.get("hostName") || "Host" : store.get("name") || "Anon",
  });
  if (role === "host") params.set("key", store.get("host:" + code) || "");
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
  S.rendered = { n: undefined, ended: false };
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

  if (r.status === "ended") {
    if (!S.rendered.ended) {
      S.rendered.ended = true;
      body.innerHTML = r.report ? reportHTML(r.report, { reportId: r.reportId }) : `<p>Review closed.</p>`;
      bindReport(r.report, r.reportId);
    }
    return;
  }

  const n = r.round?.n ?? null;
  if (S.rendered.n === undefined) body.innerHTML = liveSkeleton();
  if (S.rendered.n !== n) {
    renderQuestion(S.rendered.n !== undefined);
    renderRoundInputs();
    S.rendered.n = n;
  }
  renderPeople();
  renderVibe();
  renderVotes();
  renderFlags();
  if (!isHost()) renderGist();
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
    <div class="qwrap" id="qwrap"></div>
    ${host ? `<button class="btn primary block big" id="draw-btn">${pick(DRAW_LABELS)}</button>` : ""}
    <div id="whispers" class="whispers"></div>
    ${host ? "" : `<div id="gist"></div>`}
    <div id="round-inputs"></div>
    <div class="card" id="votes-card" hidden>
      <div class="row spread"><h3>Peer reviews</h3><span class="small muted" id="round-avg"></span></div>
      <div class="votes" id="votes" style="margin-top:10px"></div>
      <div id="r2" style="margin-top:12px"></div>
    </div>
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
    ${host ? `<button class="btn block ghost" id="end-btn" style="margin-top:22px">🏁 End date & publish the report</button>` : ""}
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
    if (t.id === "draw-btn") return drawQuestion(t);
    if (t.id === "end-btn") return confirmEnd();
    if (t.id === "share-btn") return shareInvite();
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
    if (e.target.id === "gist-form") {
      e.preventDefault();
      sendGist();
    }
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

function renderQuestion(animate) {
  const el = $("#qwrap");
  if (!el) return;
  const round = S.room.round;
  if (!round) {
    el.innerHTML = `
      <div class="qcard empty">
        <div style="font-size:2.6rem" class="beat">🃏</div>
        <p class="qtext" style="font-size:1.2rem">${isHost() ? "Draw your first question when the moment feels right 💫" : `Waiting for ${esc(S.room.hostName)} to draw a question…`}</p>
      </div>`;
    return;
  }
  const q = round.q;
  const cls = q.chaos ? "chaos" : `cat-${q.category}`;
  el.innerHTML = `
    <div class="qcard ${cls} ${animate ? "flip-in" : ""}">
      <span class="sticker ${q.chaos ? "" : CAT_STICKER[q.category] || ""}">${q.chaos ? "⚡ CHAOS CARD" : `${CAT_EMOJI[q.category] || "❓"} ${esc(q.category)}`}</span>
      <span class="num">#${round.n}</span>
      <div class="qtext">${esc(q.text)}</div>
      ${q.answer ? `<details class="answer-reveal"><summary>🤫 There's a right answer. Tap to reveal</summary><div>✅ ${esc(q.answer)}</div></details>` : ""}
    </div>`;
  if (animate && !isHost()) buzz(60);
}

function renderGist() {
  const el = $("#gist");
  if (!el) return;
  const g = S.room.round?.gist;
  el.innerHTML = g ? `<div class="gist-bubble"><span class="small muted" style="font-weight:700">Their answer, roughly:</span><br>${esc(g)}</div>` : "";
}

function renderRoundInputs() {
  const el = $("#round-inputs");
  if (!el) return;
  const round = S.room.round;
  if (!round) {
    el.innerHTML = "";
    return;
  }
  const mine = S.myVotes[S.code + ":" + round.n] ?? myServerVote(round);
  el.innerHTML = `
    ${isHost() ? `
      <div class="card">
        <form id="gist-form" class="stack">
          <h3>📝 What did they say?</h3>
          <p class="small muted" style="margin:2px 0 0">Your reviewers can't hear, so give them the gist (sneakily).</p>
          <div class="row">
            <input class="input grow" id="gist-input" maxlength="200" placeholder="said ketchup, defended it with his life" value="${esc(round.gist || "")}" autocomplete="off" />
            <button class="btn sm mint">Send</button>
          </div>
        </form>
      </div>` : ""}
    <div class="card pink rate" id="rate">
      <h3>${isHost() ? "Your score" : "Rate this answer"}</h3>
      <div class="rate-face" id="rate-face">${FACES[mine || 6]}</div>
      <div class="rate-num"><span id="rate-num">${mine || 6}</span>/10 · <span id="rate-label">${FACE_LABELS[mine || 6]}</span></div>
      <input type="range" min="1" max="10" step="1" value="${mine || 6}" class="slider" id="rate-slider" aria-label="Score" />
      <button class="btn primary block" id="lock-btn">${mine ? `Change my score (${mine}) 💘` : "Lock it in 💘"}</button>
    </div>`;

  const slider = $("#rate-slider");
  slider.oninput = () => {
    const v = +slider.value;
    $("#rate-num").textContent = v;
    $("#rate-label").textContent = FACE_LABELS[v];
    const face = $("#rate-face");
    face.textContent = FACES[v];
    face.classList.remove("pop");
    void face.offsetWidth;
    face.classList.add("pop");
    buzz(8);
  };
  $("#lock-btn").onclick = (e) => {
    const v = +slider.value;
    send({ type: "vote", score: v });
    S.myVotes[S.code + ":" + round.n] = v;
    e.currentTarget.textContent = `Locked: ${v} — tap to change 💘`;
    const rect = e.currentTarget.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top, 12, v <= 3 ? ["💀", "🫠", "🚩"] : HEARTS);
    if (v >= 9) confetti(25);
  };
  const gist = $("#gist-input");
  if (gist) gist.onblur = sendGist;
}

function sendGist() {
  const input = $("#gist-input");
  if (!input || !S.room.round) return;
  const text = input.value.trim();
  const key = S.code + ":" + S.room.round.n;
  if (text === (S.lastGist?.[key] ?? S.room.round.gist ?? "")) return;
  S.lastGist = { [key]: text };
  send({ type: "gist", text });
  toast("Gist sent to the panel 📝");
}

function myServerVote(round) {
  const key = isHost() ? "__host" : `crew:${store.get("name")}`;
  return round.votes?.[key]?.score ?? null;
}

function renderVotes() {
  const card = $("#votes-card");
  if (!card) return;
  const round = S.room.round;
  const votes = Object.values(round?.votes || {});
  card.hidden = !votes.length;
  if (!votes.length) return;
  const s = scoreRound(round);
  $("#round-avg").textContent = `Her: ${fmt(s.host)} · Panel: ${fmt(s.crew)}`;
  $("#votes").innerHTML = votes
    .sort((a, b) => (b.host ? 1 : 0) - (a.host ? 1 : 0))
    .map((v) => `<span class="vote-chip ${v.host ? "host" : ""}">${v.host ? "💘 " : ""}${esc(v.name)} <b>${v.score}</b> ${FACES[v.score]}</span>`)
    .join("");
  const line = reviewer2For(s.combined, round.n * 7 + Math.round(s.combined || 0));
  $("#r2").innerHTML = line ? `<div class="reviewer2"><span class="av">🧐</span><div><b>Reviewer 2:</b> ${esc(line)}</div></div>` : "";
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

async function drawQuestion(btn) {
  btn.disabled = true;
  let deck;
  try {
    deck = await loadDeck();
  } catch (err) {
    btn.disabled = false;
    return toast(err.status === 401 ? "Set the crew password on the home page 🔐" : err.message);
  }
  const r = S.room;
  const asked = new Set([...r.history, ...(r.round ? [r.round] : [])].map((x) => x.q.text));
  const lastWasChaos = r.round?.q?.chaos;
  let q;
  if (r.round && !lastWasChaos && Math.random() < 0.15) {
    q = { id: null, text: pick(CHAOS), category: "Chaos", chaos: true };
  } else {
    let pool = deck.filter((d) => !asked.has(d.text));
    if (!pool.length) {
      pool = deck;
      toast("You've asked everything! Reshuffling 🔁");
    }
    const d = pick(pool);
    q = { id: d.id, text: d.text, category: d.category, chaos: false, answer: d.answer || null };
  }

  // slot-machine shuffle
  const wrap = $("#qwrap");
  wrap.innerHTML = `<div class="qcard shuffling"><div class="qtext"></div></div>`;
  const txt = $(".qtext", wrap);
  const start = performance.now();
  await new Promise((resolve) => {
    const tick = () => {
      txt.textContent = pick(deck).text;
      if (performance.now() - start < 900) setTimeout(tick, 70);
      else resolve();
    };
    tick();
  });
  send({ type: "draw", q });
  buzz(30);
  if (q.chaos) {
    confetti(20, ["⚡", "🌪️", "🎲", "💥"]);
    toast("⚡ CHAOS CARD! Do this together ⚡");
  }
  btn.textContent = pick(DRAW_LABELS);
  btn.disabled = false;
  S.rendered.n = "pending"; // force flip-in when the state comes back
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

function confirmEnd() {
  const o = document.createElement("div");
  o.className = "overlay";
  o.innerHTML = `
    <div class="card stack center">
      <div style="font-size:3rem">🏁</div>
      <h2>Publish the findings?</h2>
      <p class="muted">This ends the live review and puts the report card in the Hall of Fame.</p>
      <button class="btn primary block" id="yes">Publish 📜💖</button>
      <button class="btn block" id="no">Not yet, it's going well 👀</button>
    </div>`;
  document.body.appendChild(o);
  $("#no", o).onclick = () => o.remove();
  $("#yes", o).onclick = () => {
    sendGist();
    send({ type: "end" });
    o.remove();
  };
}

// ---------- incoming effects
function onFx(m) {
  const meName = S.me?.name;
  switch (m.kind) {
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
    case "ended":
      confetti(70);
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

// ---------------------------------------------------------------- REPORT CARD
function reportHTML(rep, { reportId } = {}) {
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
      <div class="small muted" style="margin-top:4px">Her: ${fmt(r.host)} · Panel: ${fmt(r.crew)} ${r.flags?.red ? `· ${"🚩".repeat(Math.min(5, r.flags.red))}` : ""} ${r.flags?.green ? `· ${"💚".repeat(Math.min(5, r.flags.green))}` : ""}</div>
    </div>`;
  return `
    <div class="card pink report-head">
      <span class="sticker flat">Journal of Romantic Science · Vol. ${new Date(rep.endedAt || Date.now()).getFullYear()}</span>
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
    ${r2 ? `<div class="reviewer2"><span class="av">🧐</span><div><b>Reviewer 2's final comments:</b> ${esc(r2)}</div></div>` : ""}
    ${rep.best ? `<div class="card mint"><span class="sticker mint">🏅 Best-cited answer</span><p style="font-weight:700;margin:12px 0 4px">${esc(rep.best.q.text)}</p>${rep.best.gist ? `<p class="small" style="margin:0">💬 ${esc(rep.best.gist)}</p>` : ""}<p class="display" style="font-weight:800;margin:6px 0 0">${fmt(rep.best.combined)}/10</p></div>` : ""}
    ${rep.worst ? `<div class="card" style="background:#ffd1d1"><span class="sticker pink">🫠 Most controversial</span><p style="font-weight:700;margin:12px 0 4px">${esc(rep.worst.q.text)}</p>${rep.worst.gist ? `<p class="small" style="margin:0">💬 ${esc(rep.worst.gist)}</p>` : ""}<p class="display" style="font-weight:800;margin:6px 0 0">${fmt(rep.worst.combined)}/10</p></div>` : ""}
    ${rep.rounds.length ? `<div class="card"><h3>Full findings</h3>${rep.rounds.map(roundRow).join("")}</div>` : ""}
    ${rep.crew.length ? `<p class="center small muted">Peer reviewed by ${rep.crew.map(esc).join(", ")} 🔬</p>` : ""}
    <div class="row wrap" style="justify-content:center">
      <button class="btn primary" id="share-report">Share report 💌</button>
      <a class="btn mint" href="#/fame">Hall of Fame 🏆</a>
      <a class="btn" href="#/">Home 🏠</a>
    </div>`;
}

function bindReport(rep, reportId) {
  const btn = $("#share-report");
  if (!btn) return;
  btn.onclick = () => {
    const url = reportId ? `${location.origin}/#/report/${reportId}` : location.href;
    const text = `🔬💘 PEER REVIEW: ${rep.hostName} × ${rep.dateName}\nScore: ${fmt(rep.score)}/10 ${rep.emoji}\n${rep.verdict}\n🚩${rep.flags.red} 💚${rep.flags.green}`;
    if (navigator.share) navigator.share({ title: "Peer Review report", text, url }).catch(() => {});
    else navigator.clipboard?.writeText(`${text}\n${url}`).then(() => toast("Report copied 📋💖"));
  };
  if (rep.score >= 7.5) setTimeout(() => confetti(50), 300);
}

async function viewReport(id) {
  S.view = "report";
  app.innerHTML = `<div class="center" style="margin-top:30vh"><div class="beat" style="font-size:3rem">📜</div></div>`;
  try {
    const row = await api(`/api/dates/${encodeURIComponent(id)}`);
    app.innerHTML = `
      <div class="topbar"><a class="icon-btn" href="#/fame">←</a><div class="title"><h2>Report #${esc(id)}</h2></div></div>
      <div class="stack">${reportHTML(row.report, { reportId: row.id })}</div>`;
    bindReport(row.report, row.id);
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
    const medal = (i) => ["🥇", "🥈", "🥉"][i] || "💌";
    $("#fame").innerHTML = rows.length
      ? rows
          .map(
            (r, i) => `
        <a class="fame-item" href="#/report/${r.id}">
          <div class="medal">${medal(i)}</div>
          <div class="grow">
            <div style="font-weight:800" class="display">${esc(r.date_name)}</div>
            <div class="small muted">${esc(r.verdict)}</div>
            <div class="small muted">${esc(r.host_name)} · ${new Date(r.created_at * 1000).toLocaleDateString()} · 🚩${r.red_flags} 💚${r.green_flags}</div>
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
api("/api/config")
  .then((c) => (CONFIG = c))
  .catch(() => {})
  .finally(route);
