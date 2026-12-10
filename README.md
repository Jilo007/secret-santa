# Secret Santa

A festive Secret Santa draw. Each participant gets a **private link**. They open it, type their name to confirm, and unwrap a gift box that reveals who they're buying for.

- **One link, one device.** The first device to confirm the right name claims the link. Opening it anywhere else shows "Already claimed".
- **No peeking.** Matches live only in the server's database, never in the page, and each link only unlocks its owner's match. After 5 wrong names, a link locks until the organiser unlocks it.
- **Fair draw.** Everyone is placed in one random loop, so nobody draws themselves and everyone gives and receives exactly one gift.

Runs free on Cloudflare Workers + D1 (no credit card needed).

## First-time setup

You need [Node.js](https://nodejs.org) 24 LTS (or 22.19+) and a free [Cloudflare account](https://dash.cloudflare.com/sign-up).

```sh
npm install
npx wrangler login      # opens the browser to log in to Cloudflare
npm run setup           # creates the database
npm run deploy          # publishes the site and prints its address
```

`deploy` prints an address like `https://secret-santa.<you>.workers.dev`.

## Run the draw

1. Put one full name per line in `participants.txt`.
2. Make the draw, using the address from `deploy`:
   ```sh
   npm run draw -- --url https://secret-santa.<you>.workers.dev
   ```
3. Open `links.csv` and send each person **only their own link** (for example, over WhatsApp). Tell them to open it on their own phone.

> ⚠️ Every draw is brand new: it replaces all matches and invalidates every earlier link. Draw once, then send the links.
>
> 🔒 `links.csv` is private and git-ignored. Don't commit or share it as a whole.

## While it's running

```sh
npm run status                    # who has unlocked their link (never shows matches)
npm run reset -- "Full Name"      # someone lost their phone / cleared their browser / got locked out
```

`reset` frees that person's link, so it works again on the next device that opens it. Their match stays the same.

**Good to know:** the device is remembered by the browser. Private/incognito windows, clearing browser data, or switching browsers count as a new device. If that happens, use `reset`.

## Test locally

```sh
npm run draw:local     # draw into a local database; links point to localhost
npm run dev            # http://localhost:8787 — open links from links.csv
npm run status -- --local
```

## Files

| File | Purpose |
| --- | --- |
| `participants.txt` | Who's in the draw |
| `tpl.html` | Page template (styles, animations, name check) |
| `assets/` | Santa images, embedded into the page |
| `src/worker.js` | Server: checks the name and locks the link to one device |
| `schema.sql` | Database table |
| `build.mjs` | Makes the draw, writes `links.csv`, loads the database |
| `scripts/` | `setup`, `status`, `reset`, page generator |
