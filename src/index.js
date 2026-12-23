import { DurableObject } from "cloudflare:workers";
import { SEED_QUESTIONS, SEED_QUESTIONS_V2 } from "./seed.js";

const CATEGORIES = ["Weird", "Hypothetical", "Deep-ish", "Chaos"];
const REACTIONS = ["😂", "😍", "🤨", "💀", "🔥", "🥹", "😬", "👀"];
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const MAX_ROUNDS = 120;

// ---------- the book review (written by the person on the date)
export const REVIEW_SCALES = ["bread", "retriever", "villain", "mum", "zombie", "textback", "totebag", "ducks", "karaoke", "map"];
export const REVIEW_CHOICES = {
  genre: ["Romcom", "Slow burn", "Thriller", "Cosy mystery", "Horror", "Fantasy epic", "Self-help", "IKEA instructions", "Choose your own adventure", "Tragedy"],
  shelf: ["Re-reading immediately", "Lending to a friend", "Did not finish", "Charity shop donation", "Burn after reading"],
  bestRead: ["On a beach", "In the bath", "At 3am", "On a long train", "Never"],
  cover: ["Better than the cover", "Exactly as advertised", "Should've judged it by the cover"],
};
function cleanReview(raw = {}) {
  const pickFrom = (list, v) => (list.includes(v) ? v : null);
  const stars = Math.round(Number(raw.stars));
  const scales = {};
  for (const k of REVIEW_SCALES) {
    const v = Math.round(Number(raw.scales?.[k]));
    if (v >= 1 && v <= 5) scales[k] = v;
  }
  const list = (v, n, len) =>
    (Array.isArray(v) ? v : String(v ?? "").split(/\n|,/)).map((x) => clampStr(x, len)).filter(Boolean).slice(0, n);
  return {
    title: clampStr(raw.title, 60),
    stars: stars >= 1 && stars <= 5 ? stars : null,
    genre: pickFrom(REVIEW_CHOICES.genre, raw.genre),
    shelf: pickFrom(REVIEW_CHOICES.shelf, raw.shelf),
    bestRead: pickFrom(REVIEW_CHOICES.bestRead, raw.bestRead),
    cover: pickFrom(REVIEW_CHOICES.cover, raw.cover),
    quote: clampStr(raw.quote, 140),
    blurb: clampStr(raw.blurb, 600),
    notes: list(raw.notes, 8, 120),
    warnings: list(raw.warnings, 8, 40),
    fansOf: clampStr(raw.fansOf, 80),
    scales,
    updatedAt: Date.now(),
  };
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

const clampStr = (v, max) => String(v ?? "").trim().slice(0, max);

function isCrew(req, env) {
  if (!env.CREW_PASSWORD) return true;
  return req.headers.get("x-crew-pass") === env.CREW_PASSWORD;
}

const library = (env) => env.LIBRARY.get(env.LIBRARY.idFromName("main"));

function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

// ---------- scoring (mirrored in public/app.js) ----------
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function scoreRound(round) {
  const votes = Object.values(round.votes || {});
  const host = votes.find((v) => v.host)?.score ?? null;
  const crew = avg(votes.filter((v) => !v.host).map((v) => v.score));
  const parts = [host, crew].filter((x) => x !== null);
  return { host, crew, combined: parts.length ? avg(parts) : null, n: votes.length };
}

export function vibe(room) {
  const rounds = room.rounds || [];
  const scores = rounds.map((r) => scoreRound(r).combined).filter((x) => x !== null);
  if (!scores.length) return null;
  const raw = avg(scores) + 0.2 * room.flags.green - 0.3 * room.flags.red;
  return Math.max(0, Math.min(10, raw));
}

export function verdictFor(score) {
  if (score === null) return { verdict: "Insufficient data. Reviewer 2 is suspicious.", emoji: "🕵️", decision: "WITHDRAWN" };
  if (score >= 9) return { verdict: "Accepted without revisions. Book the venue.", emoji: "💍", decision: "ACCEPTED" };
  if (score >= 7.5) return { verdict: "Minor revisions. Second date approved.", emoji: "💌", decision: "MINOR REVISIONS" };
  if (score >= 6) return { verdict: "Major revisions. Promising, needs more data.", emoji: "🔬", decision: "MAJOR REVISIONS" };
  if (score >= 4.5) return { verdict: "Resubmit to the Journal of Friendship.", emoji: "🤝", decision: "REDIRECTED" };
  if (score >= 3) return { verdict: "Desk rejected. Fake an emergency next time.", emoji: "📞", decision: "DESK REJECT" };
  return { verdict: "Retracted. Block, delete, move to Peru.", emoji: "✈️", decision: "RETRACTED" };
}

// ---------- Worker ----------
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(req);

    try {
      if (path === "/api/config") return json({ locked: !!env.CREW_PASSWORD });
      if (path === "/api/check") return json({ ok: isCrew(req, env) });

      // Live rooms: anyone with the code can join as crew
      const roomMatch = path.match(/^\/api\/rooms\/([A-Z]{4})\/(ws|state)$/);
      if (roomMatch) {
        const stub = env.ROOM.get(env.ROOM.idFromName(roomMatch[1]));
        return stub.fetch(req);
      }

      if (!isCrew(req, env)) return json({ error: "Wrong crew password" }, 401);

      if (path === "/api/questions" && req.method === "GET") {
        return json(await library(env).listQuestions());
      }

      if (path === "/api/questions" && req.method === "POST") {
        const body = await req.json();
        if (clampStr(body.text, 300).length < 5) return json({ error: "Question is too short" }, 400);
        return json(await library(env).addQuestion(body), 201);
      }

      const qMatch = path.match(/^\/api\/questions\/(\d+)$/);
      if (qMatch && req.method === "DELETE") {
        await library(env).deleteQuestion(+qMatch[1]);
        return json({ ok: true });
      }

      if (path === "/api/rooms" && req.method === "POST") {
        const body = await req.json();
        const hostName = clampStr(body.hostName, 24) || "Our girl";
        const dateName = clampStr(body.dateName, 40) || "Mystery Date";
        for (let i = 0; i < 8; i++) {
          const code = makeCode();
          const stub = env.ROOM.get(env.ROOM.idFromName(code));
          const res = await stub.fetch("https://room/init", {
            method: "POST",
            body: JSON.stringify({ code, hostName, dateName }),
          });
          if (res.status === 200) return res;
        }
        return json({ error: "Couldn't find a free room code, try again" }, 500);
      }

      if (path === "/api/dates" && req.method === "GET") {
        return json(await library(env).listDates());
      }

      const dMatch = path.match(/^\/api\/dates\/(\d+)$/);
      if (dMatch && req.method === "GET") {
        const row = await library(env).getDate(+dMatch[1]);
        if (!row) return json({ error: "Not found" }, 404);
        return json(row);
      }
      if (dMatch && req.method === "DELETE") {
        await library(env).deleteDate(+dMatch[1]);
        return json({ ok: true });
      }

      return json({ error: "Not found" }, 404);
    } catch (err) {
      return json({ error: err.message || "Something broke" }, 500);
    }
  },
};

