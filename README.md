# Adhan Bot

A Discord bot that plays the Adhan in voice channels at prayer time and posts a daily Quran reading, with a website to set it up: [adhan.a1x6.dev](https://adhan.a1x6.dev).

| Part | What it is |
| --- | --- |
| `packages/bot` | The Discord bot (`Dockerfile.bot`) |
| `packages/web` | The public page and the dashboard, Next.js (`Dockerfile.web`) |
| `packages/db` | The Postgres tables and their migrations (Drizzle) |
| `packages/shared` | Prayers, reciters, checked settings, prayer times, logs |

## Commands

```bash
npm install
npm run check                                 # types and tests
ADHAN_TEST_DATABASE_URL=postgres://... npm test  # also the tests that need a throwaway Postgres
npm run dev --workspace=@adhan/web            # the website on http://localhost:3000
npm run audio --workspace=@adhan/bot          # once, needs ffmpeg
npm start --workspace=@adhan/bot              # the bot; use a token of its own, never one that already runs elsewhere
npm run generate --workspace=@adhan/db -- --name what_changed   # a new migration after a change in schema.ts
```

The settings are listed in `packages/bot/.env.example` and `packages/web/.env.example`.

## How the bot works

- Once a minute it looks which prayers are due everywhere, in each place's own time. Nothing is planned ahead that could go stale.
- Every message is first written down in `sent_prayers`. Only the bot that wrote it sends it, so a restart or two bots during a deploy never send twice. A prayer still goes out up to 3 minutes late.
- Prayer times come from AlAdhan a month at a time and are kept in `prayer_days` for at least 5 days ahead, so the service may be down for days.
- One audio player feeds all servers with the same prayer and reciter. The recordings are ready in Discord's own format (made by `scripts/prepare-audio.mjs` when the image is built), so nothing is downloaded or converted at a prayer.
- Changes on the dashboard reach the bot within 30 seconds.
- The bot writes down which servers it is in (`guilds.bot_present`), so the dashboard can list them without asking Discord.

## Safety

- Only the nine built-in recordings can be chosen. The bot never opens an address someone typed.
- Each save on the dashboard asks Discord whether the person manages that server right now, and accepts only a channel of that same server. The bot checks the channel once more before it posts.
- The dashboard never asks for an email address.

## Limits for a public bot

- Up to 100 servers without Discord's verification. Ask for verification from 75 servers on: it needs the privacy and terms page (`/privacy`).
- From 2,500 servers on Discord requires several connections ("shards"). The bot uses one, so plan that work well before.
- 50 requests a second for the whole bot. discord.js waits by itself when that is reached.

## Running it yourself

Two Docker images and a Postgres 17. Both take their settings from the environment and stop with the name of a wrong one.

| Image | Health check | Good to know |
| --- | --- | --- |
| `Dockerfile.bot` | `http://127.0.0.1:3001/` inside the container | Stop the old one before starting the new one: Discord wants one connection. It applies the database migrations |
| `Dockerfile.web` | `http://127.0.0.1:3000/robots.txt` | Needs the build argument `SITE_URL`, the site's public address |

In the Discord Developer Portal, add `<your address>/api/auth/callback/discord` under OAuth2 → Redirects.

With `OTEL_EXPORTER_OTLP_ENDPOINT` set, the log lines also go to an OpenTelemetry collector as `adhan-bot` and `adhan-web`: `bot.started`, `prayer.started`, `prayer.sent`, `voice.played`, `message.not_sent`, `voice.not_played`, `times.not_fetched`, `bot.tick_failed`, `bot.start_failed`, `web.started`, `signin.failed`, `signin.cancelled`, `settings.not_saved`, `http.error`.

### Alerts

`alerts/` holds the alert rules and the email design for [OpenObserve](https://openobserve.ai). They read the log lines above.

| Rule | Emails when |
| --- | --- |
| `adhan-stopped` | The bot or the website crashed or could not start |
| `adhan-errors` | At least 3 errors in 15 minutes |
| `adhan-silent` | No prayer started for 13 hours |
| `adhan-app-memory` | The bot, the website or the database needs over 90% of its memory limit for 10 minutes, or was stopped for using too much. It reads `app.memory` lines that the host sends for every container, not lines of this bot |

To set them up in OpenObserve, in this order:

1. Alerts → Destination Templates → New template: name `adhan-alert-email`, mode Raw payload, tab Email, title `[{alert_status}] {alert_name}`, body the whole of `alerts/adhan-alert-email.html`.
2. Alerts → Notification Destinations → New destination → Email: name `adhan-email-alerts`, that template, and the inbox that gets the alerts.
3. Alerts → Import: `alerts/openobserve-alerts.json`. The Import page never replaces a rule, so delete the old ones first.

## Thanks

Prayer times and recordings: [AlAdhan](https://aladhan.com). Quran text and translation: [AlQuran Cloud](https://alquran.cloud). Explanation: [Quran.com](https://quran.com).

## License

[MIT](LICENSE). The recordings and the Quran texts are fetched from the services above, belong to their owners and are not part of this repo.
