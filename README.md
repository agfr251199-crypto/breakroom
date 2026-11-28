# Breakroom: put it online

Breakroom is a website with 9 team games. Nobody needs to log in. Anyone with the link picks a name and plays, from a laptop or phone, while you're all on Zoom.

You put it online once (about 15 minutes), and after that you just share the link.

## What's in this folder

- `public/index.html`: the games page.
- `server.js`: the small server that connects players to each other.
- `package.json` and `package-lock.json`: tell the hosting service what to install.

There's no database and nothing to maintain.

## Put it online with Render (recommended)

You need two free accounts: **GitHub** (stores the files) and **Render** (runs the server).

### Step 1: Upload the files to GitHub

1. Sign up at github.com.
2. Click **+** (top right), then **New repository**. Name it `breakroom` and click **Create repository**.
3. Click **uploading an existing file**.
4. Drag in everything from this folder: `server.js`, `package.json`, `package-lock.json`, `README.md`, `.gitignore` and the whole `public` folder.
5. Click **Commit changes**.

### Step 2: Start the server on Render

1. Sign up at render.com. Choosing **Sign in with GitHub** is easiest.
2. Click **New +**, then **Web Service**, and pick your `breakroom` repository.
3. Fill in:
   - **Runtime:** Node
   - **Build command:** `npm install`
   - **Start command:** `node server.js`
   - **Instance type:** see the note below.
4. Click **Create Web Service** and wait 2–3 minutes until it says **Live**.
5. Render gives you a link like `https://breakroom-abcd.onrender.com`. That's your game link. Share it with the team.

### Free or paid?

- **Free:** works, but the server goes to sleep after about 15 minutes with nobody playing. The next person to open the link waits about a minute while it wakes up. Tip: open the link yourself 2 minutes before the Zoom call.
- **Starter (paid, around US$7 a month; check Render's pricing page for the current price):** always awake, so there's never a wait. This is the best choice for "no glitches".

## How the team plays

1. Share the link in your Zoom chat.
2. Everyone opens it, picks a name and a character (saved in their browser for next time), and clicks the same game.
3. The first person in a game is the host. They choose the settings and press Start.
4. To send people straight into a game, add its name to the end of the link, for example `…onrender.com/#tambola`, `#charades`, `#emoji`, `#bluff` or `#sketch`.

## Reliability

- **Wi-Fi blips:** if someone's connection drops, the page reconnects by itself within seconds. They keep their place, points and host role. The game doesn't reset.
- **Host leaves:** the next person automatically takes over.
- **Server restarts:** everyone reconnects, and the game carries on from the same turn.
- **Nothing is stored:** scores last for the current game only. No personal data is kept.

## Changing the games later

Edit `public/index.html` (or ask Claude to). Then upload the new file to GitHub the same way: open the `public` folder, click **Add file**, then **Upload files**. Render updates the site automatically within a few minutes.

## Try it on your own computer first (optional)

If you have Node.js installed, open a terminal in this folder and run:

```
npm install
npm start
```

Then go to http://localhost:3000. To test multiplayer, open the link in a second browser or a private window.