// ---------- Live room (one Durable Object per date) ----------
export class Room extends DurableObject {
  async load() {
    if (!this.room) this.room = (await this.ctx.storage.get("room")) || null;
    const r = this.room;
    if (r && !r.rounds) {
      // rooms created before the queue existed
      r.rounds = [...(r.history || []), ...(r.round ? [r.round] : [])];
      r.nextN = r.rounds.length + 1;
      delete r.history;
      delete r.round;
    }
    if (r && r.status !== "live") {
      // dates never close any more
      r.status = "live";
      delete r.report;
    }
    return this.room;
  }

  async save() {
    await this.ctx.storage.put("room", this.room);
    await this.sync();
  }

  // Push the latest report (and question stats) to the Library so the Hall of Fame is always current
  async sync() {
    const room = this.room;
    if (!room?.reportId) return;
    const deltas = [];
    for (const r of room.rounds) {
      if (!r.q.id) continue;
      const cur = scoreRound(r).combined;
      const prev = r.statsCombined ?? null;
      if (cur === prev) continue;
      deltas.push({ id: r.q.id, total: (cur ?? 0) - (prev ?? 0), count: (cur !== null ? 1 : 0) - (prev !== null ? 1 : 0) });
      r.statsCombined = cur;
    }
    try {
      await library(this.env).updateDate(room.reportId, this.buildReport(), room.hostKey, deltas);
      if (deltas.length) await this.ctx.storage.put("room", room);
    } catch (e) {
      console.error("sync failed", e);
    }
  }

