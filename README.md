# 🔬💘 Peer Review

*A totally normal quiz app.* (It's a dating app.)

You go on a date and draw strange questions at random. Your date answers, and your crew rates every answer **live from their own phones**. At the end, the date gets a peer-review report card and joins the Hall of Fame.

Runs entirely on **Cloudflare Workers**: the Worker serves the app and API, one Durable Object per date runs the live room over WebSockets, and a `Library` Durable Object (with its built-in SQLite) stores the question deck and Hall of Fame. The only permission needed is **Workers Scripts: Edit**.

## How a date works

1. **You (on the date):** open the app → *Begin the experiment* → you get a 4-letter code. Tap **Invite 💌** to send it to the group chat.
2. **The crew:** open the app → *Join the review panel* → enter the code.
3. Tap **🎲 Draw a question**, or **🃏 Deal 5** to get a whole hand to ask over the evening. It shuffles like a slot machine and lands on a question from your deck (15% chance of a ⚡ **Chaos Card** dare instead).
4. Whenever you get a moment, tap **Fill in ▶** to add a one-line gist and your score for every question in one go.
5. The crew don't need to watch their phones: when they look, a **"While you were away"** digest shows what happened, and **Review ▶** walks them through every question they haven't rated, one swipe each, with an optional note for the report.
6. **Reviewer 2** 🧐 comments on every answer, never kindly.
7. There's no "end": dates stay open forever. Every date appears in the **Hall of Fame** the moment it starts, and its score and report card update live as people vote. Come back days later to add more questions or reviews.
8. **📚 Book review**: the person on the date reviews them like a book: title, stars, genre, which shelf they go on (*Re-reading immediately* → *Burn after reading*), a pull quote, handwritten notes in the margins, content warnings, "for fans of…", and very scientific ratings (bread knowledge, golden retriever energy, villain arc potential, mum approval odds, zombie apocalypse survival, text-back speed, tote bag energy and more).

## Silly extras

- 📬 **Catch-up queue** for the crew (with a little `(3)` counter in the browser tab)
- 🗒️ **Reviewer notes** on scores, shown on the cards and in the final report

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
2. deploys the Worker to `https://pocket-quiz.<your-subdomain>.workers.dev`.

The question deck seeds itself with 107 starter questions (including a Trivia Desk with right answers) the first time it's used.

**Repo secrets** (Settings → Secrets and variables → Actions):

| Secret | Required | What |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | ✅ | Token with **Workers Scripts: Edit** and **Account Settings: Read** (the *Edit Cloudflare Workers* template works) |
| `CLOUDFLARE_ACCOUNT_ID` | optional | Only needed if your token can see more than one account |
| `CREW_PASSWORD` | optional | Locks the deck, Hall of Fame and starting dates behind a password. Friends joining with a room code don't need it |

## Running locally

```bash
npm install
npm run dev        # http://localhost:8787
```

## Where things live

```
src/index.js   Worker API, Room Durable Object (live dates), Library Durable Object (deck + Hall of Fame)
src/seed.js    Starter question deck
public/        Frontend: index.html, styles.css, app.js (no build step)
```

Dates never close or expire. If a room's live state is ever missing (older dates used to expire after 48 hours), it rebuilds itself from its Hall of Fame record, and the phone that hosted it can take it back.
