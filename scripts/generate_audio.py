#!/usr/bin/env python3
"""Generate the game's Dutch audio with ElevenLabs (voice: Lieke, model: v3).

Usage: python3 -I scripts/generate_audio.py [--force] [letter ...]
(letters limit the run to those letter clips, e.g. --force i y; praise is skipped then)
Reads ELEVENLABS_API_KEY from .env (never printed).
Writes audio/letters/<letter>.mp3 and audio/praise/<name>.mp3.
Existing files are skipped unless --force is given (saves credits).
"""
import json
import pathlib
import sys
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent

VOICE_ID = "kZQ3IGqYUStQ8u1Y62s6"   # Lieke: bright, upbeat, young (NL)
MODEL = "eleven_v3"
SETTINGS = {"stability": 0.5}       # v3 only accepts 0.0 / 0.5 / 1.0

# Dutch picture words (same as PICTURES in game.js)
WORDS = {
    "a": "appel", "b": "beer", "c": "citroen", "d": "draak", "e": "eenhoorn",
    "f": "fiets", "g": "giraf", "h": "hond", "i": "inktvis", "j": "jas",
    "k": "kat", "l": "leeuw", "m": "maan", "n": "neus", "o": "olifant",
    "p": "pinguïn", "q": "quiche", "r": "raket", "s": "slang", "t": "tijger",
    "u": "uil", "v": "vis", "w": "walvis", "x": "xylofoon", "y": "yoyo",
    "z": "zebra",
}

LETTERS = {l: f"Dit is de letter {l.upper()}. {l.upper()} van {w}!" for l, w in WORDS.items()}

PRAISE = {
    "goed-zo": "Goed zo!",
    "super": "Super!",
    "hoera": "Hoera!",
    "mooi-zo": "Mooi zo!",
    "fantastisch": "Fantastisch!",
    "lekker-bezig": "Lekker bezig!",
    "win": "Hoera! Dat heb je super goed gedaan!",
}


def load_key():
    for line in (ROOT / ".env").read_text().splitlines():
        if line.startswith("ELEVENLABS_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"\'')
    sys.exit("ELEVENLABS_API_KEY not found in .env")


def synth(key, text):
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}?output_format=mp3_44100_128",
        data=json.dumps({"text": text, "model_id": MODEL, "language_code": "nl",
                         "voice_settings": SETTINGS}).encode(),
        headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def main():
    force = "--force" in sys.argv
    key = load_key()
    only = [a.lower() for a in sys.argv[1:] if not a.startswith("--")]
    jobs = [("letters", n, t) for n, t in LETTERS.items() if not only or n in only]
    if not only:
        jobs += [("praise", n, t) for n, t in PRAISE.items()]
    for folder, name, text in jobs:
        path = ROOT / "audio" / folder / f"{name}.mp3"
        if path.exists() and not force:
            print(f"skip {folder}/{name}.mp3 (exists)")
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        try:
            path.write_bytes(synth(key, text))
            print(f"ok   {folder}/{name}.mp3  ({text})")
        except urllib.error.HTTPError as e:
            print(f"FAIL {folder}/{name}: {e.code} {e.read().decode()[:300]}")
            return


if __name__ == "__main__":
    main()