  // Rebuild a room from its Hall of Fame record (rooms used to expire after 2 days)
  async restore(code) {
    const row = await library(this.env).getDateByCode(code);
    if (!row) return null;
    const rep = row.report || {};
    const rounds = (rep.rounds || []).map((r) => ({
      n: r.n,
      q: r.q,
      gist: r.gist || "",
      votes: Object.fromEntries((r.votes || []).map((v) => [v.host ? "__host" : `crew:${v.name}`, v])),
      flags: r.flags || { red: 0, green: 0 },
      statsCombined: r.combined ?? null,
      startedAt: 0,
    }));
    this.room = {
      code,
      hostName: row.host_name,
      dateName: row.date_name,
      hostKey: row.host_key || null, // null = the first host device to connect claims it
      createdAt: row.created_at * 1000,
      status: "live",
      rounds,
      nextN: Math.max(0, ...rounds.map((r) => r.n)) + 1,
      flags: rep.flags || { red: 0, green: 0 },
      reactions: rep.reactions || 0,
      review: rep.review || null,
      reportId: row.id,
    };
    await this.ctx.storage.put("room", this.room);
    return this.room;
  }

  people() {
    return this.ctx.getWebSockets().map((ws) => ws.deserializeAttachment()).filter(Boolean);
  }

  publicRoom() {
    const { hostKey, ...rest } = this.room;
    const people = this.people();
    return {
      ...rest,
      claimable: !hostKey,
      vibe: vibe(this.room),
      online: people.map((p) => ({ name: p.name, role: p.role })),
    };
  }

