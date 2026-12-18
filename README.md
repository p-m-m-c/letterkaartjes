# Letter Match Cards

A simple alphabet memory game for young children. Flip cards to match each uppercase letter with its lowercase twin (🔤 mode) or with a picture (🖼️ mode). Letter names are spoken aloud. There are no timers, scores or losing, and no tracking or external requests.

## Run locally
Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8000

Then visit http://localhost:8000.

## Deploy
It is a plain static site (no build step). Upload the folder to any static host:
- **Netlify**: drag the folder onto https://app.netlify.com/drop
- **GitHub Pages / Cloudflare Pages**: point at the repo root

## Notes
- Everything is in Dutch: spoken letters and picture words (appel, beer, citroen...) and praise ("Goed zo!").
- Buttons top right: 8 / 12 / 16 cards, letter-or-picture mode, new game.
- The first 4 rounds go through the alphabet in order, then letters are random.
- Voice: recorded clips in `audio/letters/` (a-z) and `audio/praise/`, generated with ElevenLabs (voice Lieke, model v3, language forced to Dutch). The game plays these mp3 files, so it sounds the same on every device. Sound and speech start after the first tap (browser rule).

## Regenerating audio
Put `ELEVENLABS_API_KEY=...` in `.env` (git-ignored, never commit it), then:

    python3 -I scripts/generate_audio.py          # only creates missing files
    python3 -I scripts/generate_audio.py --force  # regenerate everything

Edit the word list or praise phrases at the top of `scripts/generate_audio.py`. Keep the picture words in `game.js` (`PICTURES`) in sync.
