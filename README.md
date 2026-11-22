# 🔬💘 Peer Review

*A totally normal quiz app.* (It's a dating app.)

You go on a date and draw strange questions at random. Your date answers, and your crew rates every answer **live from their own phones**. At the end, the date gets a peer-review report card and joins the Hall of Fame.

Runs entirely on **Cloudflare**: Workers (app + API), Durable Objects (live rooms over WebSockets), D1 (question deck + Hall of Fame) and Workers Static Assets (the frontend).

## How a date works

1. **You (on the date):** open the app → *Begin the experiment* → you get a 4-letter code. Tap **Invite 💌** to send it to the group chat.
2. **The crew:** open the app → *Join the review panel* → enter the code.
3. Tap **🎲 Draw a question**. It shuffles like a slot machine and lands on a question from your deck (15% chance of a ⚡ **Chaos Card** dare instead).
4. Type a sneaky one-line gist of their answer so the crew knows what they said.
5. Everyone rates it 1–10 (💀 → 💍). Your score and the panel's average are combined.
6. **Reviewer 2** 🧐 comments on every answer, never kindly.
7. Hit **🏁 End date** to publish the report card: score, a journal-style decision (*Accepted / Minor revisions / Desk reject / Retracted*), best and worst answers, and flag counts.

## Silly extras

- 💖 Hearts drift up the background, burst out wherever you tap, and trail the mouse on desktop
- 📈 **Rizz-o-meter™**: a live heart that slides along the vibe bar
- 🚩 / 💚 **Flags**: anyone can throw one. Red shakes the screen, green rains hearts
- 😂 **Live reactions** from the crew float up her screen
- 🤫 **Whispers**: the crew can send her secret suggestions ("ask about his kayak")
- 🚨 **SOS**: hold for 1 second. Every crew phone flashes red and buzzes with "CALL HER NOW". When someone taps *I'm calling her!*, she gets a confirmation
- 🌦️ **Stealth mode**: her screen turns into a boring weather app. Double-tap to come back
- 🃏 **Question deck** with stats: questions that average 8+ get a 🔥 *certified banger* badge, under 4 get 💀 *cursed*
- 🏆 **Hall of Fame**: every date, ranked
- 🎲 Random codename generator for the date ("Spreadsheet Sam", "Man Who Owns A Kayak"…)
- Tap the logo for new taglines. Tap it 7 times for something special

## Deploying (automatic)

Every push to `main` deploys via GitHub Actions (`.github/workflows/deploy.yml`). It:

1. finds your Cloudflare account,
2. creates the `pocket-quiz-db` D1 database if it doesn't exist,
3. applies migrations (which seed ~38 starter questions),
4. deploys the Worker to `https://pocket-quiz.<your-subdomain>.workers.dev`.

**Repo secrets** (Settings → Secrets and variables → Actions):

| Secret | Required | What |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | ✅ | Token with **Workers Scripts: Edit**, **D1: Edit** and **Account Settings: Read** permissions (the *Edit Cloudflare Workers* template plus D1 works) |
| `CLOUDFLARE_ACCOUNT_ID` | optional | Only needed if your token can see more than one account |
| `CREW_PASSWORD` | optional | Locks the deck, Hall of Fame and starting dates behind a password. Friends joining with a room code don't need it |

## Running locally

```bash
npm install
npm run dev        # http://localhost:8787
```

## Where things live

```
src/index.js            Worker API + Room Durable Object (live state, scoring, reports)
public/                 Frontend: index.html, styles.css, app.js (no build step)
migrations/             D1 schema + starter question deck
scripts/ensure-d1.mjs   Creates the D1 database in CI and wires its id into wrangler.jsonc
```

Live rooms delete themselves 48 hours after creation. Reports are kept in D1.