  send(ws, msg) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {}
  }

  broadcast(msg, filter = () => true) {
    const data = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      const who = ws.deserializeAttachment();
      if (!who || !filter(who)) continue;
      try {
        ws.send(data);
      } catch {}
    }
  }

  broadcastState() {
    this.broadcast({ type: "state", room: this.publicRoom() });
  }

  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/init") {
      if (await this.load()) return json({ error: "exists" }, 409);
      const { code, hostName, dateName } = await req.json();
      if (await library(this.env).getDateByCode(code)) return json({ error: "exists" }, 409);
      this.room = {
        code,
        hostName,
        dateName,
        hostKey: crypto.randomUUID(),
        createdAt: Date.now(),
        status: "live",
        rounds: [],
        nextN: 1,
        flags: { red: 0, green: 0 },
        reactions: 0,
        review: null,
        reportId: null,
      };
      this.room.reportId = await library(this.env).createDate(this.buildReport(), this.room.hostKey);
      await this.ctx.storage.put("room", this.room);
      await this.ctx.storage.deleteAlarm();
      return json({ code, hostKey: this.room.hostKey, reportId: this.room.reportId });
    }

    let room = await this.load();
    const code = url.pathname.match(/\/rooms\/([A-Z]{4})\//)?.[1];
    if (!room && code) room = await this.restore(code);
    if (!room) return json({ error: "No date with that code 💔" }, 404);

    if (url.pathname.endsWith("/state")) return json(this.publicRoom());

    if (req.headers.get("Upgrade") !== "websocket") return json({ error: "Expected websocket" }, 426);

    const name = clampStr(url.searchParams.get("name"), 24) || "Anon";
    const key = url.searchParams.get("key");
    if (key && !room.hostKey && url.searchParams.get("claim") === "1") {
      room.hostKey = key; // reopened old date: the host's phone takes it back
      await this.save();
    }
    const role = key && key === room.hostKey ? "host" : "crew";
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), name, role });
    return new Response(null, { status: 101, webSocket: client });
  }

  findRound(n) {
    return this.room.rounds.find((r) => r.n === Number(n));
  }

  latestRound() {
    return this.room.rounds[this.room.rounds.length - 1] || null;
  }

  async webSocketMessage(ws, raw) {
    const room = await this.load();
    const me = ws.deserializeAttachment();
    if (!room || !me) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const isHost = me.role === "host";

    switch (msg.type) {
      case "hello":
        this.send(ws, { type: "welcome", you: me, room: this.publicRoom() });
        this.broadcast({ type: "fx", kind: "join", name: me.name, role: me.role }, (p) => p.name !== me.name);
        this.broadcastState();
        return;
    }

    if (room.status !== "live") return;

    switch (msg.type) {
      case "draw": {
        // one question, or a whole hand of them
        if (!isHost) return;
        const qs = (Array.isArray(msg.qs) ? msg.qs : msg.q ? [msg.q] : []).slice(0, 10);
        if (!qs.length || room.rounds.length + qs.length > MAX_ROUNDS) return;
        for (const q of qs) {
          room.rounds.push({
            n: room.nextN++,
            q: {
              id: Number.isInteger(q.id) ? q.id : null,
              text: clampStr(q.text, 300),
              category: clampStr(q.category, 20),
              chaos: !!q.chaos,
              answer: clampStr(q.answer, 200) || null,
            },
            gist: "",
            votes: {},
            flags: { red: 0, green: 0 },
            startedAt: Date.now(),
          });
        }
        await this.save();
        await library(this.env).bumpAsked(qs.map((q) => q.id).filter(Number.isInteger), 1).catch(() => {});
        this.broadcast({ type: "fx", kind: "draw", count: qs.length });
        this.broadcastState();
        return;
      }
      case "discard": {
        if (!isHost) return;
        const r = this.findRound(msg.n);
        if (!r || Object.keys(r.votes).length) return;
        room.rounds = room.rounds.filter((x) => x !== r);
        await this.save();
        if (r.q.id) await library(this.env).bumpAsked([r.q.id], -1).catch(() => {});
        this.broadcastState();
        return;
      }
      case "gist": {
        const r = isHost && this.findRound(msg.n);
        if (!r) return;
        r.gist = clampStr(msg.text, 200);
        await this.save();
        this.broadcastState();
        return;
      }
      case "vote": {
        const r = this.findRound(msg.n);
        if (!r) return;
        const score = Math.round(Number(msg.score));
        if (!(score >= 1 && score <= 10)) return;
        const key = isHost ? "__host" : `crew:${me.name}`;
        const note = isHost ? "" : clampStr(msg.note, 80);
        r.votes[key] = { name: me.name, score, host: isHost, ...(note ? { note } : {}) };
        await this.save();
        if (!msg.quiet) this.broadcast({ type: "fx", kind: "vote", name: me.name, score, host: isHost, n: r.n });
        this.broadcastState();
        return;
      }
      case "flag": {
        const kind = msg.kind === "red" ? "red" : "green";
        room.flags[kind]++;
        const r = this.findRound(msg.n) || this.latestRound();
        if (r) r.flags[kind]++;
        await this.save();
        this.broadcast({ type: "fx", kind: "flag", flag: kind, name: me.name });
        this.broadcastState();
        return;
      }
      case "caughtup": {
        const count = Math.max(0, Math.min(MAX_ROUNDS, Math.round(Number(msg.count)) || 0));
        if (count) this.broadcast({ type: "fx", kind: "caughtup", name: me.name, count });
        return;
      }
      case "react": {
        if (!REACTIONS.includes(msg.emoji)) return;
        room.reactions++;
        this.broadcast({ type: "fx", kind: "react", emoji: msg.emoji, name: me.name });
        return;
      }
      case "whisper": {
        const text = clampStr(msg.text, 140);
        if (!text) return;
        this.broadcast({ type: "fx", kind: "whisper", name: me.name, text }, (p) => p.role === "host");
        this.send(ws, { type: "fx", kind: "whisper-sent" });
        return;
      }
      case "suggest": {
        const text = clampStr(msg.text, 300);
        if (text.length < 5) return;
        try {
          await library(this.env).addQuestion({ text, category: msg.category, author: me.name, answer: msg.answer });
        } catch {
          return this.send(ws, { type: "fx", kind: "suggest-failed" });
        }
        this.send(ws, { type: "fx", kind: "suggest-sent" });
        this.broadcast({ type: "fx", kind: "suggested", name: me.name, text }, (p) => p.role === "host");
        return;
      }
      case "sos": {
        if (!isHost) return;
        this.broadcast({ type: "fx", kind: "sos", name: room.hostName }, (p) => p.role === "crew");
        return;
      }
      case "sos-ack": {
        this.broadcast({ type: "fx", kind: "sos-ack", name: me.name }, (p) => p.role === "host");
        return;
      }
      case "review": {
        if (!isHost) return;
        room.review = cleanReview(msg.review);
        await this.save();
        this.broadcast({ type: "fx", kind: "review" });
        this.broadcastState();
        return;
      }
    }
  }

  buildReport() {
    const room = this.room;
    const rounds = room.rounds.filter((r) => Object.keys(r.votes).length || r.gist).map((r) => {
      const s = scoreRound(r);
      return {
        n: r.n,
        q: r.q,
        gist: r.gist,
        host: s.host,
        crew: s.crew,
        combined: s.combined,
        votes: Object.values(r.votes),
        flags: r.flags,
      };
    });
    const scored = rounds.filter((r) => r.combined !== null);
    const best = scored.length ? scored.reduce((a, b) => (b.combined > a.combined ? b : a)) : null;
    const worst = scored.length > 1 ? scored.reduce((a, b) => (b.combined < a.combined ? b : a)) : null;
    const score = vibe(room);
    const voters = new Set(rounds.flatMap((r) => r.votes.filter((v) => !v.host).map((v) => v.name)));
    return {
      dateName: room.dateName,
      hostName: room.hostName,
      code: room.code,
      score: score === null ? null : Math.round(score * 10) / 10,
      ...verdictFor(score),
      rounds,
      best,
      worst,
      flags: room.flags,
      reactions: room.reactions,
      crew: [...voters],
      minutes: Math.max(1, Math.round((Date.now() - room.createdAt) / 60000)),
      review: room.review || null,
      live: true,
      updatedAt: Date.now(),
    };
  }

  async webSocketClose(ws) {
    try {
      ws.close();
    } catch {}
    if (await this.load()) this.broadcastState();
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }

  async alarm() {
    // Rooms used to delete themselves after 48 hours. Dates now stay open forever.
  }
}

