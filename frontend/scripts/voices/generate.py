"""
The voices of the game, made on this machine with Kokoro-82M (Apache-2.0), one line at a time.

  node scripts/voices/csv.mjs                      # the list, from src/audio/voiceManifest.js
  scripts/voices/.venv/Scripts/python scripts/voices/generate.py [--only MAGE.] [--lang pt] [--force]

For each line: Kokoro speaks it with the voice of the casting (src/audio/casting.js); it is then made
into its character (a longer pause at each stop, pitch in semitones, echo, drive), its silences are trimmed, its level is evened
out, and it must fit the time its moment leaves (longestMs): when it does not, it is spoken again a
little faster, three times at most. Written to public/voices/<lang>/<id>.<hash>.mp3, with index.json
saying which file each line has; a line already made with the same words and settings is skipped.

One line at a time and one model loaded: the machine has 8 GB.
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

HERE = Path(__file__).resolve().parent
FRONTEND = HERE.parent.parent
OUT = FRONTEND / 'public' / 'voices'
CACHE = HERE / '.cache'
RATE = 24000
LANG_CODE = {'p': 'p', 'a': 'a', 'b': 'b'}  # the first letter of a Kokoro voice says its language


def character(audio, pitch, echo, drive):
    """The base voice made into the character: higher or lower, with a room, roughened."""
    if pitch:
        # Read faster or slower: the pitch moves (and the length, made up for by Kokoro's speed)
        ratio = 2 ** (pitch / 12)
        up, down = int(round(1000 / ratio)), 1000
        audio = resample_poly(audio, up, down)
    if drive:
        k = 1 + drive * 6
        audio = np.tanh(audio * k) / np.tanh(k)
    if echo:
        taps = ((85, echo), (170, echo * 0.5), (260, echo * 0.25))
        out = np.zeros(len(audio) + int(RATE * 0.26) + 1)
        out[:len(audio)] += audio
        for delay_ms, gain in taps:
            d = int(RATE * delay_ms / 1000)
            out[d:d + len(audio)] += audio * gain
        audio = out
    return audio


def breathe(audio, text, extra=0.32, floor_db=-38, least=0.06):
    """A longer silence at each stop inside the line: the longest silences there are, as many as the text has stops."""
    stops = len(re.findall(r'[.?!]\s+\S', text))
    quiet = np.abs(audio) <= 10 ** (floor_db / 20) * max(np.abs(audio).max(), 1e-9)
    edges = np.flatnonzero(np.diff(np.concatenate(([0], quiet.astype(int), [0]))))
    runs = [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b - a >= RATE * least and a > 0 and b < len(audio)]
    gap = np.zeros(int(RATE * extra))
    for a, b in sorted(sorted(runs, key=lambda r: r[0] - r[1])[:stops], reverse=True):
        audio = np.concatenate((audio[:(a + b) // 2], gap, audio[(a + b) // 2:]))
    return audio


def trim(audio, floor_db=-36, pad_ms=20):
    level = np.abs(audio)
    loud = np.where(level > 10 ** (floor_db / 20) * max(level.max(), 1e-9))[0]
    if not len(loud):
        return audio
    pad = int(RATE * pad_ms / 1000)
    return audio[max(0, loud[0] - pad):loud[-1] + pad]


def even(audio, rms_db=-17, peak_db=-1):
    """The same level for every line, never clipping."""
    rms = np.sqrt(np.mean(audio ** 2)) or 1e-9
    audio = audio * (10 ** (rms_db / 20) / rms)
    peak = np.abs(audio).max() or 1e-9
    limit = 10 ** (peak_db / 20)
    if peak > limit:
        audio = np.tanh(audio / limit) * limit  # a soft limit, not a hard clip
    fade = int(RATE * 0.012)
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return audio


def signature(line):
    return 'pauses|' + '|'.join(str(line[k]) for k in ('text', 'voice', 'pitch', 'speed', 'echo', 'drive', 'longestMs'))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--only', default='', help='only the lines whose id starts with one of these (comma-separated)')
    parser.add_argument('--lang', default='', help='pt or en')
    parser.add_argument('--force', action='store_true')
    args = parser.parse_args()

    lines = json.loads((CACHE / 'lines.json').read_text(encoding='utf8'))
    prefixes = tuple(p for p in args.only.split(',') if p) or ('',)
    lines = [l for l in lines if l['id'].startswith(prefixes) and (not args.lang or l['lang'] == args.lang)]
    done_path = CACHE / 'done.json'
    done = json.loads(done_path.read_text(encoding='utf8')) if done_path.exists() else {}
    report = []

    import torch
    if not hasattr(torch.jit, 'script'):  # gone from recent torch; misaki's English front-end still decorates with it
        torch.jit.script = lambda fn=None, *a, **k: fn
    from kokoro import KModel, KPipeline
    model = KModel(repo_id='hexgrad/Kokoro-82M').eval()
    pipelines = {}

    def speak(text, voice, speed):
        code = LANG_CODE[voice[0]]
        if code not in pipelines:
            pipelines[code] = KPipeline(lang_code=code, repo_id='hexgrad/Kokoro-82M', model=model)
        parts = [audio.numpy() if hasattr(audio, 'numpy') else np.asarray(audio) for _, _, audio in pipelines[code](text, voice=voice, speed=speed) if audio is not None]
        return np.concatenate(parts) if parts else np.zeros(1)

    for lang in ('pt', 'en'):
        (OUT / lang).mkdir(parents=True, exist_ok=True)
    indexes = {lang: (json.loads((OUT / lang / 'index.json').read_text(encoding='utf8')) if (OUT / lang / 'index.json').exists() else {}) for lang in ('pt', 'en')}

    for n, line in enumerate(lines, 1):
        key = f"{line['lang']}:{line['id']}"
        if not args.force and done.get(key) == signature(line) and line['id'] in indexes[line['lang']]:
            continue
        ratio = 2 ** ((line['pitch'] or 0) / 12)
        speed = float(line['speed'] or 1)
        longest = line['longestMs'] / 1000 - 0.05
        for attempt in range(7):
            # Kokoro speaks at speed / ratio so that, moved in pitch, it lasts as the casting asks
            base = speak(line['text'], line['voice'], min(2.0, max(0.5, speed / ratio)))
            audio = even(trim(character(breathe(trim(base), line['text']), line['pitch'] or 0, line['echo'] or 0, line['drive'] or 0)))
            seconds = len(audio) / RATE
            if seconds <= longest:
                break
            speed *= 1.1
        cut = False
        if seconds > longest:
            # Still over after the fastest take: what runs over is the echo's tail; it fades at the limit
            end, fade = int(RATE * longest), int(RATE * 0.08)
            audio = audio[:end]
            audio[-fade:] *= np.linspace(1, 0, fade)
            seconds, cut = len(audio) / RATE, True
        data = audio.astype(np.float32)
        tmp = CACHE / 'take.mp3'
        sf.write(tmp, data, RATE, format='MP3')
        raw = tmp.read_bytes()
        name = f"{line['id']}.{hashlib.sha1(raw).hexdigest()[:8]}.mp3"
        folder = OUT / line['lang']
        for old in folder.glob(f"{line['id']}.*.mp3"):
            if old.name != name:
                old.unlink()
        (folder / name).write_bytes(raw)
        indexes[line['lang']][line['id']] = name
        done[key] = signature(line)
        fits = seconds <= longest + 0.05
        report.append({'id': line['id'], 'lang': line['lang'], 'text': line['text'], 'seconds': round(seconds, 2), 'longest': line['longestMs'] / 1000, 'fits': fits, 'tries': attempt + 1, 'cut': cut})
        print(f"[{n}/{len(lines)}] {key} {seconds:.2f}s{' (tail cut)' if cut else ''}{'' if fits else ' TOO LONG'} {line['text']}", flush=True)
        # Saved after each line: a stop halfway loses nothing
        (folder / 'index.json').write_text(json.dumps(dict(sorted(indexes[line['lang']].items())), indent=1), encoding='utf8')
        done_path.write_text(json.dumps(done, indent=1), encoding='utf8')

    (CACHE / 'report.json').write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding='utf8')
    long = [r for r in report if not r['fits']]
    print(f"{len(report)} made, {len(long)} too long")
    return 1 if long else 0


if __name__ == '__main__':
    sys.exit(main())
