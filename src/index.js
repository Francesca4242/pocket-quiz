import { DurableObject } from "cloudflare:workers";

const CATEGORIES = ["Weird", "Hypothetical", "Deep-ish", "Chaos"];
const REACTIONS = ["😂", "😍", "🤨", "💀", "🔥", "🥹", "😬", "👀"];
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const ROOM_TTL_MS = 1000 * 60 * 60 * 48; // live rooms tidy themselves up after 2 days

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
  const rounds = [...room.history, ...(room.round ? [room.round] : [])];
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
        const { results } = await env.DB.prepare(
          "SELECT * FROM questions ORDER BY created_at DESC, id DESC"
        ).all();
        return json(results);
      }

      if (path === "/api/questions" && req.method === "POST") {
        const body = await req.json();
        const text = clampStr(body.text, 300);
        const category = CATEGORIES.includes(body.category) ? body.category : "Weird";
        const author = clampStr(body.author, 40) || "The Crew";
        const answer = clampStr(body.answer, 200) || null;
        if (text.length < 5) return json({ error: "Question is too short" }, 400);
        const row = await env.DB.prepare(
          "INSERT INTO questions (text, category, author, answer) VALUES (?, ?, ?, ?) RETURNING *"
        )
          .bind(text, category, author, answer)
          .first();
        return json(row, 201);
      }

      const qMatch = path.match(/^\/api\/questions\/(\d+)$/);
      if (qMatch && req.method === "DELETE") {
        await env.DB.prepare("DELETE FROM questions WHERE id = ?").bind(+qMatch[1]).run();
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
        const { results } = await env.DB.prepare(
          "SELECT id, code, date_name, host_name, score, verdict, red_flags, green_flags, rounds, created_at FROM dates ORDER BY score DESC, created_at DESC LIMIT 100"
        ).all();
        return json(results);
      }

      const dMatch = path.match(/^\/api\/dates\/(\d+)$/);
      if (dMatch && req.method === "GET") {
        const row = await env.DB.prepare("SELECT * FROM dates WHERE id = ?").bind(+dMatch[1]).first();
        if (!row) return json({ error: "Not found" }, 404);
        return json({ ...row, report: JSON.parse(row.report) });
      }
      if (dMatch && req.method === "DELETE") {
        await env.DB.prepare("DELETE FROM dates WHERE id = ?").bind(+dMatch[1]).run();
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
    return this.room;
  }

  async save() {
    await this.ctx.storage.put("room", this.room);
  }

  people() {
    return this.ctx.getWebSockets().map((ws) => ws.deserializeAttachment()).filter(Boolean);
  }

  publicRoom() {
    const { hostKey, ...rest } = this.room;
    const people = this.people();
    return {
      ...rest,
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
      this.room = {
        code,
        hostName,
        dateName,
        hostKey: crypto.randomUUID(),
        createdAt: Date.now(),
        status: "live",
        round: null,
        history: [],
        flags: { red: 0, green: 0 },
        reactions: 0,
        report: null,
        reportId: null,
      };
      await this.save();
      await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
      return json({ code, hostKey: this.room.hostKey });
    }

    const room = await this.load();
    if (!room) return json({ error: "No date with that code 💔" }, 404);

    if (url.pathname.endsWith("/state")) return json(this.publicRoom());

    if (req.headers.get("Upgrade") !== "websocket") return json({ error: "Expected websocket" }, 426);

    const name = clampStr(url.searchParams.get("name"), 24) || "Anon";
    const key = url.searchParams.get("key");
    const role = key && key === room.hostKey ? "host" : "crew";
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), name, role });
    return new Response(null, { status: 101, webSocket: client });
  }

  archiveRound() {
    const r = this.room.round;
    if (r && (Object.keys(r.votes).length || r.gist)) this.room.history.push(r);
    this.room.round = null;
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
        if (!isHost || !msg.q) return;
        this.archiveRound();
        room.round = {
          n: room.history.length + 1,
          q: {
            id: Number.isInteger(msg.q.id) ? msg.q.id : null,
            text: clampStr(msg.q.text, 300),
            category: clampStr(msg.q.category, 20),
            chaos: !!msg.q.chaos,
            answer: clampStr(msg.q.answer, 200) || null,
          },
          gist: "",
          votes: {},
          flags: { red: 0, green: 0 },
          startedAt: Date.now(),
        };
        await this.save();
        this.broadcast({ type: "fx", kind: "draw" });
        this.broadcastState();
        return;
      }
      case "gist": {
        if (!isHost || !room.round) return;
        room.round.gist = clampStr(msg.text, 200);
        await this.save();
        this.broadcastState();
        return;
      }
      case "vote": {
        if (!room.round) return;
        const score = Math.round(Number(msg.score));
        if (!(score >= 1 && score <= 10)) return;
        const key = isHost ? "__host" : `crew:${me.name}`;
        room.round.votes[key] = { name: me.name, score, host: isHost };
        await this.save();
        this.broadcast({ type: "fx", kind: "vote", name: me.name, score, host: isHost });
        this.broadcastState();
        return;
      }
      case "flag": {
        const kind = msg.kind === "red" ? "red" : "green";
        room.flags[kind]++;
        if (room.round) room.round.flags[kind]++;
        await this.save();
        this.broadcast({ type: "fx", kind: "flag", flag: kind, name: me.name });
        this.broadcastState();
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
        const category = CATEGORIES.includes(msg.category) ? msg.category : "Weird";
        const answer = clampStr(msg.answer, 200) || null;
        try {
          await this.env.DB.prepare("INSERT INTO questions (text, category, author, answer) VALUES (?, ?, ?, ?)")
            .bind(text, category, me.name, answer)
            .run();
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
      case "end": {
        if (!isHost) return;
        this.archiveRound();
        room.status = "ended";
        room.report = this.buildReport();
        try {
          room.reportId = await this.persistReport(room.report);
        } catch (e) {
          room.reportError = e.message;
        }
        await this.save();
        this.broadcast({ type: "fx", kind: "ended" });
        this.broadcastState();
        return;
      }
    }
  }

  buildReport() {
    const room = this.room;
    const rounds = room.history.map((r) => {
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
      endedAt: Date.now(),
    };
  }

  async persistReport(report) {
    const db = this.env.DB;
    const stmts = [];
    for (const r of report.rounds) {
      if (r.q.id && r.combined !== null) {
        stmts.push(
          db
            .prepare(
              "UPDATE questions SET times_asked = times_asked + 1, score_total = score_total + ?, score_count = score_count + 1 WHERE id = ?"
            )
            .bind(r.combined, r.q.id)
        );
      } else if (r.q.id) {
        stmts.push(db.prepare("UPDATE questions SET times_asked = times_asked + 1 WHERE id = ?").bind(r.q.id));
      }
    }
    if (stmts.length) await db.batch(stmts);
    const row = await db
      .prepare(
        "INSERT INTO dates (code, date_name, host_name, score, verdict, red_flags, green_flags, rounds, report) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id"
      )
      .bind(
        report.code,
        report.dateName,
        report.hostName,
        report.score ?? 0,
        `${report.emoji} ${report.verdict}`,
        report.flags.red,
        report.flags.green,
        report.rounds.length,
        JSON.stringify(report)
      )
      .first();
    return row.id;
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
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(1000, "Room expired");
      } catch {}
    }
    await this.ctx.storage.deleteAll();
    this.room = null;
  }
}