// ---------- Library: the question deck + Hall of Fame (one Durable Object, built-in SQLite) ----------
export class Library extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => this.migrate());
  }

  migrate() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'Weird',
        author TEXT NOT NULL DEFAULT 'The Crew',
        answer TEXT,
        times_asked INTEGER NOT NULL DEFAULT 0,
        score_total REAL NOT NULL DEFAULT 0,
        score_count INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL,
        date_name TEXT NOT NULL,
        host_name TEXT NOT NULL,
        score REAL NOT NULL,
        verdict TEXT NOT NULL,
        red_flags INTEGER NOT NULL DEFAULT 0,
        green_flags INTEGER NOT NULL DEFAULT 0,
        rounds INTEGER NOT NULL DEFAULT 0,
        report TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
    `);
    // columns added when dates stopped closing
    const cols = this.sql.exec("PRAGMA table_info(dates)").toArray().map((c) => c.name);
    if (!cols.includes("host_key")) this.sql.exec("ALTER TABLE dates ADD COLUMN host_key TEXT");
    if (!cols.includes("updated_at")) this.sql.exec("ALTER TABLE dates ADD COLUMN updated_at INTEGER");
    this.sql.exec("CREATE INDEX IF NOT EXISTS dates_code ON dates(code)");
    // Seed batches are added once each, so new starter questions reach existing decks
    // without duplicating or touching anything already there.
    const batches = [SEED_QUESTIONS, SEED_QUESTIONS_V2];
    const legacy = this.sql.exec("SELECT value FROM meta WHERE key = 'seeded'").toArray().length;
    const row = this.sql.exec("SELECT value FROM meta WHERE key = 'seed_version'").toArray()[0];
    let version = row ? Number(row.value) : legacy ? 1 : 0;
    const now = Math.floor(Date.now() / 1000);
    while (version < batches.length) {
      const batch = batches[version];
      const existing = new Set(this.sql.exec("SELECT text FROM questions").toArray().map((r) => r.text));
      batch.forEach(([text, category, author, answer], i) => {
        if (existing.has(text)) return;
        this.sql.exec(
          "INSERT INTO questions (text, category, author, answer, created_at) VALUES (?, ?, ?, ?, ?)",
          text, category, author, answer ?? null, now - batch.length + i
        );
      });
      version++;
    }
    this.sql.exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('seed_version', ?)", String(version));
  }

  listQuestions() {
    return this.sql.exec("SELECT * FROM questions ORDER BY created_at DESC, id DESC").toArray();
  }

  addQuestion({ text, category, author, answer }) {
    text = clampStr(text, 300);
    if (text.length < 5) throw new Error("Question is too short");
    category = CATEGORIES.includes(category) ? category : "Weird";
    author = clampStr(author, 40) || "The Crew";
    answer = clampStr(answer, 200) || null;
    return this.sql
      .exec(
        "INSERT INTO questions (text, category, author, answer, created_at) VALUES (?, ?, ?, ?, ?) RETURNING *",
        text, category, author, answer, Math.floor(Date.now() / 1000)
      )
      .one();
  }

  deleteQuestion(id) {
    this.sql.exec("DELETE FROM questions WHERE id = ?", id);
    return true;
  }

  listDates() {
    return this.sql
      .exec("SELECT * FROM dates ORDER BY score DESC, COALESCE(updated_at, created_at) DESC LIMIT 200")
      .toArray()
      .map((row) => {
        const rep = safeJSON(row.report);
        const rv = rep.review || {};
        return {
          id: row.id,
          code: row.code,
          date_name: row.date_name,
          host_name: row.host_name,
          score: row.score < 0 ? null : row.score,
          verdict: row.verdict,
          red_flags: row.red_flags,
          green_flags: row.green_flags,
          rounds: row.rounds,
          created_at: row.created_at,
          updated_at: row.updated_at || row.created_at,
          review: rep.review ? { stars: rv.stars, shelf: rv.shelf, genre: rv.genre, title: rv.title } : null,
        };
      });
  }

  publicRow(row) {
    if (!row) return null;
    const { host_key, ...rest } = row;
    return { ...rest, score: row.score < 0 ? null : row.score, report: safeJSON(row.report) };
  }

  getDate(id) {
    return this.publicRow(this.sql.exec("SELECT * FROM dates WHERE id = ?", id).toArray()[0]);
  }

  // internal: used by rooms to rebuild themselves (includes the host key)
  getDateByCode(code) {
    const row = this.sql.exec("SELECT * FROM dates WHERE code = ? ORDER BY id DESC LIMIT 1", code).toArray()[0];
    return row ? { ...row, report: safeJSON(row.report) } : null;
  }

  deleteDate(id) {
    this.sql.exec("DELETE FROM dates WHERE id = ?", id);
    return true;
  }

  row(report) {
    return [
      report.code, report.dateName, report.hostName, report.score ?? -1, `${report.emoji} ${report.verdict}`,
      report.flags.red, report.flags.green, report.rounds.length, JSON.stringify(report), Math.floor(Date.now() / 1000),
    ];
  }

  createDate(report, hostKey) {
    const now = Math.floor(Date.now() / 1000);
    return this.sql
      .exec(
        "INSERT INTO dates (code, date_name, host_name, score, verdict, red_flags, green_flags, rounds, report, updated_at, host_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
        ...this.row(report), hostKey, now
      )
      .one().id;
  }

  updateDate(id, report, hostKey, deltas = []) {
    this.sql.exec(
      "UPDATE dates SET code = ?, date_name = ?, host_name = ?, score = ?, verdict = ?, red_flags = ?, green_flags = ?, rounds = ?, report = ?, updated_at = ?, host_key = COALESCE(?, host_key) WHERE id = ?",
      ...this.row(report), hostKey ?? null, id
    );
    for (const d of deltas) {
      this.sql.exec(
        "UPDATE questions SET score_total = score_total + ?, score_count = MAX(0, score_count + ?) WHERE id = ?",
        d.total, d.count, d.id
      );
    }
    return true;
  }

  bumpAsked(ids, by) {
    for (const id of ids) this.sql.exec("UPDATE questions SET times_asked = MAX(0, times_asked + ?) WHERE id = ?", by, id);
    return true;
  }
}

function safeJSON(s) {
  try {
    return JSON.parse(s) || {};
  } catch {
    return {};
  }
}
